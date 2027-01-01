// A web of threads under moving light (after Marta's installation) -> Phi -> map of works -> the web again.
import * as THREE from './vendor/three.module.min.js';
import { LAND, POLAND } from './geo.js';
import { WORKS, PLACES, WEB, LINES } from './content.js?v=15';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (a = 1) => (Math.random() - .5) * 2 * a;
const TAU = Math.PI * 2, clamp = THREE.MathUtils.clamp, ease = t => t * t * (3 - 2 * t);
const GDANSK = [18.65, 54.35], K = 3.2 / 180;                 // map units per degree
const onMap = ([lon, lat], z = 0) => V(lon * K, lat * K, z);
// view presets: centre of the picture and zoom
const TILT = .86;                                             // the map lies back, the Phi floats above it
const VIEWS = { world: { c: [12, 15], zoom: 1 }, poland: { c: [19.2, 52.3], zoom: 12.5 } };

export function start({ canvas, phiSlot, mapSlot, works, about }) {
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
  const N = phi.length, ids = Object.keys(PLACES);

  const chaos = new Float32Array(N * 6), form = new Float32Array(N * 6), seed = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    const [a, b] = opening[i % opening.length], n = Math.ceil(N / opening.length), k = Math.floor(i / opening.length) % n;   // each thread of the Phi starts as a piece of the web
    a.clone().lerp(b, k / n).toArray(chaos, i * 6); a.clone().lerp(b, (k + 1) / n).toArray(chaos, i * 6 + 3);
    phi[i][0].toArray(form, i * 6); phi[i][1].toArray(form, i * 6 + 3);
    seed[i * 2] = seed[i * 2 + 1] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  const attr = (n, a, s) => geo.setAttribute(n, new THREE.BufferAttribute(a, s));
  attr('position', chaos, 3); attr('form', form, 3); attr('seed', seed, 1);
  const u = {
    toForm: { value: 0 }, toMap: { value: 0 }, toChaos: { value: 0 }, time: { value: 0 }, breath: { value: 0 },
    formM: { value: new THREE.Matrix4() }, miniM: { value: new THREE.Matrix4() }, gone: { value: 0 }, narrow: { value: 1 }, slide: { value: 0 }, thin: { value: new THREE.Color().setStyle(WEB.thin, THREE.LinearSRGBColorSpace) }, wide: { value: new THREE.Color().setStyle(WEB.wide, THREE.LinearSRGBColorSpace) }, violet: { value: new THREE.Color().setStyle(WEB.violet, THREE.LinearSRGBColorSpace) },
  };
  const threads = new THREE.LineSegments(geo, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 form; attribute float seed;
      uniform float toForm, toChaos, gone, time, breath, narrow, slide; uniform vec3 thin, wide, violet; uniform mat4 formM; varying float a; varying vec3 col;
      ${SWAY}
      float st(float t){ return smoothstep(0., 1., clamp(t * 1.7 - seed * .7, 0., 1.)); }
      void main(){
        float f = st(toForm), c = st(toChaos);
        vec3 w = sway(position, time, narrow, slide);
        vec3 p = mix(mix(w, (formM * vec4(form, 1.)).xyz, f), w, c);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
        float loose = max(1. - f, c);
        a = (.2 + .1 * breath) * (1. - smoothstep(.02, .3, loose));   // seen only once they close in on the Phi; the web is drawn separately
        a *= 1. - gone;
        vec3 gold = mix(vec3(.91,.72,.29), vec3(1.,.93,.76), seed * seed), free = fract(seed * 47.) < .8 ? thin : fract(seed * 91.) < .5 ? wide : violet;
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
  const L = WORKS.length, S = 140, ribbon = new Float32Array(L * (S + 1) * 6), rim = new Float32Array(L * (S + 1) * 2), glow = new Float32Array(L * (S + 1) * 2), heat = new Float32Array(L).fill(.8), tint = new Float32Array(L * (S + 1) * 6), idx = [];
  const tints = LINES.map(c => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace));
  const lines = WORKS.map((w, n) => {
    const mates = WORKS.filter(x => x.p === w.p), j = mates.indexOf(w) - (mates.length - 1) / 2;
    for (let i = 0; i <= S; i++) { const v = (n * (S + 1) + i) * 2; rim[v] = 1; rim[v + 1] = -1; tints[n % tints.length].toArray(tint, v * 3); tints[n % tints.length].toArray(tint, v * 3 + 3); if (i < S) idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
    const pl = WORKS.filter(x => PLACES[x.p].pl_), fan = PLACES[w.p].pl_ ? (pl.indexOf(w) - (pl.length - 1) / 2) * 1.3 / pl.length : null;   // from afar Poland is one point: all its lines share one wide spindle
    return { fan, p: w.p, at: onMap(PLACES[w.p].at), bow: mates.length > 1 ? j * Math.min(.075, .62 / mates.length) : .06 };   // lines to one place open like a spindle
  });
  const ribGeo = new THREE.BufferGeometry(); ribGeo.setIndex(idx);
  for (const [n, a, k] of [['position', ribbon, 3], ['rim', rim, 1], ['glow', glow, 1], ['tint', tint, 3]]) ribGeo.setAttribute(n, new THREE.BufferAttribute(a, k));
  const HALF = innerWidth < 821 ? .35 : .5, FEATHER = .7, ribU = { alpha: { value: 0 } };   // half the width and the soft edge, in CSS pixels
  const ribbons = new THREE.Mesh(ribGeo, new THREE.ShaderMaterial({
    uniforms: ribU, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `attribute float rim, glow; attribute vec3 tint; varying float r, g; varying vec3 line; void main(){ r = rim; g = glow; line = tint; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `uniform float alpha; varying float r, g; varying vec3 line;
      void main(){ gl_FragColor = vec4(line, alpha * g * clamp((1. - abs(r)) * ${(HALF + FEATHER).toFixed(2)} / ${FEATHER.toFixed(2)}, 0., 1.)); }`,
  }));
  ribbons.frustumCulled = false; ribbons.renderOrder = 4; scene.add(ribbons);
  let hot = -1, grow = 0, drift = 0;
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

  // the same golden grains hang in the air all along the page, sinking slowly; the field wraps, so it never runs out
  const AIR = 420, air = new Float32Array(AIR * 3), airSeed = new Float32Array(AIR);
  for (let i = 0; i < AIR; i++) { air.set([rnd(8), rnd(6), -3.4 + Math.random() * 5.2], i * 3); airSeed[i] = Math.random(); }
  const airU = { slide: u.slide, t: { value: 0 }, dpr: dustU.dpr };
  const grains = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(air, 3)).setAttribute('seed', new THREE.BufferAttribute(airSeed, 1)), new THREE.ShaderMaterial({
    uniforms: airU, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float seed; uniform float slide, t, dpr; varying float a;
      void main(){ vec3 p = position; p.y = mod(p.y + 6. + slide * (2.6 + .31 * p.z) - t * (.04 + .1 * seed), 12.) - 6.; p.x += .12 * sin(t * .3 + seed * 40.);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); gl_PointSize = (1.5 + 1.7 * fract(seed * 37.)) * dpr; a = .35 + .4 * fract(seed * 17.) + .15 * sin(t * (.6 + seed) + seed * 60.); }`,
    fragmentShader: `varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(1., .8, .33, a * (1. - smoothstep(.5, 1., d))); }`,
  }));
  grains.frustumCulled = false; scene.add(grains);

  // ---------- the map: land as a field of dots, Poland as one stretched outline
  const mapGroup = new THREE.Group(); mapGroup.matrixAutoUpdate = false; scene.add(mapGroup);
  const land = new Float32Array(LAND.length / 2 * 3);
  for (let i = 0; i < LAND.length; i += 2) onMap([LAND[i] / 4, LAND[i + 1] / 4]).toArray(land, i / 2 * 3);
  const landMat = new THREE.PointsMaterial({ color: 0x746c5e, size: devicePixelRatio > 1 ? 1.35 * Math.min(devicePixelRatio, 2) : 1.7, sizeAttenuation: false, transparent: true, depthTest: false });
  const landGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(land, 3));
  const border = new Float32Array(POLAND.length / 2 * 3);
  for (let i = 0; i < POLAND.length; i += 2) onMap([POLAND[i], POLAND[i + 1]]).toArray(border, i / 2 * 3);
  const borderMat = new THREE.LineBasicMaterial({ color: 0x8d8371, transparent: true, depthTest: false });
  const landDots = new THREE.Points(landGeo, landMat);
  const outline = new THREE.LineLoop(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(border, 3)), borderMat);
  const edge = new THREE.Plane(); renderer.localClippingEnabled = true; landMat.clippingPlanes = borderMat.clippingPlanes = [edge];
  landDots.frustumCulled = outline.frustumCulled = false; mapGroup.add(landDots, outline);

  // ---------- the small solid Phi above the map: two interlaced rings and a stem, in the proportions of the logo
  const logo = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: 0xffcf45, metalness: .3, roughness: .3, emissive: 0x2a1c00, transparent: true });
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

  const view = { x: 12, y: 15, z: 0 }; let goal = { ...VIEWS.world }, onFrame = () => {};
  const mapM = new THREE.Matrix4(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), clock = new THREE.Clock(), p = V(0, 0, 0);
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
    // the flood: rises in about a second, fades over three, then the web rests in the dark
    const beat = (t + 7.2) % 8.5, flood = still ? .45 : ease(clamp(beat / 1.1, 0, 1)) * (1 - ease(clamp((beat - 1.6) / 3.2, 0, 1)));
    // the web never goes out: brightest at the top, calmer behind the Phi, the map and the texts
    const calm = ease(clamp(u.toForm.value / .85, 0, 1)), seen = .6 - .24 * calm - .06 * ease(u.toMap.value) - .04 * ease(u.toChaos.value);
    // parallax: while the page scrolls, near threads travel faster than far ones
    if (!still) {
      drift += (scrollY / H - drift) * (snap ? 1 : 1 - Math.exp(-dt * 6)); specks.position.y = drift * .45;
      u.slide.value = drift * Math.min(1, (SCREENS - 1) / (document.documentElement.scrollHeight / H));
    }
    webU.flood.value = flood; webU.seen.value = seen; webU.page.value.set(W, H); u.narrow.value = clamp(camera.aspect / 1.6, .6, 1.15);
    renderer.setClearColor(sky.copy(dark).lerp(wash, flood * seen), 1);

    // Phi: breathing keeps the few-millimetre rise
    p.copy(centre(pb)); const s = pb.height / H * vh / 2.75;
    u.formM.value.makeTranslation(p.x, p.y + (still ? 0 : (breath - .5) * .1 * s), 0)
      .multiply(m1.makeRotationY(spin)).multiply(m1.makeScale(s, s, s));

    // map: fly towards the goal
    const k = snap || still ? 1 : 1 - Math.exp(-dt * 3.4);
    view.z += (Math.log(goal.zoom) - view.z) * k;
    // from the top of the slot: air, the small Phi, air, then the map
    const small = W < 821, tall = small ? 58 : clamp(mb.height * .19, 74, 90), top = small ? 20 : 40, room = top + tall + (small ? 40 : 54), below = mb.height - room;
    p.copy(centre(mb)); p.y -= room / 2 / H * vh; const zoom = Math.exp(view.z), fit = Math.min(mb.width / W * vw / 4.5, below / H * vh / 1.66) * zoom;
    if (goal.pin) {                                           // zoom around the pointer: the place stays under it
      const X = ((goal.pin[0] + mb.left) / W - .5) * vw, Y = (.5 - (goal.pin[1] + mb.top) / H) * vh, tilt = Math.sin(TILT);
      const dy = (Y - p.y) / (Math.cos(TILT) - Y * tilt / 8), dx = X * (1 + tilt * dy / 8) - p.x;
      view.x = goal.c[0] - dx / (K * fit); view.y = goal.c[1] - dy / (K * fit);
    } else { view.x += (goal.c[0] - view.x) * k; view.y += (goal.c[1] - view.y) * k; }
    mapM.makeTranslation(p.x, p.y, 0).multiply(m1.makeRotationX(-TILT))
      .multiply(m2.makeScale(fit, fit, fit)).multiply(m1.makeTranslation(-view.x * K, -view.y * K, 0));
    { const Y = (.5 - mb.top / H) * vh; edge.set(h3.set(0, -8, -Y), 8 * Y).normalize(); }   // the land stays below the pictures
    mapGroup.matrix.copy(mapM); mapGroup.matrixWorldNeedsUpdate = true;
    // the small Phi floats above Gdansk and stays on the map when Gdansk is out of view
    p.copy(onMap(GDANSK)).applyMatrix4(mapM).project(camera);
    const gy = (1 - p.y) / 2 * H, hy = mb.top + top + tall / 2, hx = clamp((p.x + 1) / 2 * W, mb.left + 44, mb.right - 44);
    const px = vh / H, bob = still ? 0 : (breath - .5) * 5;
    logo.position.set((hx / W - .5) * vw, (.5 - (hy + bob) / H) * vh, 0); logo.scale.setScalar(tall * px / 168);
    logo.rotation.set(.12, still ? -.4 : Math.sin(t * .45) * .6, 0);
    u.miniM.value.makeTranslation(logo.position.x, logo.position.y, 0).multiply(m1.makeRotationY(logo.rotation.y)).multiply(m1.makeScale(tall * px / 2.4, tall * px / 2.4, tall * px / 2.4));
    const on = ease(clamp(u.toMap.value * 1.6 - .6, 0, 1)) * (1 - ease(u.toChaos.value));
    mapGroup.visible = on > .01; landMat.opacity = on * .75; borderMat.opacity = on * clamp((zoom - 2) / 8, 0, .8);

    grow = still ? 1 : clamp(grow + (u.toMap.value > .96 ? dt / 1.5 : -dt / .5), 0, 1); ribU.alpha.value = on; ribbons.visible = on > .01 && grow > 0;
    if (ribbons.visible) { const g = grow; grow = ease(g); drawLines(hx, hy + bob + tall * .52 + 6, dt, zoom); grow = g; }   // they start just under the foot of the Phi
    // the hand-over from the big Phi
    const go = u.toMap.value, arrive = ease(clamp((go - .6) / .38, 0, 1)) * (1 - ease(u.toChaos.value));
    u.gone.value = ease(clamp((go - .55) / .4, 0, 1));
    dust.visible = go > .005 && go < .999; dustU.go.value = go; if (!still) airU.t.value += dt;
    logo.visible = arrive > .01; gold.opacity = arrive;
    if (!still) { for (let i = 0; i < M; i++) { sp[i * 3 + 2] += speed[i] * dt; if (sp[i * 3 + 2] > 6) place(i, -40); } speckGeo.attributes.position.needsUpdate = true; }
    renderer.render(scene, camera);
    onFrame({ ready: on, zoom, shade: [(p.x + 1) / 2 * W - mb.left, gy - mb.top], project: at => { p.copy(onMap(at)).applyMatrix4(mapM).project(camera); return [(p.x + 1) / 2 * W - mb.left, (1 - p.y) / 2 * H - mb.top]; } });
  }
  (function loop() { requestAnimationFrame(loop); if (!document.hidden) step(Math.min(clock.getDelta(), .05)); })();

  return {
    look(name) { goal = { ...VIEWS[name] }; if (name === 'poland' && W < 821) goal.zoom *= 1.7; },
    near(id, pin) { const p = PLACES[id]; const c = VIEWS.poland.c; goal = p.pl_ && !pin ? { c: p.at.map((v, i) => v + (c[i] - v) * .7), zoom: 14 } : { c: p.at, zoom: p.pl_ ? 16 : 3.4, pin }; },   // a closer look, with the surroundings still visible
    dive(id) { const p = PLACES[id]; goal = { c: p.at, zoom: p.pl_ ? 90 : 24 }; },
    light(id) { hot = ids.indexOf(id); },
    set onFrame(f) { onFrame = f; },
  };
}
