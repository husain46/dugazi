// Footer renderer (lazy-loaded with three): DUGAZI forms out of cream particles on scroll, then settles into polished
// chrome: the real Anton outlines (scripts/glyphs.py) extruded with a bevel, lit only by a studio environment map whose
// slow turn is the light sweep.
import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import type { Live } from "@/lib/gl";

export type ChromeState = {
  /** Scroll progress: 0 = scattered particles, 1 = solid chrome. */
  p: number;
  /** Pointer, -1..1 (parallax tilt). */
  mx: number;
  my: number;
};
type Glyphs = { d: string; w: number; h: number };

/** Width of the word in world units. */
const WORD = 10;

const PVERT = /* glsl */ `
attribute vec3 aFrom;
attribute vec2 aSeed;     // delay, size
uniform float uP, uTime, uPx;
varying float vA;
float ease(float x) { x = clamp(x, 0., 1.); return 1. - pow(1. - x, 3.); }
void main() {
  float k = ease((uP * 1.35 - aSeed.x * .35) / .85);
  vec3 swirl = vec3(sin(uTime * .6 + aSeed.x * 40.), cos(uTime * .5 + aSeed.y * 30.), sin(uTime * .4 + aSeed.x * 17.)) * .25 * (1. - k);
  vec3 p = mix(aFrom, position, k) + swirl;
  vA = (.35 + .65 * k) * (1. - smoothstep(.78, .98, uP));
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_PointSize = uPx * (1.4 + aSeed.y * 1.8) * (1. + (1. - k) * 1.2);
  gl_Position = projectionMatrix * mv;
}`;
const PFRAG = /* glsl */ `
varying float vA;
void main() {
  vec2 q = gl_PointCoord - .5;
  float a = smoothstep(.5, .1, length(q)) * vA;
  if (a < .01) discard;
  gl_FragColor = vec4(1., .953, .84, a);
}`;

export async function createChrome({ dpr, state, lite }: { dpr: number; state: ChromeState; lite: boolean }): Promise<() => Live> {
  const g: Glyphs = await fetch("/assets/footer/dugazi.json").then((r) => r.json());
  return () => build(g, dpr, state, lite);
}

/** The studio the chrome reflects: dark wine room, a cream sky, a hard horizon, long softboxes. */
function studio(renderer: THREE.WebGLRenderer) {
  const env = new THREE.Scene();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(20, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      // what the letters' faces see (they tilt back ~10°, so they reflect 5–30° above the horizon behind the camera):
      // a dark studio, a bright band just above eye level (the classic chrome stripe), a dark horizon line, wine floor
      fragmentShader: `varying vec3 vD; void main(){
        float e = vD.y;
        vec3 c = vec3(.03, .027, .027);
        c += vec3(.9, .86, .8) * smoothstep(.5, .95, e) * .5;
        c = mix(c, vec3(.15, .02, .045), smoothstep(0., -.35, e));
        c += vec3(1.7, 1.6, 1.42) * smoothstep(.15, .2, e) * (1. - smoothstep(.27, .37, e));
        c += vec3(.5, .2, .16) * smoothstep(.02, .1, e) * (1. - smoothstep(.1, .15, e)); // warm bounce under the band
        c *= 1. - .9 * exp(-pow((e - .12) / .03, 2.));                                      // the dark horizon line
        gl_FragColor = vec4(c, 1.); }`,
    }),
  );
  env.add(sky);
  const box = (w: number, h: number, i: number, pos: [number, number, number], warm = false) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(warm ? "#ffd2a8" : "#fff3d6").multiplyScalar(i), side: THREE.DoubleSide }),
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    env.add(m);
  };
  // tall strips around the room: as the studio turns they slide across the letters (the light sweep)
  box(1.2, 14, 5, [-9, 2, 9]);
  box(0.8, 14, 4, [10, 1, 7], true);
  box(1.6, 14, 3.5, [0, 2, -12]);
  box(1, 14, 3, [12, 1, -6]);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(env, 0.02);
  pm.dispose();
  env.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  });
  return rt;
}

/** Points spread over the letters' faces (rasterised from the same path), at the front of the extrusion. */
function sample(g: Glyphs, n: number, s: number, z: number) {
  const cw = 900;
  const ch = Math.ceil((cw * g.h) / g.w) + 8;
  const c = document.createElement("canvas");
  c.width = cw;
  c.height = ch;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.scale(cw / g.w, cw / g.w);
  ctx.fill(new Path2D(g.d));
  const px = ctx.getImageData(0, 0, cw, ch).data;
  const inside: number[] = [];
  for (let i = 0; i < cw * ch; i++) if (px[i * 4 + 3] > 128) inside.push(i);
  const to = new Float32Array(n * 3);
  const from = new Float32Array(n * 3);
  const seed = new Float32Array(n * 2);
  const k = g.w / cw;
  for (let i = 0; i < n; i++) {
    const at = inside[(Math.random() * inside.length) | 0];
    const x = ((at % cw) + Math.random()) * k;
    const y = (Math.floor(at / cw) + Math.random()) * k;
    to.set([(x - g.w / 2) * s, -(y - g.h / 2) * s, z], i * 3);
    // scattered: a wide drifting cloud above and around the word
    const a = Math.random() * Math.PI * 2;
    const r = 3 + Math.random() * 6;
    from.set([Math.cos(a) * r * 1.4, Math.sin(a) * r * 0.5 + 1.5 + Math.random() * 2, (Math.random() - 0.3) * 5], i * 3);
    seed.set([Math.random(), Math.random()], i * 2);
  }
  return { to, from, seed };
}

function build(g: Glyphs, dpr: number, state: ChromeState, lite: boolean): Live {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const s = WORD / g.w;
  const depth = g.h * 0.16;
  const shapes = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${g.d}"/></svg>`).paths.flatMap((p) => p.toShapes());
  const geo = new THREE.ExtrudeGeometry(shapes, {
    depth,
    bevelEnabled: true,
    bevelThickness: g.h * 0.035,
    bevelSize: g.h * 0.022,
    bevelSegments: lite ? 3 : 5,
    curveSegments: lite ? 6 : 10,
  });
  geo.translate(-g.w / 2, -g.h / 2, -depth / 2);
  const env = studio(renderer);
  const mat = new THREE.MeshStandardMaterial({ color: 0xf2eee8, metalness: 1, roughness: 0.07, envMap: env.texture, transparent: true });
  const word = new THREE.Mesh(geo, mat);
  word.scale.set(s, -s, s); // the path is y-down (SVG); the negative scale flips it, three flips the winding for us

  const N = lite ? 2600 : 6500;
  const pts = sample(g, N, s, (depth / 2 + g.h * 0.035) * s);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute("position", new THREE.BufferAttribute(pts.to, 3));
  pg.setAttribute("aFrom", new THREE.BufferAttribute(pts.from, 3));
  pg.setAttribute("aSeed", new THREE.BufferAttribute(pts.seed, 2));
  const pu = { uP: { value: 0 }, uTime: { value: 0 }, uPx: { value: dpr } };
  const dust = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: pu, vertexShader: PVERT, fragmentShader: PFRAG, transparent: true, depthWrite: false }));
  dust.frustumCulled = false;

  const rig = new THREE.Group().add(word, dust);
  const scene = new THREE.Scene().add(rig);
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  const t0 = performance.now();
  const tilt = { x: 0, y: 0 };

  return {
    canvas: renderer.domElement,
    ready: renderer.compileAsync(scene, camera),
    resize(w, h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      // the word fills ~90% of the width (or ~80% of the height on very wide hosts)
      camera.position.set(0, 0, Math.max(WORD / 0.9 / (2 * tan * camera.aspect), ((WORD * g.h) / g.w) / 0.8 / (2 * tan)));
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      pu.uPx.value = dpr * Math.min(1.6, Math.max(0.8, w / 1200));
    },
    frame(now) {
      const t = (now - t0) / 1000;
      const p = state.p;
      const e = 1 - Math.pow(1 - THREE.MathUtils.clamp((p - 0.55) / 0.4, 0, 1), 3);
      pu.uP.value = p;
      pu.uTime.value = t;
      mat.opacity = e;
      word.visible = e > 0.001;
      word.scale.z = s * (0.08 + 0.92 * e); // the letters rise out of the dust
      tilt.x += (state.my * 0.08 - tilt.x) * 0.06;
      tilt.y += (state.mx * 0.14 - tilt.y) * 0.06;
      rig.rotation.set(-0.16 - (1 - e) * 0.35 + tilt.x, tilt.y + Math.sin(t * 0.2) * 0.03, 0);
      // the light sweep: the studio turns slowly around the word
      scene.environmentRotation.set(0, Math.sin(t * 0.22) * 0.55 + t * 0.05, 0);
      mat.envMapRotation.copy(scene.environmentRotation);
      renderer.render(scene, camera);
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      pg.dispose();
      (dust.material as THREE.Material).dispose();
      env.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
