// Scene 6 renderer (lazy-loaded with three): the model as cotton particles → swirl → ONLY COTTON ALLOWED.
import * as THREE from "three";
import type { Live } from "@/lib/gl";
import { antonReady, drawWords, wordsLayout } from "./words";

export type CottonState = { burst: number; form: number; mouse: { x: number; y: number; on: number } };

const VERT = /* glsl */ `
uniform float uBurst, uForm, uTime, uDpr, uDist, uImg, uTxt, uH;
uniform vec3 uMouse;
attribute vec3 aEnd;
attribute vec3 aCloud;
attribute vec3 aColor;
attribute vec4 aSeed;
varying vec3 vColor;
varying float vAlpha;
varying float vSoft;

vec3 rotY(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); }
float ease(float x) { return x * x * x * (x * (x * 6. - 15.) + 10.); }

void main() {
  float b = clamp((uBurst - aSeed.x) / .4, 0., 1.);
  float f = clamp((uForm - aSeed.y) / .45, 0., 1.);
  float eb = ease(b), ef = ease(f);
  float t = uTime;
  // slow fibre drift (cotton floating in warm air)
  // (most fibres barely drift, so the spun threads stay readable; a few big ones float freely)
  vec3 drift = vec3(sin(t * .37 + aSeed.z * 6.283 + position.y * .008), sin(t * .29 + aSeed.w * 6.283), cos(t * .23 + aSeed.z * 4.1)) * vec3(1., .7, 1.2) * (.008 + .045 * pow(aSeed.w, 4.)) * uH;
  // the whole spindle turns together (one angle for all, so the helices hold)
  vec3 cloud = rotY(aCloud, t * .09 + uBurst * 1.8 - uForm * .9) + drift;
  vec3 p = mix(position, cloud, eb);
  p.y += sin(3.1416 * b) * .06 * uH * aSeed.z;
  p = mix(p, aEnd + drift * .012, ef);
  p.z += sin(3.1416 * f) * (aSeed.w - .5) * .5 * uH;
  // cursor pushes fibres away
  vec2 d = p.xy - uMouse.xy;
  float l = length(d) + 1e-3;
  float k = uMouse.z * (1. - smoothstep(0., .15 * uH, l));
  p.xy += d / l * k * .07 * uH * (.6 + .8 * aSeed.z);
  p.z += k * 60.;

  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  float dz = abs(-mv.z - uDist) / uDist; // out of focus → bigger, fainter
  float size = mix(mix(uImg, mix(.8, 2.3, aSeed.w * aSeed.w) * uTxt, eb), uTxt, ef);
  gl_PointSize = size * uDpr * (uDist / -mv.z) * (1. + dz * 6.);

  vec3 cream = vec3(1., .953, .839);
  vec3 cotton = mix(cream, vec3(.92, .85, .72), aSeed.z * .7);
  vec2 lp = p.xy - vec2(0., .3 * uH);
  float light = .5 + .65 * exp(-dot(lp, lp) / (.36 * uH * uH));
  vColor = mix(mix(aColor, cotton * light, smoothstep(0., .6, b)), cream * (.93 + .07 * aSeed.z), ef);
  vAlpha = mix(mix(1., mix(.5, .95, aSeed.z) / (1. + dz * 9.), eb), 1., ef);
  // at rest the sharp cut-out shows alone (dots on its rim read as a ragged edge); they take over as it fades
  vAlpha *= smoothstep(0., .05, uBurst);
  vSoft = .15 + eb * (1. - ef) * .85;
}`;

const FRAG = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
varying float vSoft;
void main() {
  vec2 c = gl_PointCoord * 2. - 1.;
  float r2 = dot(c, c);
  if (r2 > 1.) discard;
  float a = mix(1. - smoothstep(.5, 1., r2), exp(-r2 * 3.2), vSoft) * vAlpha;
  gl_FragColor = vec4(vColor, a);
}`;

const PLANE_VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const PLANE_FRAG = /* glsl */ `uniform sampler2D uMap; uniform float uAlpha; varying vec2 vUv;
void main() { vec4 c = texture2D(uMap, vUv); gl_FragColor = vec4(c.rgb, c.a * uAlpha); }`;

type Model = { img: HTMLImageElement; w: number; h: number; px: Uint8ClampedArray; solid: Uint32Array };
let cache: Model | null = null;
const THREADS = 7;
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.15; // survives the scene being destroyed + re-created while scrolling

async function loadModel(src: string): Promise<Model> {
  if (cache) return cache;
  const img = new Image();
  img.src = src;
  await img.decode();
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  const px = ctx.getImageData(0, 0, w, h).data;
  const solid: number[] = [];
  for (let i = 0; i < w * h; i++) if (px[i * 4 + 3] > 170) solid.push(i);
  return (cache = { img, w, h, px, solid: Uint32Array.from(solid) });
}

/** Points inside the words, in world space (origin = centre, y up, 1 unit = 1 CSS px). */
function wordPoints(W: number, H: number, n: number, rnd: Float32Array) {
  const w = wordsLayout(W, H);
  const k = Math.min(1, 1600 / W); // sample resolution
  const c = document.createElement("canvas");
  c.width = Math.ceil(W * k);
  c.height = Math.ceil(H * k);
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  drawWords(ctx, w, W, k);
  const data = ctx.getImageData(0, 0, c.width, c.height).data;
  const solid: number[] = [];
  for (let i = 0; i < c.width * c.height; i++) if (data[i * 4 + 3] > 140) solid.push(i);
  const out = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const s = solid[Math.floor(rnd[i * 3] * solid.length)];
    out[i * 2] = ((s % c.width) + rnd[i * 3 + 1]) / k - W / 2;
    out[i * 2 + 1] = H / 2 - (Math.floor(s / c.width) + rnd[i * 3 + 2]) / k;
  }
  // the crisp words for the final fill: only the band they sit in (a small texture upload, not a full screen)
  const pad = w.cap * 0.25;
  const band = { top: w.top - pad, h: w.bottom - w.top + pad * 2 };
  const full = document.createElement("canvas");
  const dk = Math.min(1.5, 2048 / W);
  full.width = Math.ceil(W * dk);
  full.height = Math.ceil(band.h * dk);
  const fctx = full.getContext("2d")!;
  fctx.translate(0, -band.top * dk);
  drawWords(fctx, w, W, dk);
  return { pts: out, area: solid.length / (k * k), canvas: full, band };
}

/** Per-particle arrays + the layout for one stage size. Computed ahead (prefetch) and kept between activations. */
type Data = ReturnType<typeof particleData>;
function particleData(m: Model, N: number, mobile: boolean) {
  const pick = new Uint32Array(N);
  const rnd = new Float32Array(N * 3);
  const seed = new Float32Array(N * 4);
  const color = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const s = (pick[i] = m.solid[Math.floor(Math.random() * m.solid.length)]);
    for (let j = 0; j < 3; j++) color[i * 3 + j] = m.px[s * 4 + j] / 255;
    rnd.set([Math.random(), Math.random(), Math.random()], i * 3);
    seed[i * 4 + 2] = Math.random();
    seed[i * 4 + 3] = Math.random();
  }
  return {
    m, N, mobile, pick, rnd, seed, color,
    start: new Float32Array(N * 3),
    end: new Float32Array(N * 3),
    cloud: new Float32Array(N * 3),
    W: 0, H: 0,
    fig: { w: 1, h: 1, y0: 0 },
    imgSize: 2, txtSize: 2,
    words: null as HTMLCanvasElement | null,
    band: { top: 0, h: 1 },
  };
}

function place(d: Data, W: number, H: number) {
  if (d.W === W && d.H === H) return false;
  const { m, N, mobile, pick, rnd, seed, start, end, cloud } = d;
  d.W = W;
  d.H = H;
  // him: full body, centred, feet near the bottom
  // phones: his head stays under the "Look closer." lines (they end ~200px from the top)
  const fh = mobile ? Math.min(H * 0.6, H * 0.9 - 214) : H * 0.8;
  const fw = (fh * m.w) / m.h;
  const y0 = -H / 2 + H * (mobile ? 0.1 : 0.07);
  d.fig = { w: fw, h: fh, y0 };
  for (let i = 0; i < N; i++) {
    const s = pick[i];
    const x = ((s % m.w) + rnd[i * 3 + 1]) / m.w;
    const y = (Math.floor(s / m.w) + rnd[i * 3 + 2]) / m.h;
    start[i * 3] = (x - 0.5) * fw;
    start[i * 3 + 1] = y0 + (1 - y) * fh;
    start[i * 3 + 2] = 0;
    seed[i * 4] = 0.55 * (0.5 * y + 0.5 * rnd[i * 3]); // burst: head first, with noise
  }
  d.imgSize = Math.sqrt(((m.solid.length / (m.w * m.h)) * fw * fh) / N) * 1.6;

  // the words: targets paired roughly by x, so he spreads sideways into the letters
  const wp = wordPoints(W, H, N, rnd);
  d.txtSize = Math.sqrt(wp.area / N) * 1.3;
  d.words = wp.canvas;
  d.band = wp.band;
  const byKey = (x: (i: number) => number) => {
    const key = new Float64Array(N);
    for (let i = 0; i < N; i++) key[i] = x(i) + (Math.random() - 0.5) * W * 0.18;
    return Uint32Array.from({ length: N }, (_, i) => i).sort((p, q) => key[p] - key[q]);
  };
  const a = byKey((i) => start[i * 3]);
  const b = byKey((i) => wp.pts[i * 2]);
  const R = Math.min(Math.max(W, H) * 0.5, W * 0.62); // the spindle stays on a phone screen
  for (let k = 0; k < N; k++) {
    const i = a[k];
    const j = b[k];
    const ex = wp.pts[j * 2];
    end[i * 3] = ex;
    end[i * 3 + 1] = wp.pts[j * 2 + 1];
    end[i * 3 + 2] = 0;
    seed[i * 4 + 1] = 0.5 * (0.55 * (ex / W + 0.5) + 0.45 * Math.random()); // form: left → right
    // the swirl: most fibres spin into loose helical threads (a spindle of yarn), the rest float free
    if (Math.random() < 0.86) {
      const t = Math.random();
      const ang = t * Math.PI * 2.4 + ((k % THREADS) / THREADS) * Math.PI * 2;
      const r = R * (0.16 + 0.42 * Math.sin(Math.PI * (0.1 + 0.8 * t)));
      const sc = H * (0.004 + 0.014 * Math.random() ** 3);
      cloud[i * 3] = Math.cos(ang) * r + gauss() * sc;
      cloud[i * 3 + 1] = (t - 0.45) * H * 0.95 + gauss() * sc;
      cloud[i * 3 + 2] = Math.sin(ang) * r * 0.75 + gauss() * sc;
    } else {
      const ang = Math.random() * Math.PI * 2;
      const r = R * (0.1 + 0.75 * Math.sqrt(Math.random()));
      cloud[i * 3] = Math.cos(ang) * r;
      cloud[i * 3 + 1] = (Math.random() - 0.4) * H * 0.9;
      cloud[i * 3 + 2] = Math.sin(ang) * r * 0.7;
    }
  }
  return true;
}

let cached: Data | null = null;
const idle = () => new Promise<void>((r) => (typeof requestIdleCallback === "function" ? requestIdleCallback(() => r(), { timeout: 150 }) : setTimeout(r, 0)));

/** Loads the cut-out + font and lays the particles out for `size` (no GL), then returns the context builder. */
export async function createCotton(o: { src: string; count: number; dpr: number; state: CottonState; mobile: boolean; size: () => [number, number] }): Promise<() => Live> {
  const [m] = await Promise.all([loadModel(o.src), antonReady()]);
  if (!cached || cached.N !== o.count || cached.mobile !== o.mobile) cached = particleData(m, o.count, o.mobile);
  const d = cached;
  await idle(); // spread the CPU work over frames
  place(d, ...o.size());
  return () => build(d, o.dpr, o.state);
}

function build(d: Data, dpr: number, state: CottonState): Live {
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 10, 20000);

  const geo = new THREE.BufferGeometry();
  const attr = (a: Float32Array, size: number) => new THREE.BufferAttribute(a, size);
  geo.setAttribute("position", attr(d.start, 3));
  geo.setAttribute("aEnd", attr(d.end, 3));
  geo.setAttribute("aCloud", attr(d.cloud, 3));
  geo.setAttribute("aColor", attr(d.color, 3));
  geo.setAttribute("aSeed", attr(d.seed, 4));

  const u = {
    uBurst: { value: 0 },
    uForm: { value: 0 },
    uTime: { value: 0 },
    uDpr: { value: dpr },
    uDist: { value: 1 },
    uImg: { value: 2 },
    uTxt: { value: 2 },
    uH: { value: 1 },
    uMouse: { value: new THREE.Vector3() },
  };
  const points = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false }),
  );
  points.frustumCulled = false;
  points.renderOrder = 1;

  const plane = (map: THREE.Texture, order: number) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        uniforms: { uMap: { value: map }, uAlpha: { value: 1 } },
        vertexShader: PLANE_VERT,
        fragmentShader: PLANE_FRAG,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      }),
    );
    mesh.renderOrder = order;
    return mesh;
  };
  // him, crisp, until the burst starts (the particles under him take over seamlessly)
  const himTex = new THREE.Texture(d.m.img);
  himTex.needsUpdate = true;
  const him = plane(himTex, 2);
  // the crisp words: a light fill under the settled particles so they read as letters
  const wordsTex = new THREE.CanvasTexture(d.words ?? document.createElement("canvas"));
  const words = plane(wordsTex, 0);
  scene.add(points, him, words);

  // apply the (precomputed) layout to camera, planes and uniforms
  const apply = () => {
    const { W, H, fig } = d;
    camera.aspect = W / H;
    const dist = H / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.position.set(0, 0, dist);
    camera.updateProjectionMatrix();
    u.uDist.value = dist;
    u.uH.value = H;
    u.uImg.value = d.imgSize;
    u.uTxt.value = d.txtSize;
    him.scale.set(fig.w, fig.h, 1);
    him.position.set(0, fig.y0 + fig.h / 2, 0);
    words.scale.set(W, d.band.h, 1);
    words.position.set(0, H / 2 - d.band.top - d.band.h / 2, 0);
    if (d.words && wordsTex.image !== d.words) {
      wordsTex.image = d.words;
      wordsTex.needsUpdate = true;
    }
  };
  apply();

  const mouse = new THREE.Vector3();
  const t0 = performance.now();
  return {
    canvas: renderer.domElement,
    ready: renderer.compileAsync(scene, camera),
    resize(w, h) {
      renderer.setSize(w, h, false);
      if (place(d, w, h)) for (const n of ["position", "aEnd", "aCloud", "aSeed"]) geo.getAttribute(n).needsUpdate = true;
      apply();
    },
    frame(now) {
      const ms = state.mouse;
      mouse.x += (ms.x - d.W / 2 - mouse.x) * 0.14;
      mouse.y += (d.H / 2 - ms.y - mouse.y) * 0.14;
      mouse.z += (ms.on - mouse.z) * 0.08;
      u.uMouse.value.copy(mouse);
      u.uBurst.value = state.burst;
      u.uForm.value = state.form;
      u.uTime.value = (now - t0) / 1000;
      (him.material as THREE.ShaderMaterial).uniforms.uAlpha.value = 1 - Math.min(1, state.burst / 0.05);
      (words.material as THREE.ShaderMaterial).uniforms.uAlpha.value = 0.88 * Math.max(0, (state.form - 0.82) / 0.18);
      renderer.render(scene, camera);
    },
    dispose() {
      geo.dispose();
      [points, him, words].forEach((o) => (o.material as THREE.Material).dispose());
      him.geometry.dispose();
      words.geometry.dispose();
      himTex.dispose();
      wordsTex.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
