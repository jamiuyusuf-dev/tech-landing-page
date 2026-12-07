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

// ---- Ribbons: they lag behind when the trophy moves, then swing and settle ----
// The model is one single mesh, so a point only moves if it is BOTH blue/white in the
// texture (the gold never moves) AND inside the area beside the cup, above the base.
// Open index.html?ribbons to paint the moving part red.
const RIBBON = {
  side: .11,     // closer to the centre than this never moves
  baseSide: .18, // same limit lower down, so the wide base stays still
  top: .27,      // where the ribbons are tied: nothing above this moves
  bottom: -.31,  // nothing below this moves (the base)
  swing: 1,      // overall strength: 0.5 = calmer, 1.5 = wilder
};
const sway = { value: new THREE.Vector3() }, wind = { value: 0 }, clock = { value: 0 };
const num = n => n.toFixed(3);
// Marks every point of the model as ribbon (1) or trophy (0), once, after loading.
// Neighbouring points are made to agree, so no stray points get left behind or dragged along.
function ribbonMask(geometry, image) {
  const canvas = document.createElement("canvas"), w = canvas.width = image.width, h = canvas.height = image.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(image, 0, 0);
  const px = ctx.getImageData(0, 0, w, h).data, pos = geometry.attributes.position, uv = geometry.attributes.uv, n = pos.count;
  const linear = v => Math.pow(v / 255, 2.2);
  // join points that share a position (texture seams split them)
  const ids = new Map(), id = new Int32Array(n), score = [], seen = [];
  for (let i = 0; i < n; i++) {
    const key = Math.round(pos.getX(i) * 4000) + "," + Math.round(pos.getY(i) * 4000) + "," + Math.round(pos.getZ(i) * 4000);
    let k = ids.get(key);
    if (k === undefined) { k = score.length; ids.set(key, k); score.push(0); seen.push(0); }
    id[i] = k;
    const u = uv.getX(i), v = uv.getY(i);
    const o = (Math.min(h - 1, Math.floor((v - Math.floor(v)) * h)) * w + Math.min(w - 1, Math.floor((u - Math.floor(u)) * w))) * 4;
    score[k] += linear(px[o + 2]) / (linear(px[o]) + .002) > .75 ? 1 : 0;
    seen[k]++;
  }
  let mask = Float32Array.from(score, (v, k) => v / seen[k]);
  const index = geometry.index ? geometry.index.array : Array.from({ length: n }, (_, i) => i);
  const sum = new Float32Array(mask.length), count = new Float32Array(mask.length);
  for (let pass = 0; pass < 6; pass++) {
    sum.fill(0); count.fill(0);
    for (let t = 0; t < index.length; t += 3) {
      const a = id[index[t]], b = id[index[t + 1]], c = id[index[t + 2]], m = mask[a] + mask[b] + mask[c];
      sum[a] += m; sum[b] += m; sum[c] += m; count[a] += 3; count[b] += 3; count[c] += 3;
    }
    for (let k = 0; k < mask.length; k++) if (count[k]) mask[k] = sum[k] / count[k];
  }
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = mask[id[i]] > .5 ? 1 : 0;
  return out;
}

function addRibbonPhysics(material) {
  const debug = new URLSearchParams(location.search).has("ribbons");
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { uSway: sway, uWind: wind, uTime: clock,  });
    shader.vertexShader = "attribute float ribbon; uniform vec3 uSway; uniform float uWind, uTime; varying float vRibbon; varying vec3 vRest, vMoved;\n" + shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      float limit = position.y < -.2 ? ${num(RIBBON.baseSide)} : ${num(RIBBON.side)};
      float inside = smoothstep(limit - .012, limit + .012, abs(position.x)) * smoothstep(${num(RIBBON.bottom - .012)}, ${num(RIBBON.bottom + .012)}, position.y);
      float hang = clamp((${num(RIBBON.top)} - position.y) / .4, 0., 1.);
      float w = ribbon * inside * hang * hang;   // fixed at the knot, loosest at the tip
      vRibbon = ribbon * inside * step(.001, hang);
      vRest = position;
      float side = sign(position.x);
      float wave = sin(uTime * 9. - position.y * 22. + side * 1.7);
      transformed += uSway * w;
      transformed.x += wave * uWind * w * .35;
      transformed.z += cos(uTime * 7. - position.y * 18. + side) * uWind * w * .6;
      transformed.y += length(uSway.xz) * w * .45;  // a swinging rope also lifts
      vMoved = transformed;
    `);
    // Anything pulled far longer than it really is would look like glue: don't draw it
    shader.fragmentShader = "varying vec3 vRest, vMoved;\n" + shader.fragmentShader.replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
      if (length(fwidth(vMoved)) > length(fwidth(vRest)) * 2.5 + 1e-6) discard;`);
    if (debug) shader.fragmentShader = "varying float vRibbon;\n" + shader.fragmentShader.replace("#include <dithering_fragment>", "#include <dithering_fragment>\n gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.,0.,0.), vRibbon);");
  };
}

// A loose spring: the ribbons are pushed opposite to the movement and overshoot
const pos = new THREE.Vector3(), vel = new THREE.Vector3(), goal = new THREE.Vector3();
let prev, energy = 0;
function swingRibbons(ms, x, y, angle, width) {
  const dt = prev ? Math.min(3, Math.max(.25, (ms - prev.ms) / 16.7)) : 1;
  const vx = prev ? (x - prev.x) / width / dt : 0, vy = prev ? (y - prev.y) / width / dt : 0;
  const va = prev ? (angle - prev.angle) / dt : 0;
  prev = { ms, x, y, angle };
  const limit = v => THREE.MathUtils.clamp(v, -.16, .16);
  goal.set(limit(-vx * 3), limit(vy * 2.5), limit(-va * .9));
  for (let n = Math.ceil(dt), h = dt / n; n > 0; n--) {
    vel.addScaledVector(goal.clone().sub(pos), .035 * h).multiplyScalar(Math.pow(.93, h));
    pos.addScaledVector(vel, h);
  }
  pos.clampLength(0, .2);
  energy = Math.max(energy * Math.pow(.96, dt), Math.min(1, Math.hypot(vx, vy) * 14 + Math.abs(va) * 5));
  // screen directions -> model directions (the trophy is spinning)
  sway.value.copy(pos).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -angle).multiplyScalar(RIBBON.swing);
  wind.value = (.008 + energy * .07) * RIBBON.swing;
  clock.value = ms / 1000;
}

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
    o.geometry.setAttribute("ribbon", new THREE.BufferAttribute(ribbonMask(o.geometry, m.map.image), 1));
    addRibbonPhysics(m);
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
    mobile ? (() => { const r = $q(".hero h1").getBoundingClientRect(); return { x: .78 * W, y: scrollY + r.top + r.height / 2, k: .3 * H / (SPAN * wC) }; })() : frac(0, .76, .5, .66),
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

  if (!ready || window.holdCup) { canvas.style.opacity = 0; return; }
  canvas.style.opacity = 1;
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
  if (!calm) swingRibbons(ms, px, y + drop + bob, spin.rotation.y, wC);
  if (window.cupRim) rim.color.lerp(new THREE.Color(window.cupRim), .08);
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
