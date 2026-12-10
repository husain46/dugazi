// 360° turn engine for the product page (and the /lab preview). Draws on demand only: no loop of its own.
import { reducedMotion } from "@/lib/motion";

/** turntable/turntable.json (written by scripts/prep.py). boxes = person box per desktop frame (x0, y0, x1, y1). */
export type TurnData =
  | { type: "frames"; base: string; frames: number; mobileWindow: number; boxes?: number[][] }
  | { type: "sides"; front: string; back: string };

/** Where the figure goes, in CSS px of the canvas: centre x, feet y, head-to-feet height. */
export type Place = { cx: number; feet: number; h: number };
/** The current picture + where the figure is inside it (px of `src`), for zoom crops. */
export type View = { src: CanvasImageSource; cx: number; top: number; h: number };

export type Turn = {
  canvas: HTMLCanvasElement;
  /** draw at this angle (degrees); speed = deg/s, for the side blur of the photo turn */
  draw(deg: number, speed?: number): void;
  resize(): void;
  view(): View | null;
  /** frames: where the whole frame picture lands (CSS px), so the page can feather its edges into the stage */
  frame?(): { x: number; y: number; w: number; h: number } | null;
  /** resolves once the first picture can be drawn */
  ready: Promise<void>;
  destroy(): void;
};

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

/**
 * Two photos (front + back) turned in 3D. Each row of the cut-out is an ellipse (width from that row's silhouette,
 * depth = DEPTH × width). A ray per pixel finds the nearest point on the turned ellipse; the front half samples the
 * front photo, the back half the back photo (mirrored, so it reads as seen from behind), blended over the seams.
 * Lit as it turns (facing away = darker, warm rim from behind), contact shadow + faded floor reflection.
 */
const FRAG = `precision highp float;
uniform vec2 uRes;uniform float uTheta;uniform float uBlur;uniform float uAspect;uniform float uFeet;uniform vec4 uFig;
uniform sampler2D uFront;uniform sampler2D uBack;uniform sampler2D uSpan;
const float DEPTH=.5;

// colour + alpha of the figure at figure coords (x in image heights from the axis, v = row 0..1); n = view normal
vec4 figure(vec2 q,out vec3 n){
  n=vec3(0.,0.,1.);
  if(q.y<0.||q.y>1.)return vec4(0.);
  vec4 s=texture2D(uSpan,vec2(.5,q.y));
  float cf=(s.r+s.g-1.)*.5*uAspect,af=(s.g-s.r)*.5*uAspect*.97;
  float cb=(s.b+s.a-1.)*.5*uAspect,ab=(s.a-s.b)*.5*uAspect*.97;
  float a=max(af,.002),b=a*DEPTH;
  float c=cos(uTheta),sn=sin(uTheta);
  float xr=q.x-cf*c;
  float R=sqrt(a*a*c*c+b*b*sn*sn);
  if(abs(xr)>R)return vec4(0.);
  float al=atan(b*sn,a*c),k=acos(clamp(xr/R,-1.,1.));
  float p1=al+k,p2=al-k;
  float z1=-a*cos(p1)*sn+b*sin(p1)*c,z2=-a*cos(p2)*sn+b*sin(p2)*c;
  float ph=z1>z2?p1:p2;
  float u=a*cos(ph),v=b*sin(ph);
  float lat=u/a;
  vec4 F=texture2D(uFront,vec2(.5+(cf+lat*af)/uAspect,q.y));
  vec4 B=texture2D(uBack,vec2(.5+(cb-lat*ab)/uAspect,q.y));
  vec4 col=mix(B,F,smoothstep(-.2,.2,v/b));
  vec2 nb=normalize(vec2(u/(a*a),v/(b*b)));
  n=vec3(nb.x*c+nb.y*sn,0.,-nb.x*sn+nb.y*c);
  // soft silhouette edge (one pixel)
  col.a*=smoothstep(0.,1.5/uFig.w,R-abs(xr));
  return col;
}

vec3 shade(vec4 f,vec3 n){
  float face=smoothstep(-.3,1.,n.z);
  vec3 c=f.rgb*(.58+.42*face)*(1.+.1*n.x);
  float rim=pow(1.-max(n.z,0.),3.)*smoothstep(-.2,.7,-n.x);
  return c+vec3(1.,.66,.46)*rim*.32;
}

// shaded, premultiplied; smeared sideways through the sides of the turn (no photo shows the side)
vec4 layer(vec2 q){
  vec3 n;vec4 acc=vec4(0.);
  if(uBlur<.0005){vec4 f=figure(q,n);return vec4(shade(f,n)*f.a,f.a);}
  for(int i=0;i<5;i++){
    vec4 f=figure(q+vec2((float(i)/4.-.5)*uBlur,0.),n);
    acc+=vec4(shade(f,n)*f.a,f.a);
  }
  return acc/5.;
}

void main(){
  vec2 px=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);
  vec2 uv=px/uRes;
  // studio: deep wine, one warm spotlight from above, darker floor
  float floorY=uFig.y+uFeet*uFig.w;
  vec3 bg=mix(vec3(.2,.025,.05),vec3(.05,.012,.016),smoothstep(.0,1.,length((uv-vec2(.5,.1))*vec2(uRes.x/uRes.y*.7,1.))));
  bg+=vec3(.55,.2,.12)*.22*exp(-pow((px.x-uFig.x)/(uFig.w*.32),2.))*(1.-smoothstep(0.,floorY,px.y));
  if(px.y>floorY)bg*=.72;
  // contact shadow: as wide as the turned feet
  vec2 fq=vec2((px.x-uFig.x)/uFig.w,uFeet);
  vec4 sp=texture2D(uSpan,vec2(.5,uFeet-.02));
  float fw=max(sqrt(pow((sp.g-sp.r)*.5*uAspect*cos(uTheta),2.)+pow((sp.g-sp.r)*.5*uAspect*.56*sin(uTheta),2.)),.04);
  float sh=exp(-pow(fq.x/(fw*1.6),2.)-pow((px.y-floorY)/(uFig.w*.018),2.));
  vec3 col=bg*(1.-.6*sh);
  // reflection in the floor
  if(px.y>floorY){
    vec4 r=layer(vec2((px.x-uFig.x)/uFig.w,(2.*floorY-px.y-uFig.y)/uFig.w));
    float fade=.22*(1.-smoothstep(0.,uFig.w*.22,px.y-floorY));
    col=col*(1.-r.a*fade)+r.rgb*fade;
  }
  vec4 f=layer(vec2((px.x-uFig.x)/uFig.w,(px.y-uFig.y)/uFig.w));
  col=col*(1.-f.a)+f.rgb;
  gl_FragColor=vec4(col,1.);
}`;

/** Left/right silhouette edge per row (alpha > 50%), 256 rows → RGBA bytes (front l, front r, back l, back r). */
function spans(front: HTMLImageElement, back: HTMLImageElement) {
  const H = 256;
  const W = Math.round((front.naturalWidth / front.naturalHeight) * H * 2);
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  const out = new Uint8Array(H * 4);
  let feet = 0;
  [front, back].forEach((img, k) => {
    x.clearRect(0, 0, W, H);
    x.drawImage(img, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data;
    for (let y = 0; y < H; y++) {
      let l = -1;
      let r = -1;
      for (let i = 0; i < W; i++) {
        if (d[(y * W + i) * 4 + 3] <= 128) continue;
        if (l < 0) l = i;
        r = i;
      }
      out[y * 4 + k * 2] = l < 0 ? 128 : Math.round((l / W) * 255);
      out[y * 4 + k * 2 + 1] = l < 0 ? 128 : Math.round(((r + 1) / W) * 255);
      if (k === 0 && l >= 0) feet = y;
    }
  });
  return { data: out, feet: (feet + 0.5) / H };
}

const REFLECT = 0.16; // share of the frame mirrored under it as the floor reflection
const median = (v: number[]) => [...v].sort((a, b) => a - b)[v.length >> 1];

/**
 * frames: a real turntable clip (72 webp frames, evenly by angle), loaded coarse → fine (every 8th first), only this
 * product's, released on destroy. The figure is scaled so its median box fits `place` (no wobble frame to frame).
 * sides: front + back photos turned in WebGL (shader above). One context; lost on destroy.
 */
export function createTurn(host: HTMLElement, data: TurnData, place: () => Place, opts: { mobile: boolean; dpr?: number }): Turn {
  const { mobile } = opts;
  // its own canvas: a WebGL context lost on destroy can't be reused, so a re-mount gets a fresh one
  const cv = document.createElement("canvas");
  cv.setAttribute("aria-hidden", "true");
  cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
  host.prepend(cv);
  let dpr = 1;
  let alive = true;
  let deg = 0;
  let speed = 0;
  let resolveReady!: () => void;
  const ready = new Promise<void>((r) => (resolveReady = r));
  const fit = () => {
    dpr = Math.min(window.devicePixelRatio || 1, opts.dpr ?? (data.type === "sides" ? (mobile ? 1.25 : 1.5) : mobile ? 1.5 : 2));
    cv.width = Math.max(1, Math.round(cv.clientWidth * dpr));
    cv.height = Math.max(1, Math.round(cv.clientHeight * dpr));
  };

  if (data.type === "frames") {
    const n = data.frames;
    // ImageBitmaps: decoded off the main thread, so a frame isn't decoded again when it is first drawn
    const imgs: (ImageBitmap | undefined)[] = new Array(n);
    const ctx = cv.getContext("2d")!;
    const win = mobile ? data.mobileWindow : 1;
    // figure box in frame fractions (mobile frames are the centre window of the desktop frame)
    const bx = (b: number[]) => ({ x0: (b[0] - (1 - win) / 2) / win, x1: (b[2] - (1 - win) / 2) / win, y0: b[1], y1: b[3] });
    const boxes = (data.boxes ?? Array.from({ length: n }, () => [0.4, 0.03, 0.6, 0.98])).map(bx);
    const H0 = median(boxes.map((b) => b.y1 - b.y0));
    const Y1 = median(boxes.map((b) => b.y1));
    const CX = median(boxes.map((b) => (b.x0 + b.x1) / 2));
    const order: number[] = [];
    for (const step of [8, 4, 2, 1]) for (let i = 0; i < n; i += step) if (!order.includes(i)) order.push(i);
    let k = 0;
    let shown = -1;
    let cur: { img: ImageBitmap; i: number } | null = null;
    let fade: CanvasGradient | null = null;
    const pick = () => {
      const i = ((Math.round((deg / 360) * n) % n) + n) % n;
      for (let d = 0; d < n; d++) {
        const j = imgs[(i + d) % n] ? (i + d) % n : imgs[(i - d + n) % n] ? (i - d + n) % n : -1;
        if (j >= 0) return j;
      }
      return -1;
    };
    const paint = (force = false) => {
      const j = pick();
      if (j < 0 || (j === shown && !force)) return;
      shown = j;
      const img = imgs[j]!;
      cur = { img, i: j };
      const p = place();
      const iw = img.width;
      const ih = img.height;
      const s = (p.h * dpr) / (H0 * ih);
      const x = p.cx * dpr - CX * iw * s;
      const y = p.feet * dpr - Y1 * ih * s;
      const w = iw * s;
      const h = ih * s;
      // only the frame's own area changes between frames
      if (force) ctx.clearRect(0, 0, cv.width, cv.height);
      else ctx.clearRect(x - 1, y - 1, w + 2, h * (1 + REFLECT) + 2);
      ctx.drawImage(img, x, y, w, h);
      // glossy floor: the frame's bottom strip mirrored under it (the clip cuts at the soles), dimmed
      const r = REFLECT * ih;
      ctx.save();
      ctx.translate(0, 2 * (y + h));
      ctx.scale(1, -1);
      ctx.globalAlpha = 0.32;
      ctx.drawImage(img, 0, ih - r, iw, r, x, y + h - r * s, w, r * s);
      ctx.restore();
      if (!fade) {
        fade = ctx.createLinearGradient(0, 0, 0, 1);
        fade.addColorStop(0, "rgba(14,6,8,0.35)");
        fade.addColorStop(1, "rgba(14,6,8,1)");
      }
      ctx.save();
      ctx.translate(0, y + h);
      ctx.scale(1, r * s);
      ctx.fillStyle = fade;
      ctx.fillRect(x, 0, w, 1);
      ctx.restore();
    };
    const worker = async () => {
      while (alive && k < order.length) {
        const i = order[k++];
        try {
          const res = await fetch(`${data.base}${mobile ? "/m" : ""}/frame_${String(i + 1).padStart(3, "0")}.webp`);
          const img = await createImageBitmap(await res.blob());
          if (!alive) {
            img.close();
            return;
          }
          imgs[i] = img;
          if (i === 0) resolveReady();
          paint();
        } catch {}
      }
    };
    fit();
    worker();
    worker();
    worker();
    return {
      canvas: cv,
      ready,
      draw(d) {
        deg = d;
        paint();
      },
      resize() {
        fit();
        paint(true);
      },
      frame() {
        const img = cur?.img ?? imgs.find(Boolean);
        if (!img) return null;
        const p = place();
        const s = p.h / (H0 * img.height);
        const h = img.height * s;
        return { x: p.cx - CX * img.width * s, y: p.feet - Y1 * h, w: img.width * s, h: h * (1 + REFLECT) };
      },
      view() {
        if (!cur) return null;
        const b = boxes[cur.i];
        const { width: iw, height: ih } = cur.img;
        return { src: cur.img, cx: ((b.x0 + b.x1) / 2) * iw, top: (Y1 - H0) * ih, h: H0 * ih };
      },
      destroy() {
        alive = false;
        imgs.forEach((im) => im?.close());
        imgs.length = 0;
        cv.remove();
      },
    };
  }

  // ---- sides (WebGL) ----
  const gl = cv.getContext("webgl", { antialias: false, premultipliedAlpha: false });
  if (!gl) {
    resolveReady();
    return { canvas: cv, ready, draw() {}, resize() {}, view: () => null, destroy: () => cv.remove() };
  }
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n: string) => gl.getUniformLocation(prog, n);
  const tex = (unit: number, name: string, set: () => void) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    set();
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(U(name), unit);
  };
  let ok = false;
  let aspect = 0.5;
  let feet = 0.96;
  let fig = { x: 0, y: 0, h: 1 };
  const load = (url: string) => {
    const i = new window.Image();
    i.src = url;
    return i.decode().then(() => i);
  };
  const render = () => {
    if (!ok || !alive) return;
    const W = cv.width;
    const H = cv.height;
    gl.viewport(0, 0, W, H);
    // figure image height so its visible person (head → feet row) is place.h tall, feet on place.feet
    const p = place();
    const fh = (p.h * dpr) / feet;
    fig = { x: p.cx * dpr, y: p.feet * dpr - fh * feet, h: fh };
    gl.uniform2f(U("uRes"), W, H);
    gl.uniform4f(U("uFig"), fig.x, fig.y, 0, fig.h);
    gl.uniform1f(U("uAspect"), aspect);
    gl.uniform1f(U("uFeet"), feet);
    // dwell on the front and back, pass quickly through the sides (like a real turntable), smeared there
    const t = (deg * Math.PI) / 180;
    const side = Math.abs(Math.sin(t));
    gl.uniform1f(U("uTheta"), t - 0.3 * Math.sin(2 * t));
    gl.uniform1f(U("uBlur"), reducedMotion() ? 0 : 0.05 * Math.pow(side, 3) * (0.45 + 0.55 * Math.min(1, Math.abs(speed) / 160)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  Promise.all([load(data.front), load(data.back)]).then(
    ([f, b]) => {
      if (!alive) return;
      gl.useProgram(prog);
      const s = spans(f, b);
      aspect = f.naturalWidth / f.naturalHeight;
      feet = s.feet;
      tex(0, "uFront", () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, f));
      tex(1, "uBack", () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b));
      tex(2, "uSpan", () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, s.data));
      ok = true;
      render();
      resolveReady();
    },
    () => resolveReady(),
  );
  fit();
  return {
    canvas: cv,
    ready,
    draw(d, sp = 0) {
      deg = d;
      speed = sp;
      render();
    },
    resize() {
      fit();
      render();
    },
    // read right after a draw (same task), so no preserveDrawingBuffer is needed
    view: () => (ok ? { src: cv, cx: fig.x, top: fig.y, h: fig.h * feet } : null),
    destroy() {
      alive = false;
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      cv.remove();
    },
  };
}
