// GSM swatch renderer (lazy-loaded with three): a waving slab of cotton jersey whose thickness follows the GSM.
import * as THREE from "three";
import type { Live } from "@/lib/gl";
import { knitData, TEX } from "@/components/home/textures";

export type SwatchState = { k: number; still: boolean }; // k: 0 = 180 GSM … 1 = 280 GSM

const VERT = /* glsl */ `
uniform float uTime, uThick, uAmp, uFreq, uSag;
varying vec2 vPos;
varying vec3 vN, vT, vB, vView;
varying float vFace, vEdge, vAlong;

float wave(vec2 p) {
  float t = uTime;
  float w = sin(p.x * uFreq * 1.2 + t * 1.6 + p.y * .7) * .55
          + sin(p.y * uFreq * 1.5 - t * 1.25 + p.x * .5) * .35
          + sin((p.x - p.y) * uFreq * 2.3 + t * 2.1) * .12;
  return w * uAmp - uSag * (p.x * p.x * .2 + p.y * p.y * .35);
}

void main() {
  vec3 p = position;
  vFace = normal.z;
  vEdge = p.z + .5;                      // 0..1 across the thickness (sides)
  vAlong = abs(normal.x) > .5 ? p.y : p.x;
  vPos = p.xy;
  p.z *= uThick;
  float h = wave(p.xy), e = .01;
  float dx = (wave(p.xy + vec2(e, 0.)) - h) / e;
  float dy = (wave(p.xy + vec2(0., e)) - h) / e;
  p.z += h;
  vec3 n = normal;
  n.z -= n.x * dx + n.y * dy;
  if (abs(normal.z) > .5) n = vec3(-dx, -dy, 1.) * sign(normal.z);
  mat3 m = mat3(modelMatrix);
  vN = normalize(m * n);
  vT = normalize(m * vec3(1., 0., dx));
  vB = normalize(m * vec3(0., 1., dy));
  vec4 world = modelMatrix * vec4(p, 1.);
  vView = cameraPosition - world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const FRAG = /* glsl */ `
uniform sampler2D uKnit;
uniform float uRepeat, uBump, uK;
uniform vec3 uColor;
varying vec2 vPos;
varying vec3 vN, vT, vB, vView;
varying float vFace, vEdge, vAlong;

float hash(float n) { return fract(sin(n) * 43758.5453); }

void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(vView);
  vec3 L = normalize(vec3(-.45, .85, .65));
  float ao = 1.;
  vec3 base = uColor;
  if (abs(vFace) > .5) {
    vec4 t = texture2D(uKnit, vPos * vec2(uRepeat, uRepeat * .78));
    vec3 tn = t.xyz * 2. - 1.;
    N = normalize(tn.x * uBump * vT + tn.y * uBump * vB + tn.z * N);
    ao = mix(1., .3 + .7 * t.a, .7 + .25 * uK);  // deeper loops, deeper crevices
    base *= .92 + .16 * t.a;
  } else {
    // the cut edge: yarn cross-section, lighter, darker toward the faces
    float yarn = .82 + .18 * hash(floor(vAlong * 90.)) ;
    float rows = .85 + .15 * sin(vEdge * 18.85);
    base = mix(uColor, vec3(.62, .16, .24), .35) * yarn * rows;
    ao = .7 + .3 * sin(3.1416 * vEdge);
  }
  // matte cotton: wrapped diffuse + soft sky/floor fill + a faint fibre fuzz at grazing angles. No specular.
  float diff = clamp((dot(N, L) + .18) / 1.18, 0., 1.);
  vec3 fill = mix(vec3(.32, .22, .2), vec3(.95, .88, .78), N.y * .5 + .5);
  float fuzz = pow(1. - max(dot(N, V), 0.), 2.5) * .22;
  vec3 col = base * (fill * .42 + vec3(1., .93, .84) * diff * .85) * ao + vec3(.98, .86, .82) * fuzz * base * 1.6;
  gl_FragColor = vec4(col, 1.);
}`;

function knitMap(bytes: Uint8Array) {
  const tex = new THREE.DataTexture(bytes, TEX, TEX, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export async function createSwatch({ dpr, state }: { dpr: number; state: SwatchState }): Promise<() => Live> {
  const knit = await knitData(); // built on the CPU ahead of time (prefetch), in slices
  return () => build(dpr, state, knit);
}

function build(dpr: number, state: SwatchState, knitBytes: Uint8Array): Live {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  const knit = knitMap(knitBytes);
  knit.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const u = {
    uTime: { value: 0 },
    uThick: { value: 0.04 },
    uAmp: { value: 0.15 },
    uFreq: { value: 1.5 },
    uSag: { value: 0.02 },
    uKnit: { value: knit },
    uRepeat: { value: 7 },
    uBump: { value: 0.6 },
    uK: { value: 0 },
    uColor: { value: new THREE.Vector3(0.5, 0.02, 0.13) },
  };
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 2.2, 1, 128, 88, 1),
    new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG }),
  );
  mesh.rotation.set(-0.92, 0, -0.16);
  const scene = new THREE.Scene().add(mesh);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);

  let k = state.k; // eased towards state.k
  let clock = 0;
  let last = performance.now();
  return {
    canvas: renderer.domElement,
    ready: renderer.compileAsync(scene, camera),
    resize(w, h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const visible = Math.max(3.1, 4.7 / camera.aspect);
      camera.position.set(0, 0.25, visible / (2 * Math.tan(THREE.MathUtils.degToRad(14))));
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
    },
    frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      k = state.still ? state.k : lerp(k, state.k, 1 - Math.exp(-dt * 6));
      // heavier: thicker slab, smaller, slower, broader waves, deeper knit, a little more drape
      clock += dt * lerp(1.15, 0.45, k);
      u.uTime.value = state.still ? 0.8 : clock;
      u.uThick.value = lerp(0.028, 0.1, k);
      u.uAmp.value = lerp(0.13, 0.05, k);
      u.uFreq.value = lerp(2.3, 1.45, k);
      u.uSag.value = lerp(0.015, 0.07, k);
      u.uBump.value = lerp(1.1, 1.9, k);
      u.uRepeat.value = lerp(4.4, 3.6, k);
      u.uK.value = k;
      u.uColor.value.set(lerp(0.54, 0.46, k), lerp(0.03, 0.015, k), lerp(0.14, 0.11, k));
      mesh.position.y = state.still ? 0 : Math.sin(clock * 0.7) * 0.04;
      renderer.render(scene, camera);
    },
    dispose() {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
      knit.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
