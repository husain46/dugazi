// Scene 10 renderer (lazy-loaded with three): the Gandaberunda tee on a cloth-like plane, floating in a burgundy room.
import * as THREE from "three";
import type { Live } from "@/lib/gl";

export type TeeState = {
  /** Scroll through the section, 0..1. The print faces the camera at 0.5. */
  p: number;
  still: boolean;
  /** Where the back-neck print is on screen (CSS px) and whether it faces the viewer. */
  onPrint?: (x: number, y: number, facing: number) => void;
};

const W = 1.86; // plane size in world units (photo aspect 924:1034)
const H = (W * 1034) / 924;
const PRINT = new THREE.Vector2(0.06, H * 0.385); // the bird print, plane coords (from the cut-out)

const VERT = /* glsl */ `
uniform float uTime;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vView;
varying float vDepth;
const float HW = ${(W / 2).toFixed(3)}, HH = ${(H / 2).toFixed(3)};

// A body-less tee: chest curve (edges fall back), a slow ripple that grows toward the hem, hem sway.
vec3 cloth(vec2 p) {
  float x = p.x / HW, hem = smoothstep(HH * .4, -HH, p.y);
  float z = -.3 * x * x - .1 * pow(abs(x), 4.);
  z += sin(p.y * 2.4 + uTime * 1.15 + p.x * 1.3) * .022 * (.35 + .65 * hem);
  z += sin(p.x * 3.1 - uTime * .8 + p.y) * .012;
  float sway = sin(uTime * .7 + p.x * .9) * .05 * hem * hem;
  return vec3(p.x + sway * .25, p.y + sway * .1 * x, z + sway);
}
void main() {
  vUv = uv;
  vec3 c = cloth(position.xy);
  vec3 tx = cloth(position.xy + vec2(.01, 0.)) - c, ty = cloth(position.xy + vec2(0., .01)) - c;
  vN = normalize(normalMatrix * normalize(cross(tx, ty)));
  vec4 mv = modelViewMatrix * vec4(c, 1.);
  vView = -mv.xyz;
  vDepth = c.z;
  gl_Position = projectionMatrix * mv;
}`;

// The photo already carries studio light, so the scene light only modulates it: a warm key from top-left,
// a soft burgundy fill from the floor, a thin rim. Cotton is matte: no real specular, just a faint sheen.
const FRAG = /* glsl */ `
uniform sampler2D uMap;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vView;
varying float vDepth;
void main() {
  vec4 tex = texture2D(uMap, vUv);
  if (tex.a < .02) discard;
  vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.);
  vec3 v = normalize(vView);
  vec3 key = normalize(vec3(-.45, .75, .55));
  float diff = max(dot(n, key), 0.) * .75 + .25;
  float fill = max(dot(n, vec3(0., -1., .3)), 0.);
  float rim = pow(1. - max(dot(n, v), 0.), 3.);
  vec3 col = tex.rgb * (.62 + .58 * diff) * vec3(1.04, 1., .95);
  col += vec3(.5, .08, .1) * fill * .16 + vec3(1., .82, .62) * rim * .22;
  col *= .86 + .14 * smoothstep(-.4, .05, vDepth); // folds falling away get a touch darker
  if (!gl_FrontFacing) col *= .38;                    // the inside of the tee
  gl_FragColor = vec4(col, tex.a);
}`;

// Contact shadow on the floor: a soft dark ellipse that tightens as the tee dips.
const SHADOW_FRAG = /* glsl */ `
uniform float uLift;
varying vec2 vUv;
void main() {
  vec2 d = (vUv - .5) * vec2(1., 2.6);
  float a = exp(-dot(d, d) * mix(7., 4., uLift)) * mix(.55, .32, uLift);
  gl_FragColor = vec4(.05, 0., .01, a);
}`;

export async function createTee({ src, dpr, state }: { src: string; dpr: number; state: TeeState }): Promise<() => Live> {
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  await img.decode();
  return () => build(img, dpr, state);
}

function build(img: HTMLImageElement, dpr: number, state: TeeState): Live {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);

  const map = new THREE.Texture(img);
  map.colorSpace = THREE.NoColorSpace; // shader works in the photo's own values
  map.anisotropy = 4;
  map.needsUpdate = true;

  const u = { uTime: { value: 0 }, uMap: { value: map } };
  const tee = new THREE.Mesh(
    new THREE.PlaneGeometry(W, H, 40, 46),
    new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: THREE.DoubleSide }),
  );
  const shadowU = { uLift: { value: 0 } };
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1),
    new THREE.ShaderMaterial({
      uniforms: shadowU,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: SHADOW_FRAG,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -H / 2 - 0.42;
  shadow.renderOrder = -1;

  const pivot = new THREE.Group().add(tee);
  const scene = new THREE.Scene().add(pivot, shadow);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  camera.position.set(0, 0.25, 7.4);
  camera.lookAt(0, -0.1, 0);

  const print = new THREE.Vector3();
  let cw = 1;
  let ch = 1;
  const t0 = performance.now();

  return {
    canvas: renderer.domElement,
    ready: renderer.compileAsync(scene, camera),
    resize(w, h) {
      cw = w;
      ch = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // desktop: tee right of the text column; phones: centred under the heading
      const wide = w / h > 1.1;
      camera.setViewOffset(w, h, wide ? -w * 0.14 : 0, 0, w, h);
      // narrow hosts: back off so the tee (and its turn) fits the width
      camera.position.z = wide ? 7.4 : Math.max(6.2, 5.2 / (w / h));
      camera.updateProjectionMatrix();
    },
    frame(now) {
      const t = state.still ? 0 : (now - t0) / 1000;
      u.uTime.value = t;
      const turn = (0.5 - state.p) * 1.9; // ±55°: never edge-on
      const bob = Math.sin(t * 0.9) * 0.07;
      pivot.rotation.set(Math.sin(t * 0.5) * 0.04 - 0.04, turn + Math.sin(t * 0.33) * 0.1, Math.sin(t * 0.6) * 0.035);
      pivot.position.y = bob;
      shadowU.uLift.value = (bob + 0.07) / 0.14;
      renderer.render(scene, camera);
      if (state.onPrint) {
        print.set(PRINT.x, PRINT.y, -0.02);
        pivot.localToWorld(print).project(camera);
        state.onPrint(((print.x + 1) / 2) * cw, ((1 - print.y) / 2) * ch, Math.cos(pivot.rotation.y));
      }
    },
    dispose() {
      tee.geometry.dispose();
      (tee.material as THREE.Material).dispose();
      shadow.geometry.dispose();
      (shadow.material as THREE.Material).dispose();
      map.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
