// 3D trophy from assets/trophy.glb (three.js). It flies between the sections:
// hero -> between the two crests -> between the four teams -> fixtures -> register.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const canvas = document.getElementById("cup");
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
const SPAN = .70; // share of the canvas height that the trophy fills
const camera = new THREE.PerspectiveCamera(22, 1, .1, 20);
camera.position.z = .5 / SPAN / Math.tan(THREE.MathUtils.degToRad(11));
const sun = new THREE.DirectionalLight(0xfff0d0, 1.4); sun.position.set(-2, 2, 3);
const rim = new THREE.DirectionalLight(0x4d7cff, 2); rim.position.set(2, 1, -1);
const spin = new THREE.Group();
scene.add(sun, rim, spin);

let ready = false;
const draco = new DRACOLoader().setDecoderPath("https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/gltf/");
new GLTFLoader().setDRACOLoader(draco).load("assets/trophy.glb", gltf => {
  const model = gltf.scene, box = new THREE.Box3().setFromObject(model);
  const s = 1 / box.getSize(new THREE.Vector3()).y;
  model.scale.setScalar(s);
  model.position.copy(box.getCenter(new THREE.Vector3())).multiplyScalar(-s);
  model.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material; // the texture already has painted shine, so add only a little metal
    m.metalness = .45; m.roughness = .35;
    m.emissive.set(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = .25;
  });
  spin.add(model);
  ready = true;
}, undefined, err => console.error("Trophy failed to load. Run the site with Live Server.", err));

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const secs = [...document.querySelectorAll("section")];
const $q = s => document.querySelector(s);
const ease = t => t * t * (3 - 2 * t);

// Where the trophy sits in each section, in page pixels: { x, y, k (size) }
function anchors(wC) {
  const W = innerWidth, H = innerHeight, mobile = W < 800;
  const frac = (i, fx, fy, fh) => ({ x: fx * W, y: secs[i].offsetTop + fy * H, k: fh * H / (SPAN * wC) });
  const slot = (sel, fallback) => {
    const el = $q(sel); if (!el) return fallback;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: scrollY + r.top + r.height / 2, k: Math.min(1.5, r.height / (SPAN * wC)) };
  };
  return [
    mobile ? frac(0, .5, .27, .36) : frac(0, .76, .5, .66),
    slot("#vsSlot", frac(1, .5, .5, .4)),
    slot("#cupSlot", frac(2, .5, .5, .5)),
    mobile ? frac(3, .88, .12, .2) : frac(3, .92, .5, .3),
    mobile ? frac(4, .86, .9, .25) : frac(4, .84, .55, .55)
  ];
}

let lastScroll = 0, ang = 0, px, pk, t0, size = 0;
addEventListener("scroll", () => lastScroll = performance.now(), { passive: true });

function frame(ms) {
  requestAnimationFrame(frame);
  const wC = canvas.clientWidth, H = innerHeight;
  if (wC !== size) renderer.setSize(size = wC, wC, false);

  // find which two anchors we are between, dwell on each, fly in the middle
  const A = anchors(wC), s = scrollY, sA = A.map(a => a.y - H / 2);
  let i = 0; while (i < A.length - 2 && s >= sA[i + 1]) i++;
  const t = Math.min(1, Math.max(0, (s - sA[i]) / (sA[i + 1] - sA[i])));
  const g = ease(Math.min(1, Math.max(0, (t - .12) / .6)));
  const x = A[i].x + (A[i + 1].x - A[i].x) * g;
  const y = A[i].y + (A[i + 1].y - A[i].y) * g - s;
  const k = A[i].k + (A[i + 1].k - A[i].k) * g;
  if (px === undefined) { px = x; pk = k; }
  px += (x - px) * .12; pk += (k - pk) * .12;

  // team cards turn towards the trophy only while it is in their section
  $q("#cards").classList.toggle("faced", Math.abs(y - (A[2].y - s)) < H * .2 && Math.abs(s - sA[2]) < H * .45);

  if (!ready) return;
  // drop in from above once loaded, then float gently
  if (t0 === undefined) t0 = ms;
  const intro = calm ? 1 : Math.min(1, (ms - t0) / 1500);
  const drop = (1 - ease(intro)) * -(H * .9);
  const bob = calm ? 0 : Math.sin(ms / 700) * 8;
  canvas.style.transform = `translate(${px - wC / 2}px,${y - wC / 2 + drop + bob}px) scale(${pk})`;

  // spin with the scroll, then settle facing front
  const raw = s / 240, idle = performance.now() - lastScroll > 220;
  const target = idle ? Math.round(raw / (2 * Math.PI)) * 2 * Math.PI : raw;
  ang += (target - ang) * (idle ? .06 : .14);
  spin.rotation.y = ang + (calm ? 0 : Math.sin(ms / 1500) * .22);
  if (window.cupRim) rim.color.lerp(new THREE.Color(window.cupRim), .08);
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
