// Scene 11 renderer (lazy-loaded with three): the RECORD 03 drop film, built in code.
// One continuous shot, everything a pure function of the film clock (pause, replay and stills are exact):
//   cotton fibres drift in warm light → gather into a spinning cream thread → the thread dives at a steel wall and
//   its hot tip throws sparks → the tip stitches the DZ mark into the steel → camera pulls back for the title card.
import * as THREE from "three";
import type { Live } from "@/lib/gl";
import { DZ_PATHS } from "@/components/ui/Logo";

/** Beat times in seconds. DropFilm.tsx mirrors the ones it needs (captions, title, end). */
export const T = { gather: 3.2, coil: 5.4, dive: 7.2, hit: 8.5, stitch: 9.9, stitched: 13.6, title: 14.2, end: 18.5 };
/**
 * The film clock (seconds). It only advances inside frame(), i.e. while the scene is really on screen: the film never
 * runs ahead behind a loading or frozen canvas. `onTick` runs after each advance; `dirty` forces a redraw.
 */
export type FilmState = { t: number; end: number; playing: boolean; dirty?: boolean; onTick?: () => void };

const DZ_SCALE = 0.046; // logo units → world
const DZ_N = 1024; // samples along the mark
const TAIL = 7; // thread length off the wall, world units
const TAIL_DIR = new THREE.Vector3(0.55, 0.62, 1).normalize();

// ---------- shared GLSL: timing + the mark lookup ----------
const COMMON = /* glsl */ `
uniform float uTime;
uniform sampler2D uDZ;   // x, y, visible (1 = on the wall, 0 = a jump behind it)
uniform float uDZLen;    // total arc length (world units)
const float T_GATHER = ${T.gather.toFixed(2)}, T_COIL = ${T.coil.toFixed(2)}, T_DIVE = ${T.dive.toFixed(2)};
const float T_HIT = ${T.hit.toFixed(2)}, T_STITCH = ${T.stitch.toFixed(2)}, T_STITCHED = ${T.stitched.toFixed(2)}, T_TITLE = ${T.title.toFixed(2)};
const vec3 TAIL_DIR = vec3(${TAIL_DIR.x.toFixed(4)}, ${TAIL_DIR.y.toFixed(4)}, ${TAIL_DIR.z.toFixed(4)});
float ease(float x) { x = clamp(x, 0., 1.); return x < .5 ? 4. * x * x * x : 1. - pow(-2. * x + 2., 3.) / 2.; }
float easeOut(float x) { x = clamp(x, 0., 1.); return 1. - pow(1. - x, 3.); }
// stitched length at time t (eased so the needle starts and lands softly)
float drawn(float t) { return ease((t - T_STITCH) / (T_STITCHED - T_STITCH)) * uDZLen; }
vec3 dz(float s) {
  float f = clamp(s / uDZLen, 0., 1.) * ${(DZ_N - 1).toFixed(1)};
  float i = floor(f);
  vec3 a = texture2D(uDZ, vec2((i + .5) / ${DZ_N.toFixed(1)}, .5)).xyz;
  vec3 b = texture2D(uDZ, vec2((min(i + 1., ${(DZ_N - 1).toFixed(1)}) + .5) / ${DZ_N.toFixed(1)}, .5)).xyz;
  return mix(a, b, f - i);
}
vec3 tipAt(float t) { return vec3(dz(drawn(t)).xy, .02); }
// the spinning coil (the thread being spun from the fibres)
vec3 coil(float u, float t) {
  float r = mix(.9, .32, easeOut((t - T_GATHER) / 4.)) * (1. - .35 * u);
  float a = u * 6.283 * 4.5 - t * 2.4;
  return vec3(cos(a) * r, mix(1.45, -1.45, u) + sin(t * .7) * .05, sin(a) * r + .6);
}
float hash(float n) { return fract(sin(n) * 43758.5453); }
`;

// ---------- the thread: a tube whose centreline is computed in the shader ----------
const THREAD_VERT = /* glsl */ `
${COMMON}
attribute float aU;      // 0 = far tail end, 1 = the far end of the stitched mark
attribute float aA;      // angle around the tube
uniform float uR;
varying float vU, vA, vWall, vVis, vHeat;
varying vec3 vN, vPos;

// on the wall: arc coordinate a in [-tail, len]; a < 0 is the free thread, a >= 0 runs back along the stitches
vec3 stitch(float u, float t, out float wallS, out float vis) {
  float len = drawn(t);
  float tail = ${TAIL.toFixed(1)} * (1. - easeOut((t - T_STITCHED - .15) / .7));
  float a = mix(-${TAIL.toFixed(1)}, uDZLen, u);
  vec3 tip = tipAt(t);
  wallS = -1.; vis = 1.;
  if (a < 0.) {
    if (-a > tail) return tip + TAIL_DIR * tail; // cut thread: collapses into the tip
    vec3 sway = vec3(sin(a * 1.3 + t * 2.) , cos(a * 1.7 + t * 1.6), 0.) * .05 * (-a);
    return tip + TAIL_DIR * (-a) + sway;
  }
  float s = len - min(a, len);
  vec3 p = dz(s);
  wallS = s; vis = p.z;
  return vec3(p.xy, .02);
}
vec3 centre(float u, float t, out float wallS, out float vis) {
  float w = ease((t - T_DIVE) / (T_HIT - T_DIVE));
  vec3 c = coil(u, t);
  vec3 s = stitch(u, t, wallS, vis);
  if (w < .999) { wallS = -1.; vis = 1.; } // stitches only exist once the thread is on the wall
  return mix(c, s, w);
}

void main() {
  float t = uTime, ws, vis, d0, d1, d2, d3;
  float e = .0015;
  vec3 c = centre(aU, t, ws, vis);
  vec3 c0 = centre(aU - e, t, d0, d1), c1 = centre(aU + e, t, d2, d3);
  vec3 T = c1 - c0;
  float tl = length(T);
  T = tl > 1e-5 ? T / tl : vec3(0., 1., 0.);
  vec3 up = abs(T.z) < .9 ? vec3(0., 0., 1.) : vec3(1., 0., 0.);
  vec3 N = normalize(cross(T, up)), B = cross(T, N);
  vec3 n = cos(aA) * N + sin(aA) * B;
  // grows out of the gathering fibres
  float grow = smoothstep(T_GATHER + .4, T_COIL + .6, t);
  float r = uR * smoothstep(0., .04, grow - aU * (1. - step(T_DIVE, t)) * .96);
  vec3 p = c + n * r;
  vU = aU; vA = aA; vWall = ws; vVis = vis;
  // heat: the tip glows from the hit, the fresh stitches cool behind it
  float len = drawn(t);
  float hot = smoothstep(T_HIT - .25, T_HIT, t) * (1. - smoothstep(T_STITCHED + .2, T_TITLE + .6, t));
  vHeat = ws >= 0. ? exp(-(len - ws) * 2.6) * hot : exp(-(-mix(-${TAIL.toFixed(1)}, uDZLen, aU)) * 3.) * hot;
  vN = normalize(normalMatrix * n);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  vPos = mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

const THREAD_FRAG = /* glsl */ `
varying float vU, vA, vWall, vVis, vHeat;
varying vec3 vN, vPos;
void main() {
  if (vWall >= 0.) {
    if (vVis < .5) discard;                       // jumping behind the steel between strokes
    if (fract(vWall / .15) > .66) discard;        // running stitch: in, out, in
  }
  vec3 n = normalize(vN), v = normalize(-vPos);
  vec3 L = normalize(vec3(-.4, .7, .6));
  float diff = .45 + .62 * (dot(n, L) * .5 + .5);   // wrapped: cotton never goes black
  float ply = .82 + .18 * sin(vA * 3. + vU * 2400.);  // three plies twisting along the thread
  vec3 cream = vec3(1., .953, .84) * ply * diff + pow(max(dot(reflect(-L, n), v), 0.), 18.) * .18
             + vec3(1., .78, .55) * pow(1. - max(dot(n, v), 0.), 3.) * .25;
  vec3 hot = mix(vec3(1., .38, .08), vec3(1., .92, .7), vHeat * vHeat);
  vec3 col = mix(cream, hot * 2.2, clamp(vHeat * 1.2, 0., 1.));
  gl_FragColor = vec4(col, 1.);
}`;

// ---------- cotton fibres: soft curled wisps, depth-blurred ----------
const FIBRE_VERT = /* glsl */ `
${COMMON}
attribute vec4 aSeed;   // x,y,z: home, w: random
uniform float uScale, uFocus;
varying float vAlpha, vBlur, vRot, vBend, vLight;
void main() {
  float t = uTime, r = aSeed.w;
  vec3 home = aSeed.xyz;
  // drift: slow fall + lazy curls, like cotton fluff in a sunbeam
  vec3 p = home + vec3(sin(t * (.18 + r * .2) + r * 40.) * .45 + t * .06, -t * (.05 + r * .05) + sin(t * .3 + r * 20.) * .25, cos(t * .22 + r * 13.) * .3);
  // gather onto the coil, staggered
  float k = ease((t - T_GATHER - r * 1.4) / 1.6);
  p = mix(p, coil(fract(r * 7.13), t), k);
  vAlpha = (1. - smoothstep(.7, 1., k)) * smoothstep(0., .8, t) * (1. - smoothstep(T_DIVE, T_HIT, t));
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  vBlur = clamp(abs(-mv.z - uFocus) / 4., 0., 1.);
  vRot = r * 6.283 + t * (.2 + r * .3);
  vBend = (hash(r * 91.) - .5) * .9;
  // in the beam: a warm shaft from top-left
  vec2 bp = p.xy - vec2(-1.2, 0.);
  vLight = .22 + 1.05 * exp(-pow(dot(bp, normalize(vec2(.8, .6))), 2.) * .5);
  gl_PointSize = min(uScale * (.14 + .24 * hash(r * 17.)) * (1. + vBlur * .8) / -mv.z, 140.);
  gl_Position = projectionMatrix * mv;
}`;

const FIBRE_FRAG = /* glsl */ `
varying float vAlpha, vBlur, vRot, vBend, vLight;
void main() {
  vec2 q = gl_PointCoord - .5;
  float c = cos(vRot), s = sin(vRot);
  q = mat2(c, -s, s, c) * q;
  float d = abs(q.y - vBend * (q.x * q.x - .06));  // one curled fibre
  float w = mix(.011, .05, vBlur);
  float a = (1. - smoothstep(w * .3, w, d)) * smoothstep(.5, .15, abs(q.x)); // fine, tapering ends
  a += exp(-dot(q, q) * 40.) * .05;                  // a breath of fluff
  a *= vAlpha * mix(.95, .28, vBlur);
  if (a < .004) discard;
  gl_FragColor = vec4(vec3(1., .93, .8) * vLight, a);
}`;

// ---------- sparks: one point each; the sprite draws a motion streak along its screen velocity ----------
const SPARK_VERT = /* glsl */ `
${COMMON}
attribute vec4 aSpark;    // birth, life, speed, seed
uniform vec2 uRes;        // drawing buffer, px
uniform float uDpr;
varying vec2 vDir;
varying float vLen, vSize, vHeat, vAlpha;
vec3 at(vec3 o, vec3 v, float s) { return o + v * s + vec3(0., -3.25, 0.) * s * s; }
void main() {
  float born = aSpark.x, life = aSpark.y, r = aSpark.w;
  float age = uTime - born;
  float alive = step(0., age) * step(age, life);
  float ta = clamp(age, 0., life);
  vec3 o = tipAt(born);
  // spray out of the wall toward the camera, mostly up and sideways, then gravity
  float th = hash(r * 3.1) * 6.283;
  vec3 v = normalize(vec3(cos(th), sin(th) * .8 + .45, (.25 + .75 * hash(r * 7.7)) * 1.2)) * aSpark.z;
  vec4 a = projectionMatrix * modelViewMatrix * vec4(at(o, v, ta), 1.);
  vec4 b = projectionMatrix * modelViewMatrix * vec4(at(o, v, max(ta - mix(.03, .05, hash(r)), 0.)), 1.);
  vec2 na = a.xy / a.w, nb = b.xy / b.w;
  vec2 d = (na - nb) * .5 * uRes;
  float len = length(d);
  float pad = 5. * uDpr;
  vSize = min(len + pad, 96. * uDpr);
  vDir = len > .001 ? d / len : vec2(1., 0.);
  vLen = min(len, vSize - pad) / vSize;
  vHeat = 1. - ta / life;
  vAlpha = alive * smoothstep(0., .02, age) * (1. - smoothstep(.6, 1., ta / life));
  gl_Position = vec4((na + nb) * .5, a.z / a.w, 1.);
  gl_PointSize = vSize * alive;
}`;

const SPARK_FRAG = /* glsl */ `
uniform float uDpr;
varying vec2 vDir;
varying float vLen, vSize, vHeat, vAlpha;
void main() {
  vec2 q = vec2(gl_PointCoord.x - .5, .5 - gl_PointCoord.y);
  float along = dot(q, vDir), across = dot(q, vec2(-vDir.y, vDir.x));
  float da = max(abs(along) - vLen * .5, 0.);
  float dist = length(vec2(da, across)) * vSize;            // px from the streak's core
  float w = mix(.9, 1.6, vHeat) * uDpr;
  float a = exp(-dist * dist / (w * w)) * vAlpha;
  a *= .55 + .45 * smoothstep(-.5, .5, along / max(vLen, .001)); // brighter head
  vec3 col = mix(vec3(.9, .16, .02), mix(vec3(1., .55, .12), vec3(1., .95, .78), smoothstep(.55, 1., vHeat)), smoothstep(.0, .5, vHeat));
  gl_FragColor = vec4(col * a * 1.8, 1.);
}`;

// ---------- backdrop: warm light → brushed steel, lit by the hot tip ----------
const WALL_VERT = /* glsl */ `varying vec3 vW; void main(){ vW = (modelMatrix * vec4(position,1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW,1.); }`;
const WALL_FRAG = /* glsl */ `
${COMMON}
varying vec3 vW;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
void main() {
  float t = uTime;
  vec2 p = vW.xy;
  // scene 1: nero room, one warm sunbeam from top-left
  float beam = exp(-pow(dot(p - vec2(-1.2, 0.), vec2(.8, -.6)) , 2.) * .35);
  vec3 warm = vec3(.05, .035, .03) + vec3(.42, .2, .09) * beam * .55 + vec3(.25, .06, .05) * exp(-dot(p, p) * .08) * .4;
  // steel: brushed horizontally, a cool sheen band, scratches
  float brush = n2(vec2(p.x * 3., p.y * 220.)) * .6 + n2(vec2(p.x * .8, p.y * 60.)) * .4;
  float scratch = smoothstep(.985, 1., n2(vec2(p.x * 1.5 + p.y * 7., p.y * 1.5 - p.x * 9.)));
  vec3 steel = vec3(.085, .088, .095) * (.75 + .5 * brush) + scratch * .05;
  steel += vec3(.13, .12, .11) * exp(-pow(p.y - .9 - p.x * .15, 2.) * .6) * (.6 + .4 * brush); // overhead lamp sheen
  // the hot tip lights the steel
  float hot = smoothstep(T_HIT - .2, T_HIT + .05, t) * (1. - smoothstep(T_STITCHED + .1, T_TITLE + .8, t));
  float flash = exp(-pow((t - T_HIT) * 5., 2.));
  vec3 tip = tipAt(t);
  float d = length(p - tip.xy);
  steel += vec3(1., .45, .14) * (exp(-d * d * 3.) * .5 * hot + exp(-d * d * .6) * flash * .6) * (.7 + .3 * brush);
  // after the stitch: a warm spotlight on the mark
  steel += vec3(.22, .12, .07) * exp(-dot(p, p) * .18) * smoothstep(T_STITCHED - 1., T_TITLE + 1., t);
  float k = smoothstep(T_DIVE - .3, T_HIT - .1, t);
  vec3 col = mix(warm, steel, k);
  gl_FragColor = vec4(col, 1.);
}`;

/** The DZ mark as evenly spaced samples (x, y, on-wall flag). Jumps between strokes count 30% of their length. */
function markTexture() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const pts: { x: number; y: number; vis: number; s: number }[] = [];
  let s = 0;
  let last: { x: number; y: number } | null = null;
  // each "M" starts a stroke
  const strokes = DZ_PATHS.flatMap((d) => d.split(/(?=M)/));
  for (const d of strokes) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    svg.appendChild(path);
    const L = path.getTotalLength();
    const first = path.getPointAtLength(0);
    if (last) {
      const j = Math.hypot(first.x - last.x, first.y - last.y);
      for (let i = 1; i < 12; i++) {
        const f = i / 12;
        pts.push({ x: last.x + (first.x - last.x) * f, y: last.y + (first.y - last.y) * f, vis: 0, s: s + j * 0.3 * f });
      }
      s += j * 0.3;
    }
    const n = Math.max(2, Math.ceil(L / 0.5));
    for (let i = 0; i <= n; i++) {
      const q = path.getPointAtLength((i / n) * L);
      pts.push({ x: q.x, y: q.y, vis: 1, s: s + (i / n) * L });
    }
    s += L;
    last = path.getPointAtLength(L);
  }
  // resample evenly by s
  const data = new Float32Array(DZ_N * 4);
  let j = 0;
  for (let i = 0; i < DZ_N; i++) {
    const target = (i / (DZ_N - 1)) * s;
    while (j < pts.length - 2 && pts[j + 1].s < target) j++;
    const a = pts[j];
    const b = pts[j + 1];
    const f = b.s > a.s ? Math.min(1, Math.max(0, (target - a.s) / (b.s - a.s))) : 0;
    data[i * 4] = (a.x + (b.x - a.x) * f - 50.65) * DZ_SCALE;
    data[i * 4 + 1] = -(a.y + (b.y - a.y) * f - 51.3) * DZ_SCALE;
    data[i * 4 + 2] = a.vis && b.vis ? 1 : 0;
  }
  const tex = new THREE.DataTexture(data, DZ_N, 1, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return { tex, len: s * DZ_SCALE };
}

export async function createFilm({ dpr, state, lite }: { dpr: number; state: FilmState; lite: boolean }): Promise<() => Live> {
  return () => build(dpr, state, lite);
}

function build(dpr: number, state: FilmState, lite: boolean): Live {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x0d0b0a, 1);
  const mark = markTexture();
  const shared = { uTime: { value: 0 }, uDZ: { value: mark.tex }, uDZLen: { value: mark.len } };

  // wall
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 24),
    new THREE.ShaderMaterial({ uniforms: shared, vertexShader: WALL_VERT, fragmentShader: WALL_FRAG, depthWrite: false }),
  );
  wall.renderOrder = -2;

  // thread tube: SEG × RAD grid, positions computed in the shader
  const SEG = lite ? 700 : 1400;
  const RAD = 6;
  const aU = new Float32Array((SEG + 1) * (RAD + 1));
  const aA = new Float32Array((SEG + 1) * (RAD + 1));
  const idx: number[] = [];
  for (let i = 0; i <= SEG; i++)
    for (let k = 0; k <= RAD; k++) {
      aU[i * (RAD + 1) + k] = i / SEG;
      aA[i * (RAD + 1) + k] = (k / RAD) * Math.PI * 2;
      if (i < SEG && k < RAD) {
        const a = i * (RAD + 1) + k;
        const b = a + RAD + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(aU.length * 3), 3));
  tg.setAttribute("aU", new THREE.BufferAttribute(aU, 1));
  tg.setAttribute("aA", new THREE.BufferAttribute(aA, 1));
  tg.setIndex(idx);
  const thread = new THREE.Mesh(
    tg,
    new THREE.ShaderMaterial({ uniforms: { ...shared, uR: { value: 0.017 } }, vertexShader: THREAD_VERT, fragmentShader: THREAD_FRAG }),
  );
  thread.frustumCulled = false;

  // fibres
  const NF = lite ? 380 : 720;
  const seed = new Float32Array(NF * 4);
  for (let i = 0; i < NF; i++) {
    seed.set([(Math.random() - 0.5) * 11, (Math.random() - 0.5) * 6.5 + 0.6, Math.random() * 5.5 - 1.2, Math.random()], i * 4);
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NF * 3), 3));
  fg.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
  const fu = { ...shared, uScale: { value: 900 }, uFocus: { value: 8 } };
  const fibres = new THREE.Points(
    fg,
    new THREE.ShaderMaterial({ uniforms: fu, vertexShader: FIBRE_VERT, fragmentShader: FIBRE_FRAG, transparent: true, depthWrite: false }),
  );
  fibres.frustumCulled = false;

  // sparks: a burst at the hit, then a stream off the tip while it stitches
  const NB = lite ? 220 : 520;
  const NS = lite ? 260 : 620;
  const sp = new Float32Array((NB + NS) * 4);
  for (let i = 0; i < NB; i++) {
    const b = T.hit + Math.pow(Math.random(), 2.2) * 1.3;
    sp.set([b, 0.45 + Math.random() * 0.9, 2.2 + Math.random() * 3.4, Math.random() * 100], i * 4);
  }
  for (let i = 0; i < NS; i++) {
    const b = T.hit + 1.2 + Math.random() * (T.stitched - T.hit - 1.1);
    sp.set([b, 0.3 + Math.random() * 0.6, 1.2 + Math.random() * 2.2, Math.random() * 100], (NB + i) * 4);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.BufferAttribute(new Float32Array((NB + NS) * 3), 3));
  sg.setAttribute("aSpark", new THREE.BufferAttribute(sp, 4));
  const su = { ...shared, uRes: { value: new THREE.Vector2(1, 1) }, uDpr: { value: dpr } };
  const sparks = new THREE.Points(
    sg,
    new THREE.ShaderMaterial({
      uniforms: su,
      vertexShader: SPARK_VERT,
      fragmentShader: SPARK_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  sparks.frustumCulled = false;

  const scene = new THREE.Scene().add(wall, thread, fibres, sparks);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
  let base = 8;
  let px = 1;
  let drawnAt = NaN; // the clock value on screen: paused or ended, nothing is redrawn
  let last = 0;

  return {
    canvas: renderer.domElement,
    ready: renderer.compileAsync(scene, camera),
    resize(w, h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // the mark (~2.45 × 2.5 units) fills ~60% of the window's height, never more than ~55% of its width
      const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      base = Math.max(4.1 / (2 * tan), 4.45 / (2 * tan * camera.aspect));
      px = h;
      su.uRes.value.set(w * dpr, h * dpr);
      camera.updateProjectionMatrix();
      drawnAt = NaN;
    },
    frame(now) {
      const dt = last ? Math.min(now - last, 50) / 1000 : 0;
      last = now;
      if (state.playing) state.t = Math.min(state.end, state.t + dt);
      state.onTick?.();
      const t = state.t;
      if (t === drawnAt && !state.dirty) return;
      drawnAt = t;
      state.dirty = false;
      shared.uTime.value = t;
      // one continuous camera: a slow push through the fibres, settle on the wall, then pull back for the title
      const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
      const push = ease(t / T.hit) * 0.18;
      const pull = ease((t - T.title + 0.3) / 3.2);
      const z = base * (1.15 - push + pull * 0.95);
      const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const lift = pull * 0.56 * z * tan; // the mark rises above the title
      camera.position.set(Math.sin(t * 0.21) * 0.12 - 0.15 * (1 - ease(t / T.hit)), Math.cos(t * 0.17) * 0.07 - lift, z);
      camera.lookAt(0, -lift, 0);
      fu.uScale.value = px * dpr;
      fu.uFocus.value = z - 0.6;
      renderer.render(scene, camera);
    },
    dispose() {
      for (const m of [wall, thread, fibres, sparks]) {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
      mark.tex.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
