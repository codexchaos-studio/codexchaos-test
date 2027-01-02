// A web of threads under moving light (after Marta's installation) -> Phi -> map of works -> the web again.
import * as THREE from './vendor/three.module.min.js';
import { LAND, POLAND, COUNTRIES } from './geo.js?v=2';
import { WORKS, PLACES, WEB, LINE } from './content.js?v=21';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (a = 1) => (Math.random() - .5) * 2 * a;
const TAU = Math.PI * 2, clamp = THREE.MathUtils.clamp, ease = t => t * t * (3 - 2 * t);
const GDANSK = [18.65, 54.35], K = 3.2 / 180;                 // map units per degree
const onMap = ([lon, lat], z = 0) => V(lon * K, lat * K, z);
// view presets: centre of the picture and zoom
const TILT = .86;                                             // the map lies back, the Phi floats above it
const NEAR = { mx: 3, cn: 2.6, nl: 13, ch: 13, lt: 13, hu: 13 };   // how close the map comes: the whole country fits and the neighbouring points stay in view
const VIEWS = { world: { c: [12, 15], zoom: 1 }, poland: { c: [19.2, 52.3], zoom: 12.5 } };

export function start({ canvas, phiSlot, mapSlot, works, about, story }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 1);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, .1, 80);
  camera.position.z = 8;

  // ---------- the web: threads stretched between knots, always the same composition
  let dice = 11; const die = (a, b) => { dice = (dice * 16807) % 2147483647; return a + (b - a) * dice / 2147483647; };
  // The web runs along the whole page: every knot has its moment, the scroll position (in screens) at which it passes the middle.
  const SCREENS = 9, pace = z => 2.6 + .31 * z;               // how fast a depth moves with the page: the near ones faster
  const knot = (x, when, z) => Object.assign(V(x, -when * pace(z), z), { when });
  const knots = Array.from({ length: 66 }, (_, i) => knot((i % 6 - 2.5) * 1.9 + die(-.8, .8), (Math.floor(i / 6) - .5) * .95 + die(-.3, .3), die(-3.4, 1.8)));
  const pins = Array.from({ length: 44 }, (_, i) => knot(i % 2 ? 11 : -11, (Math.floor(i / 2) - 2) * .5 + die(-.2, .2), die(-3.4, 1.6)));   // out of the picture, left and right
  const apart = (a, b) => Math.hypot(a.x - b.x, (a.when - b.when) * 2.6, a.z - b.z), web = [];   // [from, to, 1 = the second, wider colour]
  const nearest = (k, from) => from.filter(q => q !== k).map(q => [apart(q, k) * die(.65, 1.5), q]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  knots.forEach((k, i) => {
    for (const q of nearest(k, knots).slice(0, 4)) if (knots.indexOf(q) > i) web.push([k, q, 0]);
    for (const q of nearest(k, pins).slice(0, 2)) { web.push([k, q, 0]); if (die(0, 1) < .3) { const t = q.clone().add(V(0, die(-.5, .5), 0)); t.when = q.when; web.push([k, t, 0]); } }   // some run in pairs
    const far = knots.filter(q => Math.abs(q.when - k.when - 1.9) < .5); if (far.length && die(0, 1) < .5) web.push([k, far[Math.floor(die(0, far.length))], 0]);   // long ones, steep across the screen
  });
  for (let i = 0; i < 26; i++) { const a = pins[Math.floor(i / 26 * 20) * 2], b = pins.filter((q, j) => j % 2 && Math.abs(q.when - a.when) < 1.5); web.push([a, b[Math.floor(die(0, b.length))], 1]); }
  for (let i = 0; i < 12; i++) { const a = knots[Math.floor(i / 12 * 54)], b = knots.filter(q => q.when > a.when + 1.2 && q.when < a.when + 2.4); if (b.length) web.push([a, b[Math.floor(die(0, b.length))], 1]); }
  const opening = web.filter(([a, b]) => Math.min(a.when, b.when) < .9);   // what is on screen at the top of the page
  const SWAY = `vec3 sway(vec3 p, float t, float narrow, float slide){ p.x *= narrow; p.y += slide * (2.6 + .31 * p.z); float q = .16 * sin(t * .09), e = .07 * sin(t * .07 + 1.); p.xz = mat2(cos(q), -sin(q), sin(q), cos(q)) * p.xz; p.yz = mat2(cos(e), -sin(e), sin(e), cos(e)) * p.yz; return p; }`;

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
  const N = phi.length;
  // What the logo becomes between the start and the map. Same threads, always straight, tied to other nails (shapes after Marta's works).
  const turned = (i, n, a, r, y) => V(r * Math.cos(i / n * TAU + a), y, r * Math.sin(i / n * TAU + a));
  const petal = (k, t, side) => { const a = k / 8 * TAU + .2, far = .1 + 1.3 * t, w = side * .44 * Math.sin(Math.PI * Math.pow(t, .8)); return V(far * Math.cos(a) - w * Math.sin(a), far * Math.sin(a) + w * Math.cos(a), .55 * t * t - .2 + (k % 2) * .16); };
  const rail = (x, r) => V(x * 1.65, .96 - r * .64 + .13 * Math.sin(x * 3.4 + r * .8), .36 * Math.sin(x * 4.6 + r * 1.1));
  const plexus = (() => {                                       // loose knots in space, each tied to its nearest ones
    let d = 77; const r = () => (d = d * 16807 % 2147483647) / 2147483647, pts = [], ties = [];
    while (pts.length < 250) { const q = V(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); if (q.length() < 1) pts.push(q.multiply(V(1.75, 1.35, 1.1))); }
    pts.forEach((a, i) => pts.forEach((b, j) => { if (j > i) ties.push([a.distanceTo(b) * (.8 + .5 * r()), a, b]); }));
    return ties.sort((x, y) => x[0] - y[0]).slice(0, N).map(t => [t[1], t[2]]);
  })();
  const shapes = [
    i => i % 7 === 6 ? [turned(i, N, 0, 1.02, i % 2 ? 1.15 : -1.15), turned(i + 7, N, 0, 1.02, i % 2 ? 1.15 : -1.15)] : [turned(i, N, 0, 1.02, 1.15), turned(i, N, i % 2 ? 2.3 : -2.3, 1.02, -1.15)],   // the twist
    i => { const k = i % 8, t = Math.floor(i / 8) / (N / 8); return [petal(k, t, 1), petal(k, (t + .42) % 1, -1)]; },   // the flower
    i => { const r = i % 10, x = i / N * 2 - 1; return r === 9 ? [rail(x, Math.floor(i / 10) % 4), rail(Math.min(1, x + 80 / N), Math.floor(i / 10) % 4)] : [rail(x, r % 3), rail(x, r % 3 + 1)]; },   // the curtain
    i => {                                                     // the tunnel: eight hoops one behind another, crossed threads between them
      const r = 1.12, z = h => 1.1 - h * 1.25, on = (a, h) => V(r * Math.cos(a), r * Math.sin(a), z(h));
      if (i < 192) { const a = i % 24 / 24 * TAU, h = Math.floor(i / 24); return [on(a, h), on(a + TAU / 24, h)]; }
      const k = i - 192, h = k % 7, a = Math.floor(k / 14) / Math.ceil((N - 192) / 14) * TAU; return [on(a, h), on(a + (Math.floor(k / 7) % 2 ? .95 : -.95), h + 1)];
    },
    i => plexus[i % plexus.length],                            // the plexus: chaos
  ].map(f => { const a = new Float32Array(N * 6); for (let i = 0; i < N; i++) { const [p, q] = f(i); p.toArray(a, i * 6); q.toArray(a, i * 6 + 3); } return a; });
  const LAST = shapes.length + 1;                              // where the walk ends: the logo again
  const ids = Object.keys(PLACES);

  const chaos = new Float32Array(N * 6), form = new Float32Array(N * 6), seed = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    const [a, b] = opening[i % opening.length], n = Math.ceil(N / opening.length), k = Math.floor(i / opening.length) % n;   // each thread of the Phi starts as a piece of the web
    a.clone().lerp(b, k / n).toArray(chaos, i * 6); a.clone().lerp(b, (k + 1) / n).toArray(chaos, i * 6 + 3);
    phi[i][0].toArray(form, i * 6); phi[i][1].toArray(form, i * 6 + 3);
    seed[i * 2] = seed[i * 2 + 1] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  const attr = (n, a, s) => geo.setAttribute(n, new THREE.BufferAttribute(a, s));
  attr('position', chaos, 3); attr('form', form, 3); attr('seed', seed, 1); shapes.forEach((a, i) => attr('shape' + (i + 1), a, 3));
  const u = {
    toForm: { value: 0 }, at: { value: 0 }, dense: { value: .4 }, toMap: { value: 0 }, toChaos: { value: 0 }, time: { value: 0 }, breath: { value: 0 },
    formM: { value: new THREE.Matrix4() }, miniM: { value: new THREE.Matrix4() }, gone: { value: 0 }, narrow: { value: 1 }, slide: { value: 0 }, thin: { value: new THREE.Color().setStyle(WEB.thin, THREE.LinearSRGBColorSpace) }, wide: { value: new THREE.Color().setStyle(WEB.wide, THREE.LinearSRGBColorSpace) }, violet: { value: new THREE.Color().setStyle(WEB.violet, THREE.LinearSRGBColorSpace) },
  };
  const threads = new THREE.LineSegments(geo, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 form, ${shapes.map((_, i) => 'shape' + (i + 1)).join(', ')}; attribute float seed;
      uniform float at, dense, toForm, toChaos, gone, time, breath, narrow, slide; uniform vec3 thin, wide, violet; uniform mat4 formM; varying float a; varying vec3 col;
      ${SWAY}
      float st(float t){ return smoothstep(0., 1., clamp(t * 1.7 - seed * .7, 0., 1.)); }
      void main(){
        float f = st(toForm), c = st(toChaos);
        vec3 w = sway(position, time, narrow, slide);
        vec3 s = form; ${[...shapes.keys()].map(i => `s = mix(s, shape${i + 1}, st(clamp(at - ${i}., 0., 1.)));`).join(' ')} s = mix(s, form, st(clamp(at - ${LAST - 1}., 0., 1.)));
        float leg = st(fract(at)), mid = 4. * leg * (1. - leg), turn = mid * (.2 + .5 * seed);   // between two shapes each thread flies along its own arc
        s.xz = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * s.xz; s *= 1. + mid * .28 * sin(seed * 40.);
        float n4 = max(0., 1. - abs(at - 4.)), n5 = max(0., 1. - abs(at - 5.)), deep = s.z;
        s.z *= 1. - .78 * n4 * smoothstep(.02, .3, abs(at - 4.));   // the long tunnel folds up while it turns
        s += n5 * .03 * sin(time * vec3(.5, .62, .44) + s.zxy * 4.);   // the plexus never stands still
        vec3 p = mix(mix(w, (formM * vec4(s, 1.)).xyz, f), w, c);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
        float loose = max(1. - f, c);
        a = (.2 + .1 * breath) * (1. - smoothstep(.02, .3, loose));   // seen only once they close in on the Phi; the web is drawn separately
        a *= 1. - gone;
        vec3 gold = mix(vec3(.91,.72,.29), vec3(1.,.93,.76), seed * seed), free = fract(seed * 47.) < .8 ? thin : fract(seed * 91.) < .5 ? wide : violet;
        float other = clamp(min(at, ${LAST}. - at), 0., 1.) * step(.52, fract(seed * 29.)) * .85;   // away from the logo some threads turn cobalt and violet
        gold = mix(gold, fract(seed * 91.) < .6 ? wide * 1.5 : violet * 1.25, other); 
        float n1 = max(0., 1. - abs(at - 1.)), n2 = max(0., 1. - abs(at - 2.)), n3 = max(0., 1. - abs(at - 3.));
        a *= 1. + (dense - 1.) * n1 + .5 * n2 + 1.9 * n3 + n4 * (.1 + 1.6 * pow(.5 + .5 * sin(deep * 1.5 - time * 1.1), 3.)) + 1.5 * n5;   // the twist is dense, the curtain is airy: even out their light; light runs through the tunnel
        col = mix(gold, free, loose);
      }`,
    fragmentShader: `varying float a; varying vec3 col;
      void main(){ gl_FragColor = vec4(col, a); }`,
  }));
  threads.frustumCulled = false; scene.add(threads);

  // The web in the dark: barely visible threads, glints of projected light running along them, and now and then a slow flood that lights it all.
  const E = web.length, webA = new Float32Array(E * 12), webB = new Float32Array(E * 12), webK = new Float32Array(E * 16), webI = [];
  web.forEach(([a, b, wide], e) => {
    const sd = die(0, 1);
    for (let v = 0; v < 4; v++) { a.toArray(webA, (e * 4 + v) * 3); b.toArray(webB, (e * 4 + v) * 3); webK.set([v >> 1, v & 1 ? 1 : -1, sd, wide], (e * 4 + v) * 4); }
    webI.push(e * 4, e * 4 + 1, e * 4 + 2, e * 4 + 1, e * 4 + 3, e * 4 + 2);
  });
  const webGeo = new THREE.BufferGeometry(); webGeo.setIndex(webI);
  for (const [n, a, k] of [['position', webA, 3], ['far', webB, 3], ['key', webK, 4]]) webGeo.setAttribute(n, new THREE.BufferAttribute(a, k));
  const webU = { time: u.time, narrow: u.narrow, slide: u.slide, thin: u.thin, wide: u.wide, violet: u.violet, page: { value: new THREE.Vector2(1, 1) }, seen: { value: 1 }, flood: { value: 0 } };
  const net = new THREE.Mesh(webGeo, new THREE.ShaderMaterial({
    uniforms: webU, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 far; attribute vec4 key; uniform float time, narrow, slide; uniform vec2 page; varying float along, d, sd, kind, lw;
      ${SWAY}
      void main(){
        vec4 a = projectionMatrix * viewMatrix * vec4(sway(position, time, narrow, slide), 1.), b = projectionMatrix * viewMatrix * vec4(sway(far, time, narrow, slide), 1.);
        vec4 p = key.x < .5 ? a : b; vec2 t = normalize((b.xy / b.w - a.xy / a.w) * page);
        float pad = mix(5., 9., key.w); p.xy += vec2(-t.y, t.x) * key.y * pad * 2. / page * p.w;
        gl_Position = p; d = key.y * pad * p.w; lw = p.w; along = key.x * distance(position, far) * lw; sd = key.z; kind = key.w;
      }`,
    fragmentShader: `uniform float time, seen, flood; uniform vec3 thin, wide, violet; varying float along, d, sd, kind, lw;
      float h(float n){ return fract(sin(n * 127.1) * 43758.5453); }
      float noise(float x){ float i = floor(x), f = fract(x); return mix(h(i), h(i + 1.), f * f * (3. - 2. * f)); }
      void main(){
        float s = along / lw, px = abs(d / lw), way = sd < .5 ? 1. : -1., o = sd * 311.;
        float run = smoothstep(.74, .9, noise(s * .8 + o - time * way * .55)) * smoothstep(.3, .7, noise(s * 3.1 + o * 2. + time * .7));   // longer strokes of light
        float glint = smoothstep(.86, .97, noise(s * 5. + o * 3. - time * way * 1.9));                                                        // short sparks
        float lit = .25 + .75 * max(run, glint * .9) + flood * (.26 + .4 * noise(s * .5 + o + time * .3));
        float half_ = mix(.55, 1.25, kind), core = clamp((half_ + .7 - px) / .7, 0., 1.), halo = exp(-px * mix(.75, .42, kind)) * .28 * smoothstep(.15, .8, lit);
        vec3 c = mix(thin, fract(sd * 57.) < .5 ? wide : violet, kind); c = mix(c, vec3(1.), .3 * max(run, glint) * (1. - kind));
        gl_FragColor = vec4(c, min(lit, 1.) * (core + halo) * seen);
      }`,
  }));
  net.frustumCulled = false; scene.add(net);
  const dark = new THREE.Color(0, 0, 0), wash = new THREE.Color(WEB.wash), sky = new THREE.Color();

  // ---------- one line per work: a smooth ribbon drawn in screen pixels, so it never breaks, bends or thins out at any zoom
  const L = WORKS.length, S = 140, ribbon = new Float32Array(L * (S + 1) * 6), rim = new Float32Array(L * (S + 1) * 2), glow = new Float32Array(L * (S + 1) * 2), heat = new Float32Array(L).fill(.8), idx = [];
  const lines = WORKS.map((w, n) => {
    const mates = WORKS.filter(x => x.p === w.p), j = mates.indexOf(w) - (mates.length - 1) / 2;
    for (let i = 0; i <= S; i++) { const v = (n * (S + 1) + i) * 2; rim[v] = 1; rim[v + 1] = -1; if (i < S) idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
    const pl = WORKS.filter(x => PLACES[x.p].pl_), fan = PLACES[w.p].pl_ ? (pl.indexOf(w) - (pl.length - 1) / 2) * 1.3 / pl.length : null;   // from afar Poland is one point: all its lines share one wide spindle
    return { fan, p: w.p, at: onMap(PLACES[w.p].at), bow: mates.length > 1 ? j * Math.min(.075, .62 / mates.length) : .06 };   // lines to one place open like a spindle
  });
  const ribGeo = new THREE.BufferGeometry(); ribGeo.setIndex(idx);
  for (const [n, a, k] of [['position', ribbon, 3], ['rim', rim, 1], ['glow', glow, 1]]) ribGeo.setAttribute(n, new THREE.BufferAttribute(a, k));
  const HALF = innerWidth < 821 ? .35 : .5, FEATHER = .7, ribU = { line: { value: new THREE.Color().setStyle(LINE, THREE.LinearSRGBColorSpace) }, alpha: { value: 0 }, floor: { value: 0 }, soft: { value: 34 }, walls: { value: new THREE.Vector2(0, 1e5) } };   // half the width and the soft edge, in CSS pixels
  const ribbons = new THREE.Mesh(ribGeo, new THREE.ShaderMaterial({
    uniforms: ribU, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `attribute float rim, glow; varying float r, g; void main(){ r = rim; g = glow; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `uniform vec3 line; uniform float alpha, floor, soft; uniform vec2 walls; varying float r, g;
      void main(){ gl_FragColor = vec4(line, alpha * g * smoothstep(floor - soft * .3, floor + soft, gl_FragCoord.y) * smoothstep(walls.x - 1., walls.x + soft, gl_FragCoord.x) * (1. - smoothstep(walls.y - soft, walls.y + 1., gl_FragCoord.x)) * clamp((1. - abs(r)) * ${(HALF + FEATHER).toFixed(2)} / ${FEATHER.toFixed(2)}, 0., 1.)); }`,
  }));
  ribbons.frustumCulled = false; ribbons.renderOrder = 4; scene.add(ribbons);
  // every change of shape is one full turn, each about another axis; at rest a shape turns slowly about its own
  const axis = (x, y, z) => V(x, y, z).normalize(), LEGS = [axis(0, 1, 0), axis(0, 0, 1), axis(1, 0, 0), axis(1, 1, 0), axis(-1, 1, 1), axis(1, 0, 1)];
  const OWN = [axis(0, 1, 0), axis(0, 1, 0), axis(0, 0, 1), axis(.3, .25, 1), axis(0, 0, 1), axis(0, 1, 0), axis(0, 1, 0)], turns = OWN.map(() => 0), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), wrap = a => a - TAU * Math.round(a / TAU);
  let hot = -1, grow = 0, drift = 0, at = 0; const SIDES = [0, 1, -1, 1, -1, 1, 0], hold = document.querySelector('.hold'), texts = story ? [...story.querySelectorAll('.step > div')] : [];
  const e3 = V(0, 0, 0), h3 = V(0, 0, 0);
  function drawLines(hx, hy, dt, zoom) {                            // hx, hy: where all lines start, in page pixels
    const far = Math.hypot(W, H) * 2;
    h3.set((hx / W - .5) * vw, (.5 - hy / H) * vh, 0);
    lines.forEach((l, n) => {
      e3.copy(l.at).applyMatrix4(mapM); if (e3.z > 7) e3.lerpVectors(h3, e3, 7 / e3.z);   // places behind the viewer: stop in front of the lens
      e3.project(camera);
      let dx = (e3.x + 1) / 2 * W - hx, dy = (1 - e3.y) / 2 * H - hy; const full = Math.hypot(dx, dy) || 1, len = Math.min(full, far); dx *= len / full; dy *= len / full;
      const o = (l.fan === null ? l.bow : l.fan + (l.bow - l.fan) * ease(clamp((zoom - 1) / 6, 0, 1))) * len * 1.33, nx = -dy / len * o, ny = dx / len * o, drop = Math.min(len * .4, 120);
      // cubic curve: leaves the logo downwards, then swings to its place
      const ax = nx + dx * .12, ay = Math.max(drop, dy * .33 + ny), bx = dx * .67 + nx, by = dy * .67 + ny;
      heat[n] += ((hot < 0 ? .8 : ids[hot] === l.p ? 1 : .2) - heat[n]) * (1 - Math.exp(-dt * 9));
      for (let i = 0; i <= S; i++) {
        const t = i / S * grow, q = 1 - t, A = 3 * q * q * t, B = 3 * q * t * t, C = t * t * t;
        const x = hx + A * ax + B * bx + C * dx, y = hy + A * ay + B * by + C * dy;
        let tx = q * q * ax + 2 * q * t * (bx - ax) + t * t * (dx - bx), ty = q * q * ay + 2 * q * t * (by - ay) + t * t * (dy - by);
        const k = (HALF + FEATHER) / (Math.hypot(tx, ty) || 1), v = (n * (S + 1) + i) * 2; tx *= k; ty *= k;
        ribbon[v * 3] = (x - ty) / W * 2 - 1; ribbon[v * 3 + 1] = 1 - (y + tx) / H * 2;
        ribbon[v * 3 + 3] = (x + ty) / W * 2 - 1; ribbon[v * 3 + 4] = 1 - (y - tx) / H * 2;
        glow[v] = glow[v + 1] = heat[n];
      }
    });
    ribGeo.attributes.position.needsUpdate = ribGeo.attributes.glow.needsUpdate = true;
  }

  // ---------- the big Phi pours into the small one as golden dust, like an hourglass
  const G = 5200, grain = new Float32Array(G * 3), gSeed = new Float32Array(G);
  for (let i = 0; i < G; i++) { const [a, b] = phi[Math.floor(Math.random() * N)]; a.clone().lerp(b, Math.random()).toArray(grain, i * 3); gSeed[i] = Math.random(); }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(grain, 3)); dustGeo.setAttribute('seed', new THREE.BufferAttribute(gSeed, 1));
  const dustU = { formM: u.formM, miniM: u.miniM, line: u.violet, go: { value: 0 }, dpr: { value: Math.min(devicePixelRatio, 2) } };
  const dust = new THREE.Points(dustGeo, new THREE.ShaderMaterial({
    uniforms: dustU, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float seed; uniform mat4 formM, miniM; uniform float go, dpr; uniform vec3 line; varying vec3 col; varying float a;
      void main(){
        float low = (1.3 - position.y) / 2.6, t = clamp(go * 1.9 - (1. - low) * .5 - seed * .4, 0., 1.), e = t * t * (3. - 2. * t);   // the lowest grains fall first
        vec3 from = (formM * vec4(position, 1.)).xyz, to = (miniM * vec4(position, 1.)).xyz, axis = mix((formM * vec4(0., 0., 0., 1.)).xyz, (miniM * vec4(0., 0., 0., 1.)).xyz, e);
        vec3 p = mix(from, to, e); float neck = 1. - .94 * pow(sin(3.14159 * e), .6);
        p.x = axis.x + (p.x - axis.x) * neck + (fract(seed * 91.) - .5) * .05 * sin(3.14159 * e); p.z = axis.z + (p.z - axis.z) * neck;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); gl_PointSize = (1.3 + 1.5 * fract(seed * 37.)) * dpr;
        col = mix(vec3(1., .8, .33), line * 1.25, .55 * sin(3.14159 * e) * step(.55, fract(seed * 13.)));
        a = smoothstep(0., .08, go) * (1. - smoothstep(.9, 1., go)) * .8;
      }`,
    fragmentShader: `varying vec3 col; varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(col, a * (1. - smoothstep(.5, 1., d))); }`,
  }));
  dust.frustumCulled = false; scene.add(dust);

  // ---------- the map: land as a field of dots, and the border of the country being looked at
  const mapGroup = new THREE.Group(); mapGroup.matrixAutoUpdate = false; scene.add(mapGroup);
  const land = new Float32Array(LAND.length / 2 * 3);
  for (let i = 0; i < LAND.length; i += 2) onMap([LAND[i] / 4, LAND[i + 1] / 4]).toArray(land, i / 2 * 3);
  const landMat = new THREE.PointsMaterial({ color: 0x746c5e, size: devicePixelRatio > 1 ? 1.55 * Math.min(devicePixelRatio, 2) : 2.1, sizeAttenuation: false, transparent: true, depthTest: false });
  const landGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(land, 3));
  const landDots = new THREE.Points(landGeo, landMat);
  const edge = new THREE.Plane(), foot = new THREE.Plane(), left = new THREE.Plane(), right = new THREE.Plane(), SLOT = [edge, foot, left, right]; renderer.localClippingEnabled = true; landMat.clippingPlanes = SLOT;
  landDots.frustumCulled = false; mapGroup.add(landDots);
  const borders = Object.entries({ pl: [POLAND], ...COUNTRIES }).map(([id, rings]) => {
    const mat = new THREE.LineBasicMaterial({ color: 0xb5a787, transparent: true, opacity: 0, depthTest: false, clippingPlanes: SLOT });
    const loops = rings.map(r => {
      const a = new Float32Array(r.length / 2 * 3); for (let i = 0; i < r.length; i += 2) onMap([r[i], r[i + 1]]).toArray(a, i / 2 * 3);
      const loop = new THREE.LineLoop(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(a, 3)), mat); loop.frustumCulled = loop.visible = false; mapGroup.add(loop); return loop;
    });
    return { id, mat, loops, lit: 0 };
  });
  const landOf = id => PLACES[id].pl_ ? 'pl' : PLACES[id].land; let country = '';

  // ---------- the small solid Phi above the map: two interlaced rings and a stem, in the proportions of the logo
  const logo = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: 0xa87a22, metalness: .35, roughness: .42, emissive: 0x140d00, transparent: true });
  const solid = (shape, depth) => new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 1.2, bevelThickness: 1.2, bevelSegments: 3, curveSegments: 48 }).translate(0, 0, -depth / 2), gold);
  for (const s of [-1, 1]) {
    const o = new THREE.Shape().absarc(0, 0, 47, 0, TAU); o.holes.push(new THREE.Path().absarc(0, 0, 35, 0, TAU, true));
    const ring = solid(o, 8); ring.position.x = s * 13; ring.rotation.y = s * .2; logo.add(ring);
  }
  const stem = new THREE.Shape(); stem.moveTo(-20, 84); stem.lineTo(20, 84); stem.lineTo(20, 76); stem.quadraticCurveTo(7, 76, 7, 62); stem.lineTo(7, -62); stem.quadraticCurveTo(7, -76, 20, -76);
  stem.lineTo(20, -84); stem.lineTo(-20, -84); stem.lineTo(-20, -76); stem.quadraticCurveTo(-7, -76, -7, -62); stem.lineTo(-7, 62); stem.quadraticCurveTo(-7, 76, -20, 76); stem.closePath();
  logo.add(solid(stem, 15)); logo.traverse(m => { m.renderOrder = 5; m.frustumCulled = false; }); scene.add(logo);
  const lamp = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); scene.add(l); };
  scene.add(new THREE.AmbientLight(0xfff0c8, .55)); lamp(0xfffaf0, 3, -5, 5, 4); lamp(0xffc860, .9, 6, -2, 2);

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

  const view = { x: 12, y: 15, z: 0 }; let goal = { ...VIEWS.world }, onFrame = () => {};
  const mapM = new THREE.Matrix4(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), clock = new THREE.Clock(), p = V(0, 0, 0);
  function step(dt, snap) {
    const t = clock.elapsedTime, breath = .5 - .5 * Math.cos(t * TAU / 6.2);
    u.time.value = still ? 0 : t; u.breath.value = still ? .5 : breath;
    if (drag === null && !still) { vel += (.22 - vel) * .03; spin += vel * dt * clamp(1 - Math.min(at, LAST - at) * 12, 0, 1); }
    const pb = phiSlot.getBoundingClientRect(), mb = mapSlot.getBoundingClientRect(), ab = about.getBoundingClientRect();
    const hero = document.getElementById('top').getBoundingClientRect();
    // the walk past the texts: 0 and LAST = the logo, between them the other shapes; each rests while its text is read
    const sb = (story || works).getBoundingClientRect(), leg = story ? story.firstElementChild.offsetHeight : 1, phone = W < 821, way = !story ? 0 : clamp((H * (phone ? .7 : .5) - sb.top) / leg + .5, 0, LAST), i = Math.floor(way);
    const goalAt = still ? Math.round(way) : Math.min(LAST, i + clamp((way - i - .22) / .56, 0, 1)); at += (goalAt - at) * (snap || still ? 1 : 1 - Math.exp(-dt * 7)); u.at.value = at; u.dense.value = phone ? .2 : .36;
    for (let k = 0; k < texts.length; k++) texts[k].style.opacity = clamp(2 - Math.abs(way - k - 1) * 4, 0, 1);   // one text at a time
    const targets = [
      still ? 1 : clamp(-hero.top / (hero.height - H) * 1.25, 0, 1),
      clamp((H * .6 - works.getBoundingClientRect().top) / (H * .5), 0, 1),
      clamp((H * .9 - ab.top) / (H * .8), 0, 1)];
    [u.toForm, u.toMap, u.toChaos].forEach((x, i) => { x.value += (targets[i] - x.value) * (snap || still ? 1 : 1 - Math.exp(-dt * 7)); });
    // the flood: rises in about a second, fades over three, then the web rests in the dark
    const beat = (t + 7.2) % 8.5, flood = still ? .45 : ease(clamp(beat / 1.1, 0, 1)) * (1 - ease(clamp((beat - 1.6) / 3.2, 0, 1)));
    // the web never goes out: brightest at the top, calmer behind the Phi, the map and the texts
    const calm = ease(clamp(u.toForm.value / .85, 0, 1)), close = ease(clamp((Math.exp(view.z) - 1) / 1.6, 0, 1)) * ease(u.toMap.value),   // the map seen from near: the web steps back to a fifth
      seen = .49 * (.6 - .24 * calm - .06 * ease(u.toMap.value) - .04 * ease(u.toChaos.value)) * (1 - .714 * close);
    // parallax: while the page scrolls, near threads travel faster than far ones
    if (!still) {
      drift += (scrollY / H - drift) * (snap ? 1 : 1 - Math.exp(-dt * 6));
      u.slide.value = drift * Math.min(1, (SCREENS - 1) / (document.documentElement.scrollHeight / H));
    }
    webU.flood.value = flood; webU.seen.value = seen; webU.page.value.set(W, H); u.narrow.value = clamp(camera.aspect / 1.6, .6, 1.15);
    renderer.setClearColor(sky.copy(dark).lerp(wash, flood * seen), 1);

    // Phi: breathing keeps the few-millimetre rise
    if (story) hold.style.opacity = clamp((sb.top / H - .45) / .4, 0, 1);   // the name leaves, the logo stays
    const away = clamp(Math.min(at, LAST - at), 0, 1), deep = Math.max(0, 1 - Math.abs(at - 4)), j = Math.min(LAST - 1, Math.floor(at)), side = THREE.MathUtils.lerp(SIDES[j], SIDES[j + 1], ease(at - j));
    p.copy(centre(pb)); if (story) p.y -= Math.max(0, H - sb.top) / H * vh;    // it stays where it was when the start scrolls off
    p.lerp(h3.set(phone ? 0 : side * .22 * vw, (phone && story?.querySelector('h2') ? .17 : 0) * vh, 0), ease(clamp(at, 0, 1)));
    if (story) p.y += Math.max(0, H * .6 - works.getBoundingClientRect().top) * .6 / H * vh;
    const s0 = pb.height / H * vh / 2.75, s = s0 + (Math.min(s0 * 1.08, vw * .92 / 3.3) - s0) * away;
    const part = ease(clamp(at - j, 0, 1)), near = Math.round(at);
    if (!still && near > 0 && near < LAST) turns[near] = wrap(turns[near] + dt * .22 * clamp(1 - Math.abs(at - near) * 12, 0, 1));   // stands still on the way, so a turn never jumps
    turns[0] = turns[LAST] = wrap(spin);
    q0.setFromAxisAngle(LEGS[j], TAU * part).multiply(q1.setFromAxisAngle(OWN[j], turns[j] * (1 - part))).multiply(q1.setFromAxisAngle(OWN[j + 1], turns[j + 1] * part));
    u.formM.value.makeTranslation(p.x, p.y + (still ? 0 : (breath - .5) * .1 * s * (1 - away)), 0)
      .multiply(m1.makeRotationX(.22 * away * (1 - deep))).multiply(m1.makeRotationFromQuaternion(q0)).multiply(m1.makeScale(s, s, s));

    // map: fly towards the goal
    const k = snap || still ? 1 : 1 - Math.exp(-dt * 3.4);
    view.z += (Math.log(goal.zoom) - view.z) * k;
    // from the top of the slot: air, the small Phi, air, then the map
    const small = W < 821, tall = small ? 42 : clamp(mb.height * .09, 46, 58), top = small ? 18 : 12, room = top + tall + (small ? 40 : 62), below = mb.height - room;
    p.copy(centre(mb)); p.y -= room / 2 / H * vh; const zoom = Math.exp(view.z), fit = Math.min(mb.width / W * vw / 4.3, below / H * vh / 1.66) * zoom;
    if (goal.pin) {                                           // zoom around the pointer: the place stays under it
      const X = ((goal.pin[0] + mb.left) / W - .5) * vw, Y = (.5 - (goal.pin[1] + mb.top) / H) * vh, tilt = Math.sin(TILT);
      const dy = (Y - p.y) / (Math.cos(TILT) - Y * tilt / 8), dx = X * (1 + tilt * dy / 8) - p.x;
      view.x = goal.c[0] - dx / (K * fit); view.y = goal.c[1] - dy / (K * fit);
    } else { view.x += (goal.c[0] - view.x) * k; view.y += (goal.c[1] - view.y) * k; }
    mapM.makeTranslation(p.x, p.y, 0).multiply(m1.makeRotationX(-TILT))
      .multiply(m2.makeScale(fit, fit, fit)).multiply(m1.makeTranslation(-view.x * K, -view.y * K, 0));
    { const Y = (.5 - mb.top / H) * vh; edge.set(h3.set(0, -8, -Y), 8 * Y).normalize(); const F = (.5 - mb.bottom / H) * vh; foot.set(h3.set(0, 8, F), -8 * F).normalize();
      const A = (mb.left / W - .5) * vw, B = (mb.right / W - .5) * vw; left.set(h3.set(8, 0, A), -8 * A).normalize(); right.set(h3.set(-8, 0, -B), 8 * B).normalize(); }   // the land stays inside its slot, between the pictures
    ribU.walls.value.set(mb.left, mb.right).multiplyScalar(renderer.getPixelRatio());
    ribU.floor.value = (H - mb.bottom) * renderer.getPixelRatio(); ribU.soft.value = 34 * renderer.getPixelRatio();
    mapGroup.matrix.copy(mapM); mapGroup.matrixWorldNeedsUpdate = true;
    // the small Phi floats above Gdansk and stays on the map when Gdansk is out of view
    p.copy(onMap(GDANSK)).applyMatrix4(mapM).project(camera);
    const gy = (1 - p.y) / 2 * H, hy = mb.top + top + tall / 2, hx = clamp((p.x + 1) / 2 * W, mb.left + 44, mb.right - 44);
    const px = vh / H, bob = still ? 0 : (breath - .5) * 5;
    logo.position.set((hx / W - .5) * vw, (.5 - (hy + bob) / H) * vh, 0); logo.scale.setScalar(tall * px / 168);
    logo.rotation.set(.12, still ? -.4 : Math.sin(t * .45) * .6, 0);
    u.miniM.value.makeTranslation(logo.position.x, logo.position.y, 0).multiply(m1.makeRotationY(logo.rotation.y)).multiply(m1.makeScale(tall * px / 2.4, tall * px / 2.4, tall * px / 2.4));
    const on = ease(clamp(u.toMap.value * 1.6 - .6, 0, 1)) * (1 - ease(u.toChaos.value));
    mapGroup.visible = on > .01; landMat.opacity = on * .75;
    for (const b of borders) { b.lit += ((b.id === country ? 1 : 0) - b.lit) * (still ? 1 : 1 - Math.exp(-dt * 5)); b.mat.opacity = on * b.lit * .85; for (const l of b.loops) l.visible = b.lit > .01; }

    grow = still ? 1 : clamp(grow + (u.toMap.value > .96 ? dt / 1.5 : -dt / .5), 0, 1); ribU.alpha.value = on; ribbons.visible = on > .01 && grow > 0;
    if (ribbons.visible) { const g = grow; grow = ease(g); drawLines(hx, hy + bob + tall * .52 + 6, dt, zoom); grow = g; }   // they start just under the foot of the Phi
    // the hand-over from the big Phi
    const go = u.toMap.value, arrive = ease(clamp((go - .6) / .38, 0, 1)) * (1 - ease(u.toChaos.value));
    u.gone.value = ease(clamp((go - .55) / .4, 0, 1));
    dust.visible = go > .005 && go < .999; dustU.go.value = go;
    logo.visible = arrive > .01; gold.opacity = arrive;
    renderer.render(scene, camera);
    onFrame({ ready: on, zoom, shade: [(p.x + 1) / 2 * W - mb.left, gy - mb.top, clamp((gy - mb.top - top - tall) / 20, 0, 1)], project: at => { p.copy(onMap(at)).applyMatrix4(mapM).project(camera); return [(p.x + 1) / 2 * W - mb.left, (1 - p.y) / 2 * H - mb.top]; } });
  }
  (function loop() { requestAnimationFrame(loop); if (!document.hidden) step(Math.min(clock.getDelta(), .05)); })();

  return {
    look(name) { country = name === 'poland' ? 'pl' : ''; goal = { ...VIEWS[name] }; if (name === 'poland' && W < 821) goal.zoom *= 1.7; },
    near(id, pin) { country = landOf(id); const p = PLACES[id]; const c = VIEWS.poland.c; goal = p.pl_ && !pin ? { c: p.at.map((v, i) => v + (c[i] - v) * .7), zoom: 14 } : { c: p.at, zoom: p.pl_ ? 16 : NEAR[p.land], pin }; },   // a closer look, with the surroundings still visible
    dive(id) { country = landOf(id); const p = PLACES[id]; goal = { c: p.at, zoom: p.pl_ ? 90 : 24 }; },
    light(id) { hot = ids.indexOf(id); },
    set onFrame(f) { onFrame = f; },
  };
}
