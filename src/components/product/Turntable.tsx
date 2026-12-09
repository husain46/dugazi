"use client";

import { useEffect, useRef } from "react";
import { reducedMotion } from "@/lib/motion";

/** turntable/turntable.json (written by scripts/prep.py). */
export type TurnData =
  | { type: "frames"; base: string; frames: number; mobileWindow: number }
  | { type: "sides"; front: string; back: string };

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

/**
 * 360° product turn. `frames` = a real turntable clip (72 webp frames, evenly by angle); `sides` = front + back photos
 * turned in WebGL. Drag to turn; spins slowly on its own until dragged (not with reduced motion). Pass `angle`
 * (degrees) to drive it from outside (scroll, prompt 09).
 */
export default function Turntable({ data, angle, className = "" }: { data: TurnData; angle?: number; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const ext = useRef(angle);
  useEffect(() => {
    ext.current = angle;
  }, [angle]);

  useEffect(() => {
    const cv = canvas.current!;
    const mobile = window.innerWidth < 768;
    const still = reducedMotion();
    let theta = 0; // degrees
    let vel = 0;
    let drag: { x: number; t: number } | null = null;
    let touched = false;
    let raf = 0;
    let dpr = 1;
    let speed = 0; // deg/s, for the side blur
    let alive = true;
    let render: () => void = () => {};

    const fit = () => {
      dpr = Math.min(window.devicePixelRatio || 1, data.type === "sides" ? (mobile ? 1.25 : 1.5) : mobile ? 1.5 : 2);
      cv.width = Math.round(cv.clientWidth * dpr);
      cv.height = Math.round(cv.clientHeight * dpr);
    };

    if (data.type === "frames") {
      const n = data.frames;
      const imgs: (HTMLImageElement | undefined)[] = new Array(n);
      const ctx = cv.getContext("2d")!;
      const order: number[] = [];
      for (const step of [8, 4, 2, 1]) for (let i = 0; i < n; i += step) if (!order.includes(i)) order.push(i);
      let k = 0;
      const worker = async () => {
        while (alive && k < order.length) {
          const i = order[k++];
          const img = new window.Image();
          img.src = `${data.base}${mobile ? "/m" : ""}/frame_${String(i + 1).padStart(3, "0")}.webp`;
          try {
            await img.decode();
            imgs[i] = img;
            render();
          } catch {}
        }
      };
      worker();
      worker();
      worker();
      render = () => {
        const i = ((Math.round((theta / 360) * n) % n) + n) % n;
        let img: HTMLImageElement | undefined;
        for (let d = 0; d < n && !img; d++) img = imgs[(i + d) % n] ?? imgs[(i - d + n) % n];
        if (!img) return;
        const W = cv.width;
        const H = cv.height;
        const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
        const w = img.naturalWidth * s;
        ctx.drawImage(img, (W - w) / 2, (H - img.naturalHeight * s) / 2, w, img.naturalHeight * s);
      };
    } else {
      const gl = cv.getContext("webgl", { antialias: false, premultipliedAlpha: false });
      if (!gl) return;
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
      let ready = false;
      let aspect = 0.5;
      let feet = 0.96;
      const load = (url: string) => {
        const i = new window.Image();
        i.src = url;
        return i.decode().then(() => i);
      };
      Promise.all([load(data.front), load(data.back)]).then(([f, b]) => {
        if (!alive) return;
        gl.useProgram(prog);
        const s = spans(f, b);
        aspect = f.naturalWidth / f.naturalHeight;
        feet = s.feet;
        tex(0, "uFront", () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, f));
        tex(1, "uBack", () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b));
        tex(2, "uSpan", () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, s.data));
        ready = true;
        render();
      }, () => {});
      render = () => {
        if (!ready) return;
        gl.useProgram(prog);
        const W = cv.width;
        const H = cv.height;
        gl.viewport(0, 0, W, H);
        // figure: as tall as fits, feet a little above the bottom
        const fh = Math.min(H * 0.84, (W * 0.9) / (aspect * 0.75));
        gl.uniform2f(U("uRes"), W, H);
        gl.uniform4f(U("uFig"), W / 2, H * 0.93 - fh * feet, 0, fh);
        gl.uniform1f(U("uAspect"), aspect);
        gl.uniform1f(U("uFeet"), feet);
        // dwell on the front and back, pass quickly through the sides (like a real turntable), smeared there
        const t = (theta * Math.PI) / 180;
        const side = Math.abs(Math.sin(t));
        gl.uniform1f(U("uTheta"), t - 0.3 * Math.sin(2 * t));
        gl.uniform1f(U("uBlur"), 0.05 * Math.pow(side, 3) * (0.45 + 0.55 * Math.min(1, Math.abs(speed) / 160)));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
    }

    fit();
    const ro = new ResizeObserver(() => (fit(), render()));
    ro.observe(cv);

    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
      last = now;
      const box = cv.getBoundingClientRect();
      if (box.bottom < 0 || box.top > window.innerHeight) return; // off screen: idle
      const prev = theta;
      if (ext.current !== undefined) theta = ext.current;
      else if (!drag) {
        if (Math.abs(vel) > 1) theta += vel * dt;
        else if (!touched && !still) theta += 22 * dt; // idle spin
        vel *= Math.pow(0.04, dt);
      }
      speed = dt > 0 ? speed * 0.8 + (0.2 * (theta - prev)) / dt : speed;
      render();
    };
    raf = requestAnimationFrame(tick);

    const down = (e: PointerEvent) => {
      if (ext.current !== undefined) return;
      drag = { x: e.clientX, t: performance.now() };
      touched = true;
      vel = 0;
      cv.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const now = performance.now();
      const d = (e.clientX - drag.x) * 0.45;
      theta -= d;
      vel = -d / Math.max(0.008, (now - drag.t) / 1000);
      drag = { x: e.clientX, t: now };
    };
    const up = () => (drag = null);
    cv.addEventListener("pointerdown", down);
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      alive = false;
      cv.removeEventListener("pointerdown", down);
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerup", up);
      cv.removeEventListener("pointercancel", up);
    };
  }, [data]);

  return <canvas ref={canvas} data-cursor="Drag" aria-label="360° view — drag to turn" role="img" className={`touch-pan-y ${className}`} />;
}
