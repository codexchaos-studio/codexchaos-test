// One set of threads, four states: chaos -> Phi -> map of works -> chaos again.
import * as THREE from './vendor/three.module.min.js';
import { LAND, POLAND } from './geo.js';
import { WORKS, PLACES } from './content.js?v=7';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (a = 1) => (Math.random() - .5) * 2 * a;
const TAU = Math.PI * 2, clamp = THREE.MathUtils.clamp, ease = t => t * t * (3 - 2 * t);
const GDANSK = [18.65, 54.35], K = 3.2 / 180;                 // map units per degree
const onMap = ([lon, lat], z = 0) => V(lon * K, lat * K, z);
// view presets: centre of the picture and zoom
const VIEWS = { world: { c: [12, 22], zoom: 1 }, poland: { c: [19.2, 52.5], zoom: 12.5 } };

export function start({ canvas, phiSlot, mapSlot, works, about }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 1);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, .1, 80);
  camera.position.z = 8;

  // ---------- Phi, built the way string art is built: straight threads between nails
  const phi = [];                                             // pairs of points
  const NAILS = 170, SKIP = 33;                               // long chords leave the hollow of the ring open
  for (const s of [-1, 1]) {
    const nail = i => { const a = i / NAILS * TAU; return V(s * .175 + .64 * Math.cos(a), .7 * Math.sin(a), s * .16 * Math.sin(a)); };
    for (let i = 0; i < NAILS; i++) phi.push([nail(i), nail(i + SKIP)], [nail(i), nail(i + 1)]);
  }
  const hoop = (i, y, r) => V(r * Math.cos(i / 110 * TAU), y, r * Math.sin(i / 110 * TAU));
  for (let i = 0; i < 110; i++) {                             // the stem: a twisted bundle, narrow in the waist
    phi.push([hoop(i, 1.18, .27), hoop(i + 40, -1.18, .27)], [hoop(i, 1.18, .27), hoop(i + 1, 1.18, .27)], [hoop(i, -1.18, .27), hoop(i + 1, -1.18, .27)]);
  }
  const N = phi.length, ids = Object.keys(PLACES), SEG = Math.floor(N / WORKS.length);   // every work gets one line, made of SEG threads end to end

  const chaos = new Float32Array(N * 6), form = new Float32Array(N * 6), at = new Float32Array(N * 4), along = new Float32Array(N * 2), bow = new Float32Array(N * 2);
  const seed = new Float32Array(N * 2), dest = new Float32Array(N * 2);
  const ball = () => V(rnd(), rnd(), rnd()).normalize().multiplyScalar(10);
  for (let i = 0; i < N; i++) {
    ball().toArray(chaos, i * 6); ball().toArray(chaos, i * 6 + 3);
    phi[i][0].toArray(form, i * 6); phi[i][1].toArray(form, i * 6 + 3);
    const n = i % WORKS.length, k = Math.floor(i / WORKS.length), w = WORKS[n], p = PLACES[w.p];
    const mates = WORKS.filter(x => x.p === w.p), j = mates.indexOf(w) - (mates.length - 1) / 2;
    const v = onMap(p.at), side = mates.length > 1 ? j * Math.min(.075, .62 / mates.length) : .1;   // lines to one place open like a spindle
    for (const e of [0, 1]) { at.set([v.x, v.y], (i * 2 + e) * 2); along[i * 2 + e] = k < SEG ? (k + e) / SEG : 0; bow[i * 2 + e] = side; }
    seed[i * 2] = seed[i * 2 + 1] = Math.random(); dest[i * 2] = dest[i * 2 + 1] = ids.indexOf(w.p);
  }
  const geo = new THREE.BufferGeometry();
  const attr = (n, a, s) => geo.setAttribute(n, new THREE.BufferAttribute(a, s));
  attr('position', chaos, 3); attr('form', form, 3); attr('at', at, 2); attr('along', along, 1); attr('bow', bow, 1); attr('seed', seed, 1); attr('dest', dest, 1);
  const u = {
    toForm: { value: 0 }, toMap: { value: 0 }, toChaos: { value: 0 }, time: { value: 0 }, breath: { value: 0 },
    formM: { value: new THREE.Matrix4() }, mapM: { value: new THREE.Matrix4() }, hot: { value: -1 }, alpha: { value: 1 }, hub: { value: new THREE.Vector3() }, line: { value: new THREE.Color(0x3f7bff) },
  };
  const threads = new THREE.LineSegments(geo, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 form; attribute vec2 at; attribute float seed, dest, along, bow;
      uniform float toForm, toMap, toChaos, time, breath, hot; uniform vec3 hub, line; uniform mat4 formM, mapM; varying float a; varying vec3 col;
      float st(float t){ return smoothstep(0., 1., clamp(t * 1.7 - seed * .7, 0., 1.)); }
      void main(){
        float f = st(toForm), m = st(toMap), c = st(toChaos), q = time * .05;
        vec3 w = position; w.xz = mat2(cos(q), -sin(q), sin(q), cos(q)) * w.xz;
        vec3 end = (mapM * vec4(at, 0., 1.)).xyz, d = end - hub;
        vec3 way = mix(hub, end, along) + vec3(-d.y, d.x, 0.) * bow * sin(3.14159 * along);
        vec3 p = mix(mix(mix(w, (formM * vec4(form, 1.)).xyz, f), way, m), w, c);
        vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v;
        float loose = max((1. - f) * (1. - m), c);
        a = mix(.2 + .1 * breath, .15 + .33 * seed, loose);
        a = mix(a, hot < -.5 ? .62 : (abs(dest - hot) < .5 ? 1. : .16), m * (1. - c));
        // loose threads glow in the UV colours of the installations, tight ones turn gold
        float k = fract(seed * 47.);
        vec3 gold = mix(vec3(.91,.72,.29), vec3(1.,.93,.76), seed * seed);
        vec3 uv = k < .25 ? vec3(1.,.18,.5) : k < .5 ? vec3(.2,1.,.5) : k < .72 ? vec3(1.,.45,.12) : vec3(.4,.35,1.);
        col = mix(mix(gold, uv, loose * .85), line, m * (1. - c));
      }`,
    fragmentShader: `uniform float alpha; varying float a; varying vec3 col;
      void main(){ gl_FragColor = vec4(col, a * alpha); }`,
  }));
  threads.frustumCulled = false; scene.add(threads);

  // ---------- the map: land as a field of dots, Poland as one stretched outline
  const mapGroup = new THREE.Group(); mapGroup.matrixAutoUpdate = false; scene.add(mapGroup);
  const land = new Float32Array(LAND.length / 2 * 3);
  for (let i = 0; i < LAND.length; i += 2) onMap([LAND[i] / 4, LAND[i + 1] / 4]).toArray(land, i / 2 * 3);
  const landMat = new THREE.PointsMaterial({ color: 0x746c5e, size: 2 * Math.min(devicePixelRatio, 2) * .85, sizeAttenuation: false, transparent: true, depthTest: false });
  const landGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(land, 3));
  const border = new Float32Array(POLAND.length / 2 * 3);
  for (let i = 0; i < POLAND.length; i += 2) onMap([POLAND[i], POLAND[i + 1]]).toArray(border, i / 2 * 3);
  const borderMat = new THREE.LineBasicMaterial({ color: 0x8d8371, transparent: true, depthTest: false });
  const landDots = new THREE.Points(landGeo, landMat);
  const outline = new THREE.LineLoop(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(border, 3)), borderMat);
  landDots.frustumCulled = outline.frustumCulled = false; mapGroup.add(landDots, outline);

  // ---------- specks of light, each with its own speed
  const dot = document.createElement('canvas'); dot.width = dot.height = 64;
  const g = dot.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,240,200,1)'); r.addColorStop(.25, 'rgba(242,199,102,.8)'); r.addColorStop(1, 'rgba(242,199,102,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const M = 700, sp = new Float32Array(M * 3), speed = new Float32Array(M);
  const place = (i, z) => { sp.set([rnd(17), rnd(11), z], i * 3); speed[i] = .3 + Math.random() ** 3 * 4; };
  for (let i = 0; i < M; i++) place(i, -40 + Math.random() * 46);
  const speckGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const speckMat = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot), size: .09, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending });
  const specks = new THREE.Points(speckGeo, speckMat); specks.frustumCulled = false; scene.add(specks);

  // ---------- layout: the picture always sits on its slot in the page
  let W, H, vh, vw;
  function size() {
    W = innerWidth; H = innerHeight; renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    vh = 2 * Math.tan(THREE.MathUtils.degToRad(20)) * 8; vw = vh * camera.aspect;
  }
  addEventListener('resize', size); size();
  const centre = b => V(((b.left + b.width / 2) / W - .5) * vw, (.5 - (b.top + b.height / 2) / H) * vh, 0);

  // drag turns the Phi
  let spin = .5, vel = .22, drag = null;
  phiSlot.addEventListener('pointerdown', e => { drag = e.clientX; phiSlot.setPointerCapture(e.pointerId); });
  phiSlot.addEventListener('pointermove', e => { if (drag !== null) { const d = (e.clientX - drag) * .01; spin += d; vel = d * 20; drag = e.clientX; } });
  for (const t of ['pointerup', 'pointercancel']) phiSlot.addEventListener(t, () => { drag = null; });

  const view = { x: 12, y: 22, z: 0 }; let goal = { ...VIEWS.world }, onFrame = () => {};
  const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), clock = new THREE.Clock(), p = V(0, 0, 0);
  function step(dt, snap) {
    const t = clock.elapsedTime, breath = .5 - .5 * Math.cos(t * TAU / 6.2);
    u.time.value = still ? 0 : t; u.breath.value = still ? .5 : breath;
    if (drag === null && !still) { vel += (.22 - vel) * .03; spin += vel * dt; }
    const pb = phiSlot.getBoundingClientRect(), mb = mapSlot.getBoundingClientRect(), ab = about.getBoundingClientRect();
    const hero = document.getElementById('top').getBoundingClientRect();
    const targets = [
      still ? 1 : clamp(-hero.top / (hero.height - H) * 1.25, 0, 1),
      clamp((H * .6 - works.getBoundingClientRect().top) / (H * .5), 0, 1),
      clamp((H * .9 - ab.top) / (H * .8), 0, 1)];
    [u.toForm, u.toMap, u.toChaos].forEach((x, i) => { x.value += (targets[i] - x.value) * (snap || still ? 1 : 1 - Math.exp(-dt * 7)); });
    u.alpha.value = 1 - .62 * ease(u.toChaos.value);

    // Phi: breathing keeps the few-millimetre rise
    p.copy(centre(pb)); const s = pb.height / H * vh / 2.75;
    u.formM.value.makeTranslation(p.x, p.y + (still ? 0 : (breath - .5) * .1 * s), 0)
      .multiply(m1.makeRotationY(spin)).multiply(m1.makeScale(s, s, s));

    // map: fly towards the goal
    const k = snap || still ? 1 : 1 - Math.exp(-dt * 3.4);
    view.z += (Math.log(goal.zoom) - view.z) * k;
    p.copy(centre(mb)); const zoom = Math.exp(view.z), fit = Math.min(mb.width / W * vw / 4.5, mb.height / H * vh / 2.3) * zoom;
    if (goal.pin) {                                           // zoom around the pointer: the place stays under it
      const X = ((goal.pin[0] + mb.left) / W - .5) * vw, Y = (.5 - (goal.pin[1] + mb.top) / H) * vh, tilt = Math.sin(.62);
      const dy = (Y - p.y) / (Math.cos(.62) - Y * tilt / 8), dx = X * (1 + tilt * dy / 8) - p.x;
      view.x = goal.c[0] - dx / (K * fit); view.y = goal.c[1] - dy / (K * fit);
    } else { view.x += (goal.c[0] - view.x) * k; view.y += (goal.c[1] - view.y) * k; }
    u.mapM.value.makeTranslation(p.x, p.y, 0).multiply(m1.makeRotationX(-.62))
      .multiply(m2.makeScale(fit, fit, fit)).multiply(m1.makeTranslation(-view.x * K, -view.y * K, 0));
    mapGroup.matrix.copy(u.mapM.value); mapGroup.matrixWorldNeedsUpdate = true;
    // the small Phi floats above Gdansk and stays on the map when Gdansk is out of view
    p.copy(onMap(GDANSK)).applyMatrix4(u.mapM.value).project(camera);
    const lift = W < 821 ? 46 : 64, gy = (1 - p.y) / 2 * H, hy = clamp(gy - lift, mb.top + 34, mb.bottom - 40);
    const beside = 48 * clamp(1 - Math.abs(gy - hy) / 48, 0, 1), hx = clamp((p.x + 1) / 2 * W - beside, mb.left + 34, mb.right - 34);   // no room above: step aside
    u.hub.value.set((hx / W - .5) * vw, (.5 - hy / H) * vh, 0);
    const on = ease(clamp(u.toMap.value * 1.6 - .6, 0, 1)) * (1 - ease(u.toChaos.value));
    mapGroup.visible = on > .01; landMat.opacity = on * .75; borderMat.opacity = on * clamp((zoom - 2) / 8, 0, .8);

    if (!still) { for (let i = 0; i < M; i++) { sp[i * 3 + 2] += speed[i] * dt; if (sp[i * 3 + 2] > 6) place(i, -40); } speckGeo.attributes.position.needsUpdate = true; }
    renderer.render(scene, camera);
    onFrame({ ready: on, zoom, hub: [hx - mb.left, hy - mb.top], project: at => { p.copy(onMap(at)).applyMatrix4(u.mapM.value).project(camera); return [(p.x + 1) / 2 * W - mb.left, (1 - p.y) / 2 * H - mb.top]; } });
  }
  (function loop() { requestAnimationFrame(loop); if (!document.hidden) step(Math.min(clock.getDelta(), .05)); })();

  return {
    look(name) { goal = { ...VIEWS[name] }; if (name === 'poland' && W < 821) goal.zoom *= 1.7; },
    near(id, pin) { const p = PLACES[id]; const c = VIEWS.poland.c; goal = p.pl_ && !pin ? { c: p.at.map((v, i) => v + (c[i] - v) * .7), zoom: 14 } : { c: p.at, zoom: p.pl_ ? 16 : 3.4, pin }; },   // a closer look, with the surroundings still visible
    dive(id) { const p = PLACES[id]; goal = { c: p.at, zoom: p.pl_ ? 90 : 24 }; },
    paint(line) { u.line.value.setStyle(line, THREE.LinearSRGBColorSpace); },
    light(id) { u.hot.value = ids.indexOf(id); },
    set onFrame(f) { onFrame = f; },
  };
}
