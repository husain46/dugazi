"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { gsap } from "gsap";
import { claimGL } from "@/lib/gl";
import { finePointer, lowEnd, reducedMotion } from "@/lib/motion";

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

/**
 * Lens shader. Samples the hero media under the lens (magnified ×2, slight barrel) and renders it
 * as a lit jersey-knit cotton weave anchored to the media, so the stitches ride on the shirt.
 * With `uHasMacro` the real cotton-macro photo replaces the procedural weave.
 */
const FRAG = `precision highp float;
uniform vec2 uRes;uniform vec2 uCenter;uniform float uR;uniform vec4 uRect;
uniform sampler2D uImg;uniform sampler2D uMacro;uniform float uHasMacro;

float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}

// one leg of a knit stitch: a slanted loop, height 0..1
float leg(vec2 c,float s){
  vec2 q=c-vec2(.5+s*.22,.5);
  float a=s*.5;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;
  float d=length(q/vec2(.25,.62));
  return sqrt(max(0.,1.-d*d));
}
float stitch(vec2 c){return max(leg(c,-1.),leg(c,1.));}
float knit(vec2 q){
  vec2 c=fract(q);
  float h=max(stitch(c),max(stitch(c+vec2(0,1)),stitch(c-vec2(0,1)))*.92);
  float f=noise(q*vec2(9.,26.))*.6+noise(q*vec2(23.,61.))*.4;
  return h*(.78+.34*f);
}

void main(){
  vec2 l=gl_FragCoord.xy/uRes*2.-1.;l.y=-l.y;
  float r=length(l);
  if(r>1.)discard;
  vec2 p=uCenter+l*uR*(.5-.1*r*r);
  vec2 uv=(p-uRect.xy)/uRect.zw;
  vec4 img=(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)?vec4(0.):texture2D(uImg,uv);
  vec3 base=mix(vec3(.46,.03,.1),img.rgb,img.a);

  vec2 q=uv*uRect.zw/vec2(8.,9.);
  vec3 col;
  if(uHasMacro>.5){
    float lum=dot(texture2D(uMacro,fract(q*.08)).rgb,vec3(.299,.587,.114));
    col=base*(.35+1.3*lum);
  }else{
    float e=.015,h=knit(q);
    vec3 n=normalize(vec3((h-knit(q+vec2(e,0)))/e*.11,(h-knit(q+vec2(0,e)))/e*.11,1.));
    vec3 L=normalize(vec3(-.5,-.6,.8));
    float diff=max(dot(n,L),0.);
    float spec=pow(max(dot(reflect(-L,n),vec3(0,0,1)),0.),16.);
    float ao=smoothstep(0.,.45,h);
    col=base*(.45+.8*diff)*(.5+.5*ao)+vec3(1.,.88,.72)*spec*.12*ao;
  }
  col*=1.-.38*smoothstep(.55,1.,r);
  float rim=smoothstep(.9,.975,r)*(1.-smoothstep(.975,1.,r));
  col+=vec3(1.,.95,.84)*rim*.6;
  float a=1.-smoothstep(.975,1.,r);
  gl_FragColor=vec4(col*a,a);
}`;

type Media = HTMLImageElement | HTMLVideoElement;

/**
 * Cotton-macro lens over the hero. Desktop: follows the mouse (floats on its own until the first move).
 * Touch: floats slowly over the shirt. Off for reduced motion, low-end devices and without WebGL.
 */
export default function HeroLens({
  stage,
  media,
  macro,
  active,
}: {
  stage: RefObject<HTMLElement | null>;
  media: RefObject<Media | null>;
  macro: string | null;
  active: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // the WebGL context only exists while the hero is near (one live context on the page at a time)
  const [near, setNear] = useState(true);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "50% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [stage]);

  useEffect(() => {
    const stageEl = stage.current;
    const wrap = root.current;
    const canvas = canvasRef.current;
    if (!active || !near || !stageEl || !wrap || !canvas || reducedMotion() || lowEnd()) return;
    // one live context on the page: another scene holding it lets go first; if one takes it, the lens switches off
    const free = claimGL(() => {
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      setNear(false);
    });
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false });
    if (!gl) return free;

    const fine = finePointer();
    const R = fine ? 120 : 76;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = canvas.height = Math.round(R * 2 * dpr);
    canvas.style.width = canvas.style.height = `${R * 2}px`;
    gl.viewport(0, 0, canvas.width, canvas.height);

    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.bindAttribLocation(prog, 0, "p");
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return () => (gl.getExtension("WEBGL_lose_context")?.loseContext(), free());
    gl.useProgram(prog);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    const [uRes, uCenter, uR, uRect, uHasMacro] = ["uRes", "uCenter", "uR", "uRect", "uHasMacro"].map(u);
    gl.uniform1i(u("uImg"), 0);
    gl.uniform1i(u("uMacro"), 1);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uR, R);

    const texture = (unit: number) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [k, v] of [
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
        [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      ])
        gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      return t;
    };
    const upload = (unit: number, t: WebGLTexture | null, src: TexImageSource) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    };

    const imgTex = texture(0);
    let imgReady = false;
    const macroTex = texture(1);
    gl.uniform1f(uHasMacro, 0);
    if (macro) {
      const m = new Image();
      m.onload = () => {
        upload(1, macroTex, m);
        gl.uniform1f(uHasMacro, 1);
      };
      m.src = macro;
    }

    // lens position: lerps to a target (mouse, or a slow float over the chest)
    const pos = { x: -999, y: 0 };
    const target = { x: 0, y: 0 };
    const lens = { open: 0 };
    let mouse = false;
    let visible = true;
    let t0 = performance.now();

    const show = (v: number) => gsap.to(lens, { open: v, duration: v ? 0.9 : 0.35, ease: v ? "expo.out" : "power3.out", overwrite: true });
    show(1);

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = stageEl.getBoundingClientRect();
      target.x = e.clientX - r.left;
      target.y = e.clientY - r.top;
      if (!mouse) show(1);
      mouse = true;
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse = false;
      show(0);
    };
    if (fine) {
      stageEl.addEventListener("pointermove", onMove);
      stageEl.addEventListener("pointerleave", onLeave);
    }
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(stageEl);

    const tick = () => {
      const el = media.current;
      if (!visible || !el || lens.open < 0.001 || stageEl.style.visibility === "hidden") {
        wrap.style.opacity = "0";
        return;
      }
      if (el instanceof HTMLVideoElement) {
        if (el.readyState >= 2) {
          upload(0, imgTex, el);
          imgReady = true;
        }
      } else if (!imgReady && el.complete && el.naturalWidth) {
        upload(0, imgTex, el);
        imgReady = true;
      }
      if (!imgReady) return;

      const s = stageEl.getBoundingClientRect();
      const m = el.getBoundingClientRect();
      const rect = { x: m.left - s.left, y: m.top - s.top, w: m.width, h: m.height };
      if (!mouse) {
        const t = (performance.now() - t0) / 1000;
        target.x = rect.x + rect.w * (0.5 + 0.14 * Math.sin(t * 0.33));
        target.y = rect.y + rect.h * (0.6 + 0.09 * Math.sin(t * 0.51 + 1.2));
      }
      if (pos.x === -999) Object.assign(pos, target);
      const k = mouse ? 0.16 : 0.06;
      pos.x += (target.x - pos.x) * k;
      pos.y += (target.y - pos.y) * k;

      wrap.style.opacity = "1";
      wrap.style.transform = `translate3d(${pos.x - R}px,${pos.y - R}px,0) scale(${lens.open})`;
      gl.uniform2f(uCenter, pos.x, pos.y);
      gl.uniform4f(uRect, rect.x, rect.y, rect.w, rect.h);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    t0 = performance.now();
    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      gsap.killTweensOf(lens);
      io.disconnect();
      stageEl.removeEventListener("pointermove", onMove);
      stageEl.removeEventListener("pointerleave", onLeave);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      free();
    };
  }, [active, near, macro, stage, media]);

  return (
    <div ref={root} aria-hidden className="pointer-events-none absolute left-0 top-0 z-[5] opacity-0 will-change-transform">
      <canvas key={near ? "near" : "far"} ref={canvasRef} className="block rounded-full shadow-[0_24px_60px_rgb(20_4_8/0.45)]" />
      <span className="absolute left-full top-1/2 ml-3 -translate-y-1/2 whitespace-nowrap rounded-full bg-wine/85 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.24em] text-cream max-md:hidden">
        Combed cotton ×2
      </span>
    </div>
  );
}
