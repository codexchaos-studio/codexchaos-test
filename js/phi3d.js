// CODExCHAOS – rotating golden Phi (working version until the final logo arrives)
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const host = document.getElementById('phi3d');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setClearColor(0x050403, 1);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
host.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
camera.position.set(0, 0, 6.4);

const gold = new THREE.MeshStandardMaterial({
  color: 0xe8b84a, metalness: 1, roughness: 0.28,
  emissive: 0x5a3606, emissiveIntensity: 0.3
});

// Geometry follows the 2D logo (generator_logo_A2.py), 1 unit = 1000 px at 4096.
const R = 0.022;                 // thickness of the golden line
const phi = new THREE.Group();

function tube(points, closed = true) {
  const curve = new THREE.CatmullRomCurve3(points, closed, 'centripetal');
  return new THREE.Mesh(new THREE.TubeGeometry(curve, points.length * 2, R, 10, closed), gold);
}

// Two interlaced rings: each ring is an outer + inner ellipse outline.
// A gentle depth wave makes the right ring pass in front at the top
// and the left ring in front at the bottom, like the drawn logo.
const RX = 0.64, RY = 0.70, OFF = 0.175, T = 0.12, DEPTH = 0.16;
for (const side of [-1, 1]) {
  for (const inset of [0, T]) {
    const pts = [];
    for (let i = 0; i < 160; i++) {
      const a = (i / 160) * Math.PI * 2;
      const x = side * OFF + (RX - inset) * Math.cos(a);
      const y = (RY - inset) * Math.sin(a);
      const z = side * DEPTH * Math.sin(a);
      pts.push(new THREE.Vector3(x, y, z));
    }
    phi.add(tube(pts));
  }
}

// Stem with serifs, traced as a closed outline (front and back faces).
const SW = 0.075, TOP = 1.18, BW = 0.26, BH = 0.095, BR = 0.13;
function stemOutline(z) {
  const p = [];
  const v = (x, y) => p.push(new THREE.Vector3(x, y, z));
  const arc = (cx, cy, a0, a1) => {          // concave bracket between serif and stem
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
  return p;
}
for (const z of [0]) {
  const pts = stemOutline(z);
  // straight segments: one tube per edge so corners stay crisp
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    if (a.distanceTo(b) < 1e-6) continue;
    const path = new THREE.LineCurve3(a, b);
    phi.add(new THREE.Mesh(new THREE.TubeGeometry(path, 1, R, 8, false), gold));
  }
}
scene.add(phi);

// Soft golden dust around the sign
const dustGeo = new THREE.BufferGeometry();
const N = 420, pos = new Float32Array(N * 3);
for (let i = 0; i < N; i++) {
  const r = 1.4 + Math.random() * 2.6, a = Math.random() * Math.PI * 2, h = (Math.random() - 0.5) * 4.5;
  pos.set([Math.cos(a) * r, h, Math.sin(a) * r - 0.5], i * 3);
}
dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
  color: 0xf2c766, size: 0.014, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending
}));
scene.add(dust);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.3, 0.35, 0.6);
composer.addPass(bloom);
composer.addPass(new OutputPass());

function resize() {
  const w = host.clientWidth, h = host.clientHeight;
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(host);
resize();

// Pointer gently tilts the sign; drag to spin it by hand.
let tiltX = 0, spin = 0, velocity = 0.0042, dragging = false, lastX = 0;
addEventListener('pointermove', e => {
  tiltX = (e.clientY / innerHeight - 0.5) * 0.35;
  if (dragging) { velocity = (e.clientX - lastX) * 0.0009; lastX = e.clientX; }
});
host.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; host.setPointerCapture(e.pointerId); });
host.addEventListener('pointerup', () => { dragging = false; });

const clock = new THREE.Clock();
function frame() {
  const t = clock.getElapsedTime();
  if (!dragging) velocity += (0.0042 - velocity) * 0.02;   // ease back to the calm spin
  spin += velocity;
  phi.rotation.y = spin;
  phi.rotation.x += (tiltX - phi.rotation.x) * 0.05;
  // Breathing: one slow cycle (~6 s). Inhale = light grows and the sign rises a few mm,
  // exhale = light dims and the sign settles down.
  const breath = 0.5 - 0.5 * Math.cos(t * Math.PI * 2 / 6.2);
  phi.position.y = -0.06 + 0.12 * breath;
  gold.emissiveIntensity = 0.08 + 0.2 * breath;
  bloom.strength = 0.18 + 0.27 * breath;
  dust.rotation.y = -t * 0.02;
  composer.render();
  if (!still) requestAnimationFrame(frame);
}
document.documentElement.classList.add('webgl');
frame();
