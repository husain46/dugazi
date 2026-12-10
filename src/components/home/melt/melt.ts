// Scene 7 renderer (lazy-loaded with three): a dark glossy polyester sheet burns away to a matte cotton knit.
import * as THREE from "three";
import type { Live } from "@/lib/gl";
import { anton, antonReady } from "@/components/home/cotton/words";
import { knitData, noiseData, TEX } from "@/components/home/textures";

const VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

// Textures do the heavy lifting (uKnit: jersey normal + height, uNoise: smooth fbm in r/g/b), so the shader stays
// small: it compiles fast on ANGLE/D3D and runs full-screen on phones.
const FRAG = /* glsl */ `
uniform vec2 uRes;       // CSS px
uniform float uTime, uP;
uniform sampler2D uText; // r = POLYESTER, g = COTTON
uniform sampler2D uKnit, uNoise;
uniform float uStep; // one render pixel in CSS px (1 / dpr)
varying vec2 vUv;

// ---- polyester: a dark glossy synthetic sheet, slow folds ----
// bilinear noise has a kinked slope at every texel, which the fold normals turn into visible tiles: B-spline
// (bicubic) sampling from 4 bilinear taps keeps the slope continuous
vec4 smoothNoise(vec2 uv) {
  vec2 t = uv * ${TEX}. - .5, f = fract(t), i = t - f, f2 = f * f, f3 = f2 * f;
  vec2 w0 = (1. - 3. * f + 3. * f2 - f3) / 6., w1 = (4. - 6. * f2 + 3. * f3) / 6.;
  vec2 w2 = (1. + 3. * f + 3. * f2 - 3. * f3) / 6., w3 = f3 / 6.;
  vec2 g0 = w0 + w1, g1 = w2 + w3;
  vec2 h0 = (i - 1. + w1 / g0 + .5) / ${TEX}., h1 = (i + 1. + w3 / g1 + .5) / ${TEX}.;
  return g0.y * (g0.x * texture2D(uNoise, h0) + g1.x * texture2D(uNoise, vec2(h1.x, h0.y)))
       + g1.y * (g0.x * texture2D(uNoise, vec2(h0.x, h1.y)) + g1.x * texture2D(uNoise, h1));
}
float folds(vec2 px) {
  vec2 p = px * .004;
  p += (smoothNoise(p * .11 + vec2(uTime * .004, 0.)).rg - .5) * 3.2; // slow organic warp
  float h = sin(p.x * 1.7 + p.y * .6 + uTime * .15) * .5
          + sin(p.y * 2.3 - p.x * .9 - uTime * .11) * .35
          + sin((p.x + p.y) * 3.7 + uTime * .2) * .15;
  return h * .5 + .5;
}
vec3 polyester(float word, float hgt, vec2 dh) {
  vec3 n = normalize(vec3(-dh * 60., 1.));
  vec3 V = vec3(0, 0, 1);
  vec3 L = normalize(vec3(-.5, .6, .6));
  float ndv = max(dot(n, V), 0.);
  vec3 base = mix(vec3(.05, .05, .058), vec3(.115, .115, .13), hgt); // graphite / nero sheet
  base = mix(base, vec3(.36, .36, .39), word);                       // the word: pale grey laminate
  float diff = max(dot(n, L), 0.) * .55 + .45;
  float spec = pow(max(dot(n, normalize(L + V)), 0.), 90.) * .45;
  // one cold, harsh specular streak across the sheet, bent by the folds (the plastic look; no colour)
  vec2 q = vUv * vec2(uRes.x / uRes.y, 1.);
  float s = q.x * .8 + q.y * .6 + n.x * .12 + n.y * .08 - (.66 + .03 * sin(uTime * .2));
  float streak = exp(-s * s * 1400.) * .9 + exp(-s * s * 90.) * .07;
  vec3 cold = vec3(.84, .9, 1.);
  return base * diff + cold * (spec + streak * (.45 + .55 * hgt)) + cold * pow(1. - ndv, 3.) * .06;
}

// ---- cotton: matte jersey, burgundy water-based print soaked into the knit ----
vec3 cotton(vec2 px, float print) {
  vec4 k = texture2D(uKnit, px / vec2(88., 108.));
  vec3 n = normalize(vec3((k.xy * 2. - 1.) * .9, k.z * 2. - 1.));
  float h = k.a;
  vec3 L = normalize(vec3(-.45, .55, .7));
  float diff = (dot(n, L) + .35) / 1.35;          // wrapped, no specular at all
  float ao = .68 + .32 * smoothstep(0., .5, h);
  float fuzz = (texture2D(uNoise, px / 37.).g - .5) * .1 + (texture2D(uNoise, px / 160.).b - .5) * .06;
  vec3 ecru = vec3(.95, .915, .83) + fuzz;
  vec3 ink = vec3(.5, .0, .125);
  vec3 base = mix(ecru, ink * (.86 + .25 * h), print * (.92 + .08 * texture2D(uNoise, px / 23.).r));
  return base * (.56 + .52 * diff) * ao;
}

void main() {
  vec2 px = vec2(vUv.x * uRes.x, (1. - vUv.y) * uRes.y);
  // dissolve field: noise + distance from a hot spot just below the word
  vec2 c = (vUv - vec2(.5, .36)) * vec2(uRes.x / uRes.y, 1.);
  float g = (texture2D(uNoise, px / 700.).b * .65 + texture2D(uNoise, px / 260.).r * .35) * .55 + length(c) * .62;
  float th = mix(-.12, 1.32, uP);
  float d = g - th;                 // > 0: polyester still there
  float w = .07;
  // melting plastic sags + puckers near the edge
  float near = 1. - smoothstep(0., w, max(d, 0.));
  vec2 sag = vec2(0., near * near * 14.);
  float hgt = folds(px - sag);
  // slope by finite differences (dFdx is one value per 2×2 pixel quad: blocky at low DPR)
  // (one render pixel apart, y up like dFdy, so the lighting is unchanged)
  vec2 dh = vec2(folds(px - sag + vec2(uStep, 0.)), folds(px - sag - vec2(0., uStep))) - hgt;
  vec3 col;
  if (d > 0.) {
    col = polyester(texture2D(uText, vUv - sag / uRes).r, hgt, dh);
    col = mix(col, vec3(.16, .07, .04), near * .85);                              // scorched
    col += vec3(1., .42, .1) * pow(1. - smoothstep(0., w * .4, d), 2.) * 1.6;     // burning edge
  } else {
    col = cotton(px, texture2D(uText, vUv).g);
    col += vec3(1., .5, .18) * (1. - smoothstep(0., w * .5, -d)) * .35 * (1. - uP * .5); // warm afterglow
  }
  vec2 v = vUv - .5;
  col *= 1. - dot(v, v) * .22;
  gl_FragColor = vec4(col, 1.);
}`;

/** Word texture: POLYESTER in red, COTTON in green, same size, centred. */
function wordTexture(W: number, H: number) {
  const k = Math.min(2, 2048 / W);
  const c = document.createElement("canvas");
  c.width = Math.ceil(W * k);
  c.height = Math.ceil(H * k);
  const ctx = c.getContext("2d")!;
  ctx.scale(k, k);
  ctx.globalCompositeOperation = "lighter";
  const font = (s: number) => `${s}px ${anton()}`;
  ctx.font = font(100);
  const size = Math.min((W * 0.86 * 100) / ctx.measureText("POLYESTER").width, H * 0.28);
  ctx.font = font(size);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f00";
  ctx.fillText("POLYESTER", W / 2, H * 0.54); // below the label + serif line
  const cs = Math.min((W * 0.7 * 100) / (ctx.measureText("COTTON").width / (size / 100)), H * 0.4);
  ctx.font = font(cs);
  ctx.fillStyle = "#0f0";
  ctx.fillText("COTTON", W / 2, H * 0.54);
  return c;
}

export async function createMelt({ dpr, state }: { dpr: number; state: { p: number; still: boolean } }): Promise<() => Live> {
  const [, knit, noise] = await Promise.all([antonReady(), knitData(), noiseData()]);
  return () => build(dpr, state, knit, noise);
}

const dataTex = (data: Uint8Array) => {
  const t = new THREE.DataTexture(data, TEX, TEX, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
};

function build(dpr: number, state: { p: number; still: boolean }, knitBytes: Uint8Array, noiseBytes: Uint8Array): Live {
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(dpr);
  const tex = new THREE.CanvasTexture(document.createElement("canvas"));
  const knit = dataTex(knitBytes);
  const noise = dataTex(noiseBytes);
  const u = {
    uRes: { value: new THREE.Vector2(1, 1) },
    uTime: { value: 0 },
    uP: { value: 0 },
    uText: { value: tex },
    uKnit: { value: knit },
    uNoise: { value: noise },
    uStep: { value: 1 / dpr },
  };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG }));
  mesh.frustumCulled = false;
  const scene = new THREE.Scene().add(mesh);
  const camera = new THREE.Camera();
  const t0 = performance.now();
  return {
    canvas: renderer.domElement,
    ready: renderer.compileAsync(scene, camera),
    resize(w, h) {
      renderer.setSize(w, h, false);
      u.uRes.value.set(w, h);
      tex.image = wordTexture(w, h);
      tex.needsUpdate = true;
    },
    frame(now) {
      u.uP.value = state.p;
      u.uTime.value = state.still ? 0 : (now - t0) / 1000;
      renderer.render(scene, camera);
    },
    dispose() {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
      tex.dispose();
      knit.dispose();
      noise.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
