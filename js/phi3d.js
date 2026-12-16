// CODExCHAOS – rotating golden Phi inside a field of drifting light
// (working version until the final logo arrives)
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const host = document.getElementById('phi3d');      // layout slot for the sign
const stage = document.getElementById('stage');     // full-screen WebGL canvas behind the text
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

const renderer = new THREE.WebGLRenderer({ canvas: stage, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x000000, 1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
camera.position.set(0, 0, 8);

const gold = new THREE.MeshStandardMaterial({
  color: 0xe8b84a, metalness: 1, roughness: 0.28,
  emissive: 0x5a3606, emissiveIntensity: 0.2
});

// ---------- the sign (geometry follows generator_logo_A2.py, 1 unit = 1000 px at 4096)
const R = 0.022;
const phi = new THREE.Group();
const holder = new THREE.Group();     // placed over the layout slot; phi breathes inside it
holder.add(phi);
scene.add(holder);

const RX = 0.64, RY = 0.70, OFF = 0.175, T = 0.12, DEPTH = 0.16;
for (const side of [-1, 1]) {
  for (const inset of [0, T]) {
    const pts = [];
    for (let i = 0; i < 160; i++) {
      const a = (i / 160) * Math.PI * 2;
      pts.push(new THREE.Vector3(
        side * OFF + (RX - inset) * Math.cos(a),
        (RY - inset) * Math.sin(a),
        side * DEPTH * Math.sin(a)));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
    phi.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 320, R, 10, true), gold));
  }
}

const SW = 0.075, TOP = 1.18, BW = 0.26, BH = 0.095, BR = 0.13;
const stem = [];
const v = (x, y) => stem.push(new THREE.Vector3(x, y, 0));
const arc = (cx, cy, a0, a1) => {
  for (let i = 0; i <= 8; i++) {
    const a = (a0 + (a1 - a0) * i / 8) * Math.PI / 180;
    v(cx + BR * Math.cos(a), cy + BR * Math.sin(a));
  }
};
v(-BW, TOP); v(BW, TOP); v(BW, TOP - BH);
arc(SW + BR, TOP - BH - BR, 90, 180);
arc(SW + BR, -TOP + BH + BR, 180, 270);
v(BW, -TOP + BH); v(BW, -TOP); v(-BW, -TOP); v(-BW, -TOP + BH);
arc(-SW - BR, -TOP + BH + BR, 270, 360);
arc(-SW - BR, TOP - BH - BR, 0, 90);
v(-BW, TOP - BH);
for (let i = 0; i < stem.length; i++) {
  const a = stem[i], b = stem[(i + 1) % stem.length];
  if (a.distanceTo(b) < 1e-6) continue;
  phi.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, R, 8, false), gold));
}

// ---------- deep field of light specks, drifting towards the viewer (behind the text)
function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,240,200,1)'); r.addColorStop(0.25, 'rgba(242,199,102,.8)'); r.addColorStop(1, 'rgba(242,199,102,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
const N = 1400, NEAR = 6, FAR = -40;
const pos = new Float32Array(N * 3);
// each speck has its own speed: most drift slowly, a few rush past (units per second)
const speed = Float32Array.from({ length: N }, () => 0.35 + Math.pow(Math.random(), 2.4) * 3.6);
const spawn = (i, z) => pos.set([(Math.random() - 0.5) * 34, (Math.random() - 0.5) * 22, z], i * 3);
for (let i = 0; i < N; i++) spawn(i, FAR + Math.random() * (NEAR - FAR));
const fieldGeo = new THREE.BufferGeometry();
fieldGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
const field = new THREE.Points(fieldGeo, new THREE.PointsMaterial({
  map: dotTexture(), size: 0.09, sizeAttenuation: true, transparent: true, opacity: 0.85,
  depthWrite: false, blending: THREE.AdditiveBlending, color: 0xf2c766
}));
scene.add(field);

// ---------- post: bloom only strong enough to make the lines glint
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.3, 0.15, 0.7);
composer.addPass(bloom);
composer.addPass(new OutputPass());

function place() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  // put the sign over its slot in the page layout
  const r = host.getBoundingClientRect();
  const viewH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
  const viewW = viewH * camera.aspect;
  holder.position.x = ((r.left + r.width / 2) / w - 0.5) * viewW;
  holder.position.y = (0.5 - (r.top + r.height / 2) / h) * viewH;
  holder.scale.setScalar((r.height / h) * viewH / 2.7);
}
addEventListener('resize', place);
new ResizeObserver(place).observe(host);
place();

// ---------- interaction: pointer tilts, drag spins
let tiltX = 0, spin = 0, velocity = 0.0042, dragging = false, lastX = 0;
addEventListener('pointermove', e => {
  tiltX = (e.clientY / innerHeight - 0.5) * 0.35;
  if (dragging) { velocity = (e.clientX - lastX) * 0.0009; lastX = e.clientX; }
});
host.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; host.setPointerCapture(e.pointerId); });
host.addEventListener('pointerup', () => { dragging = false; });

const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  if (!dragging) velocity += (0.0042 - velocity) * 0.02;
  spin += velocity;
  phi.rotation.y = spin;
  phi.rotation.x += (tiltX - phi.rotation.x) * 0.05;

  // breathing: inhale = brighter and a few mm up, exhale = dimmer and settles down
  const breath = 0.5 - 0.5 * Math.cos(t * Math.PI * 2 / 6.2);
  phi.position.y = -0.06 + 0.12 * breath;
  gold.emissiveIntensity = 0.06 + 0.2 * breath;
  bloom.strength = 0.15 + 0.25 * breath;

  // fly slowly through the specks
  for (let i = 0; i < N; i++) {
    const k = i * 3 + 2;
    pos[k] += speed[i] * dt;
    if (pos[k] > NEAR) spawn(i, FAR);
  }
  fieldGeo.attributes.position.needsUpdate = true;

  composer.render();
  if (!still) requestAnimationFrame(frame);
}
document.documentElement.classList.add('webgl');
frame();
