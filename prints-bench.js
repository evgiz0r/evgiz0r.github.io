// The 3D prints: printable files shown under the camera that took the photo, and recorded physics runs.
const $ = id => document.getElementById(id), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const INFO = {
  square:{photo:'square', alt:'My photo of the printed square maze: red walls on a yellow floor, with its player lying beside it',
    text:'Two pins, one player, and a long channel to reach at the top. I drew it in Fusion before the AI era. An AI’s solver later found a shortcut I never planned.',
    routes:['My way, by the hooks', 'The AI’s shortcut'], link:'https://www.thingiverse.com/thing:3920312',
    top:11.5, floor:'#d9bd00', wall:'#a83a3a', split:1.03, player:'#97323a', ground:['#43413f', '#5d5a57', '#2a2928'], light:[-70, 60, 150], spark:1},
  westworld:{photo:'westworld', alt:'My photo of the printed round maze in pale yellow, with its pink player lying beside it',
    text:'Get the player to sit on the logo in the middle. I drew it in Fusion before the AI era. An AI’s solver tried 32 million positions to get there.', link:'https://www.thingiverse.com/thing:3924758',
    top:19.1, floor:'#e6c55c', wall:'#e6c55c', split:-1, player:'#b52f68', ground:['#575080', '#8f88b5', '#3f3965'], light:[90, 260, 260], spark:.35},
  marbles:{photo:'marbles', arn:776 / 656, alt:'My photo of the tower: four printed stages, orange and yellow, on a tray with steel marbles', views:{side:'Photo and 3D', '3d':'See inside'}, first:'side', link:'https://www.thingiverse.com/thing:3163974',
    text:'It counts in binary with no moving parts. I drew it in Fusion before the AI era. In the simulation 3 drops in 4 count right, and this run uses those.'},
  coaster:{sim:true, views:{follow:'Follow the car', '3d':'Whole track'}, first:'follow',
    text:'The red car’s gear rolls along the gold teeth and flaps the bird’s wings. After one lap it hangs upside down. Made with AI, simulated, not printed yet.', view:[-95, -215, 150], target:[0, 0, -10]}
};
const stage = $('pstage'), photo = $('pphoto'), RAD = Math.PI / 180;
let T, ren, camera, controls, env, cur, id, mix = 'both', at = 0, playing = false, last = 0, visible = false, dirty = true, seq = 0, tween = null;
const cache = {}, MAZE = {photo:'Photo', both:'Half and half', '3d':'3D'};

const bytes = (s, A) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new A(u.buffer); };
function geometry(m, crease = .5) {
  const q = bytes(m.v, Int16Array), g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(Float32Array.from(q, v => v / m.s), 3)); g.setIndex(new T.BufferAttribute(bytes(m.f, Uint16Array), 1));
  return T.toCreasedNormals(g, crease);
}
// Printed plastic: layer lines on the sides, diagonal infill on the tops, a second colour below the change height.
function plastic(color, o = {}) {
  const m = new T.MeshStandardMaterial({color, roughness:.42, envMapIntensity:.5});
  m.onBeforeCompile = s => {
    s.uniforms.low = {value:new T.Color(o.low || color)}; s.uniforms.split = {value:o.split ?? -1}; s.uniforms.spark = {value:o.spark || 0};
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position; vN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vN; uniform vec3 low; uniform float split, spark; uniform mat3 normalMatrix;\nfloat h3(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}')
      .replace('#include <color_fragment>', '#include <color_fragment>\nif(vP.z<split) diffuseColor.rgb=low;\nfloat gl=step(.988,h3(floor(vP*5.)))*spark; diffuseColor.rgb+=gl*.22;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float up=step(.8,abs(vN.z)); float c=mix(vP.z*3.6,(vP.x+vP.y)*1.05,up); float w=fwidth(c); float k=(1.-smoothstep(.25,.8,w))*mix(.16,.2,up);
        normal=normalize(normal+normalMatrix*mix(vec3(0,0,1),vec3(.707,.707,0),up)*sin(c*6.2832)*k);`);
  };
  return m;
}
function groundTexture([a, b, c]) {
  const n = 512, cv = document.createElement('canvas'); cv.width = cv.height = n; const x = cv.getContext('2d'), im = x.createImageData(n, n);
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = rgb(a), B = rgb(b), C = rgb(c);
  for (let i = 0; i < n * n; i++) { const r = Math.random(), k = Math.random(), to = r < .5 ? B : C, f = r > .42 && r < .5 ? .5 + k * .5 : k * k * .4; for (let j = 0; j < 3; j++) im.data[i * 4 + j] = A[j] + (to[j] - A[j]) * f; im.data[i * 4 + 3] = 255; }
  x.putImageData(im, 0, 0); const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
function base(light, size, center = [0, 0, 0]) {
  const s = new T.Scene(); s.environment = env; s.environmentIntensity = .72;
  const d = new T.DirectionalLight('#fff6e8', 1.75); d.position.set(...light).add(new T.Vector3(...center)); d.target.position.set(...center); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); d.shadow.radius = 5; d.shadow.bias = -.0006; d.shadow.normalBias = .12;
  const c = d.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = 1; c.far = 2000; s.add(d, d.target); return s;
}
function buildMaze(d, o) {
  const west = o.photo === 'westworld', mid = west ? [140, 100, 0] : [-14, 0, 0], s = base(o.light, west ? 150 : 78, mid);
  const tx = groundTexture(o.ground), S = west ? 1600 : 800; tx.repeat.set(west ? 11 : 9, west ? 11 : 9);
  const g = new T.Mesh(new T.PlaneGeometry(S, S), new T.MeshStandardMaterial({map:tx, roughness:1, envMapIntensity:.4})); g.position.set(mid[0], mid[1], 0); g.receiveShadow = true; s.add(g);
  const maze = new T.Mesh(geometry(d.maze), plastic(o.wall, {low:o.floor, split:o.split, spark:o.spark})), man = new T.Mesh(geometry(d.player), plastic(o.player, {spark:o.spark})); man.material.transparent = true;
  for (const m of [maze, man]) { m.castShadow = m.receiveShadow = true; s.add(m); }
  const X = new T.Vector3(1, 0, 0), Z = new T.Vector3(0, 0, 1), flip = new T.Quaternion().setFromAxisAngle(X, Math.PI), qz = a => new T.Quaternion().setFromAxisAngle(Z, a);
  const rest = {p:new T.Vector3(d.rest[0], d.rest[1], 0), a:d.rest[2]};
  const IN = .16, ease = t => t * t * (3 - 2 * t);
  function route(P, s) { let a = 0, b = P.length - 1; while (b - a > 1) { const m = (a + b) >> 1; P[m][0] <= s ? a = m : b = m; } const p = P[a], q = P[b], f = Math.max(0, Math.min(1, (s - p[0]) / (q[0] - p[0]))); return [1, 2, 3].map(i => p[i] + (q[i] - p[i]) * f); }
  const api = {scene:s, r:0, target:new T.Vector3(...(west ? [125, 105, 4] : [0, 0, 2])), free:new T.Vector3(...(west ? [142, -52, 172] : [-18, -80, 107])),
    get time() { const P = d.paths[api.r]; return 3.2 + P[P.length - 1][0] * .011; },
    set(t) {
      // Once it is in the maze the player turns see-through, so both pins stay in view.
      const seen = Math.max(0, Math.min(1, t * api.time / 3.2 - .6) / .4); man.material.opacity = 1 - .3 * Math.min(1, seen); man.material.depthWrite = seen === 0;
      const P = d.paths[api.r], total = P[P.length - 1][0], intro = 3.2 / api.time;
      if (t < intro) { // pick it up, turn it over, put it down at the start of the route
        const k = t / intro, e = ease(k), [x, y, a] = route(P, 0); let da = a * RAD - rest.a; da -= Math.round(da / (2 * Math.PI)) * 2 * Math.PI;
        man.position.set(rest.p.x + (x - rest.p.x) * e, rest.p.y + (y - rest.p.y) * e, o.top * e + Math.sin(Math.PI * Math.min(1, k)) * d.gap * 1.1);
        man.quaternion.copy(qz(rest.a + da * e)).multiply(new T.Quaternion().setFromAxisAngle(X, Math.PI * ease(Math.max(0, Math.min(1, (k - .15) / .7)))));
      } else { const [x, y, a] = route(P, (t - intro) / (1 - intro) * total); man.position.set(x, y, o.top); man.quaternion.copy(qz(a * RAD)).multiply(flip); }
    }};
  const c = d.cam, m = new T.Matrix4().makeBasis(new T.Vector3(...c.x), new T.Vector3(...c.y), new T.Vector3(...c.z)).setPosition(...c.pos); api.shot = {m, fov:c.fov};
  api.set(0); return api;
}
// The marble tower: four stages and a tray from the printable files, and fifteen recorded drops.
function buildMarbles(d) {
  const P = 35.45, s = base([-150, -260, 330], 150, [25, 0, -60]), stage = geometry(d.stage, .7), Y = '#f2d800', O = '#c9763f', floor = -43.2 - 3 * P;
  for (let k = 0; k < 4; k++) { const m = new T.Mesh(stage, plastic(k % 2 ? Y : O)); m.position.z = -k * P; m.castShadow = m.receiveShadow = true; s.add(m); }
  const tray = new T.Mesh(geometry(d.tray, .7), plastic(Y)); tray.position.z = -3 * P; tray.castShadow = tray.receiveShadow = true; s.add(tray);
  const tx = groundTexture(['#8a4f35', '#a4664a', '#6b3a27']); tx.repeat.set(.6, 14); const table = new T.Mesh(new T.PlaneGeometry(700, 700), new T.MeshStandardMaterial({map:tx, roughness:.7, envMapIntensity:.5})); table.position.set(25, -90, floor); table.rotation.z = .25; table.receiveShadow = true; s.add(table);
  s.background = new T.Color('#cdbfae');
  const ball = new T.SphereGeometry(4.75, 32, 24), steel = new T.MeshStandardMaterial({color:'#9a9da6', metalness:1, roughness:.22, envMapIntensity:1.5}), balls = Array.from({length:d.balls}, () => { const m = new T.Mesh(ball, steel); m.castShadow = true; s.add(m); return m; });
  // What each stage is worth, lit while it holds a marble.
  const face = (t, on) => { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.fillStyle = on ? '#2b50e0' : '#fff'; x.beginPath(); x.arc(48, 48, 46, 0, 7); x.fill(); x.fillStyle = on ? '#fff' : '#2a1b3d'; x.font = '700 58px Gabarito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 48, 52); const q = new T.CanvasTexture(c); q.colorSpace = T.SRGBColorSpace; return q; };
  const marks = [1, 2, 4, 8].map((v, k) => { const on = face(v, 1), off = face(v, 0), m = new T.Sprite(new T.SpriteMaterial({map:off, depthTest:false})); m.scale.set(10, 10, 1); m.position.set(68.5, -4, -3 - k * P); s.add(m); return {m, on, off}; });
  // Looking inside: the front half of the tower is cut away, down the middle of the marbles’ path.
  const cut = [new T.Plane(new T.Vector3(0, 1, 0), -5.9)], skins = []; s.traverse(m => { if (m.isMesh && (m.geometry === stage)) { m.material.side = T.DoubleSide; m.material.clipShadows = true; skins.push(m.material); } });
  const F = bytes(d.pos, Int16Array), six = d.counts[5][1] - 1;
  const api = {scene:s, stay:true, open(v) { skins.forEach(m => { m.clippingPlanes = v ? cut : null; m.needsUpdate = true; }); }, photoAt:six / (d.n - 1), time:d.n / d.fps + 1, target:new T.Vector3(26, 5, -68), free:new T.Vector3(-20, -290, -8), set(t) {
    const x = Math.min(d.n - 1.001, t * (d.n - 1)), i = Math.floor(x), f = x - i, n = d.balls * 3; let bits = 0;
    balls.forEach((b, k) => { const p = i * n + k * 3, q = p + n, v = [0, 1, 2].map(j => (Math.abs(F[q] - F[p]) > 5000 ? F[p + j] : F[p + j] + (F[q + j] - F[p + j]) * f) / 50); b.visible = v[0] < 200; b.position.set(...v);
      const at = Math.floor((17 - v[2]) / P); if (b.visible && at >= 0 && at < 4 && Math.abs(v[0] - 21.3) < 3 && Math.abs(v[2] + at * P + 11.5) < 3) bits |= 1 << at; });
    marks.forEach((q, k) => { const on = bits >> k & 1; if (q.v !== on) { q.v = on; q.m.material.map = on ? q.on : q.off; } });
    const c = d.counts.findIndex(e => i < e[1]), into = c < 0 ? 15 : d.counts[c][0], sum = [1, 2, 4, 8].filter((_, k) => bits >> k & 1);
    $('pcount').textContent = `Marbles dropped: ${into}. The tower reads ${sum.length > 1 ? sum.join(' + ') + ' = ' : ''}${bits}.`;
  }};
  const c = d.cam, m = new T.Matrix4().makeBasis(new T.Vector3(...c.x), new T.Vector3(...c.y), new T.Vector3(...c.z)).setPosition(...c.pos); api.shot = {m, fov:c.fov, view:c.view};
  api.set(0); return api;
}
// Plays back a recorded physics run: every body is a rigid piece with a position and a rotation per frame.
function buildSim(d, o, key) {
  const s = base([-120, -160, 300], 200);
  const mats = d.colors.map(c => new T.MeshStandardMaterial({color:new T.Color().setRGB(c[0], c[1], c[2], T.SRGBColorSpace), roughness:.4, envMapIntensity:.7, transparent:c[3] < 1, opacity:c[3], depthWrite:c[3] === 1, side:T.DoubleSide}));
  const shapes = d.meshes.map(m => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(m.v.flat(), 3)); g.setIndex(m.f.flat()); return T.toCreasedNormals(g, .6); });
  const box = new T.BoxGeometry(2, 2, 2), ball = new T.SphereGeometry(1, 40, 28), up = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI / 2);
  const groups = Array.from({length:d.bodies}, () => new T.Group()), bins = new Map(); groups.forEach(g => s.add(g));
  for (const [b, type, size, pos, q, col, mesh] of d.geoms) {
    let g; if (type === 7) g = shapes[mesh]; else if (type === 6) g = box; else if (type === 2 || type === 4) g = ball; else g = null;
    const M = new T.Matrix4().compose(new T.Vector3(...pos), new T.Quaternion(q[1], q[2], q[3], q[0]).normalize(), new T.Vector3(1, 1, 1));
    let geo; if (g) { geo = g.clone(); if (type === 6) geo.scale(...size); else if (type === 4) geo.scale(...size); else if (type === 2) geo.scale(size[0], size[0], size[0]); }
    else { geo = type === 3 ? new T.CapsuleGeometry(size[0], size[1] * 2, 3, 10) : new T.CylinderGeometry(size[0], size[0], size[1] * 2, size[0] > 20 ? 72 : 24); geo.applyQuaternion(up); }
    if (geo.index) geo = geo.toNonIndexed(); geo.deleteAttribute('uv'); geo.applyMatrix4(M);
    const k = b + ':' + col; (bins.get(k) || bins.set(k, []).get(k)).push(geo);
  }
  for (const [k, L] of bins) { const [b, c] = k.split(':').map(Number), m = new T.Mesh(T.mergeGeometries(L), mats[c]); m.castShadow = d.colors[c][3] === 1; m.receiveShadow = true; groups[b].add(m); }
  const F = bytes(d.frames, Int16Array), n = d.bodies * 7, qa = new T.Quaternion(), qb = new T.Quaternion();
  const g = new T.Mesh(new T.PlaneGeometry(4000, 4000), new T.MeshStandardMaterial({color:'#d9cfe6', roughness:1})); g.position.z = -46; g.receiveShadow = true; s.add(g); s.background = new T.Color('#d9cfe6'); s.fog = new T.Fog('#d9cfe6', 700, 1900);
  const api = {scene:s, loop:true, target:new T.Vector3(...o.target), free:new T.Vector3(...o.view), time:d.n / d.fps, car:groups[1].position, set(t) {
    const x = Math.min(d.n - 1.001, t * (d.n - 1)), i = Math.floor(x), f = x - i;
    for (let b = 0; b < d.bodies; b++) { const p = i * n + b * 7, q = p + n, G = groups[b]; G.position.set(...[0, 1, 2].map(j => (F[p + j] + (F[q + j] - F[p + j]) * f) / 50)); qa.set(F[p + 4], F[p + 5], F[p + 6], F[p + 3]).normalize(); qb.set(F[q + 4], F[q + 5], F[q + 6], F[q + 3]).normalize(); G.quaternion.slerpQuaternions(qa, qb, f); }
  }}; api.set(0); return api;
}
async function engine() {
  if (T) return; const [a, b, c, d] = await Promise.all([import('./three/three.module.min.js'), import('./three/OrbitControls.js'), import('./three/BufferGeometryUtils.js'), import('./three/RoomEnvironment.js')]);
  if (T) return; const t = {...a, ...c}; ren = new t.WebGLRenderer({canvas:$('pcanvas'), antialias:true}); T = t;
  ren.shadowMap.enabled = true; ren.localClippingEnabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.toneMapping = T.NoToneMapping;
  const pm = new T.PMREMGenerator(ren); env = pm.fromScene(new d.RoomEnvironment(), .04).texture; pm.dispose();
  camera = new T.PerspectiveCamera(38, 16 / 9, 5, 4000); camera.up.set(0, 0, 1); controls = new b.OrbitControls(camera, $('pcanvas'));
  controls.enableZoom = false; controls.enablePan = false; controls.maxPolarAngle = 1.45; $('pcanvas').style.touchAction = 'pan-y';
  controls.addEventListener('change', () => dirty = true); controls.addEventListener('start', () => { tween = null; if (mix !== '3d' && mix !== 'follow' && mix !== 'side') setMix('3d', false); });
  new ResizeObserver(frame).observe($('pcanvas'));
  if (window.__prints) window.__prints = {get cur() { return cur; }, camera, ren};
}
// The picture on the canvas: its own shape, or the same crop as the photo.
function frame() { const c = $('pcanvas'), w = c.clientWidth, h = c.clientHeight, v = mix === 'side' && cur && cur.shot.view; if (!w) return; ren.setPixelRatio(Math.min(2, devicePixelRatio)); ren.setSize(w, h, false); if (v) { camera.aspect = v[0] / v[1]; camera.setViewOffset(...v); } else { camera.clearViewOffset(); camera.aspect = w / h; } camera.updateProjectionMatrix(); dirty = true; }
function toShot() { tween = null; const s = cur.shot; s.m.decompose(camera.position, camera.quaternion, camera.scale); camera.fov = s.fov; frame(); controls.enabled = !!s.view; if (s.view) controls.target.copy(camera.position).add(camera.getWorldDirection(new T.Vector3()).multiplyScalar(camera.position.distanceTo(cur.target))); dirty = true; }
function toFree(slow) {
  controls.enabled = true; controls.target.copy(cur.target);
  if (!slow || still) { camera.position.copy(cur.free); camera.fov = 38; camera.updateProjectionMatrix(); controls.update(); dirty = true; return; }
  const p = camera.position.clone(), q = camera.quaternion.clone(), f = camera.fov, m = new T.Matrix4().lookAt(cur.free, cur.target, camera.up), q2 = new T.Quaternion().setFromRotationMatrix(m), p2 = cur.free.clone(); let k = 0;
  tween = dt => { k = Math.min(1, k + dt / 1.6); const e = k * k * (3 - 2 * k); camera.position.lerpVectors(p, p2, e); camera.quaternion.slerpQuaternions(q, q2, e); camera.fov = f + (38 - f) * e; camera.updateProjectionMatrix(); dirty = true; if (k >= 1) { tween = null; controls.update(); } };
}
const press = (box, f) => $(box).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', !!f(b)));
const NEAR = [-48, -92, 58];
function setMix(m, move = true) {
  const was = mix; mix = m; stage.dataset.mix = m === 'follow' ? '3d' : m; press('pmix', b => b.dataset.x === m); if (!cur) return;
  frame(); if (cur.open) cur.open(m === '3d');
  if (m === 'follow') { tween = null; controls.enabled = true; camera.fov = 38; camera.updateProjectionMatrix(); controls.target.copy(cur.car); camera.position.copy(cur.car).add(new T.Vector3(...NEAR)); controls.update(); dirty = true; }
  else if (m === '3d') { if (move && was !== '3d') toFree(true); else if (!move) { controls.enabled = true; controls.target.copy(cur.target); } }
  else { stop(); at = cur.photoAt || 0; show(); toShot(); }
}
function show() { if (cur) { cur.set(at); if (mix === 'follow') { const v = cur.car.clone().sub(controls.target); controls.target.add(v); camera.position.add(v); } } $('prange').value = at * 1000; dirty = true; $('pplay').textContent = playing ? 'Pause' : at >= 1 ? 'Again' : 'Play'; }
function stop() { playing = false; show(); }
function play() { if (!cur) return; if (at >= 1 || cur.stay && at === cur.photoAt) at = 0; if (mix !== '3d' && !cur.loop && !cur.stay) setMix('3d'); playing = true; show(); }
function setRoute(r) { cur.r = r; at = 0; press('proutes', b => +b.dataset.r === r); show(); }
async function open(k) {
  const my = ++seq, o = INFO[k]; id = k; playing = false; cur = null; at = 0; 
  $('ptext').textContent = o.text; $('pcount').textContent = ''; stage.style.setProperty('--arn', o.arn || 16 / 9); stage.parentNode.style.setProperty('--arn', o.arn || 16 / 9); $('plink').hidden = !o.link; if (o.link) $('plink').querySelector('a').href = o.link;
  $('proutes').hidden = !o.routes; $('proutes').innerHTML = (o.routes || []).map((t, i) => `<button type="button" data-r="${i}" aria-pressed="${!i}">${t}</button>`).join('');
  $('pmix').innerHTML = Object.entries(o.views || MAZE).map(([k, n]) => `<button type="button" data-x="${k}">${n}</button>`).join(''); photo.hidden = !o.photo; if (o.photo) { photo.src = `prints/${o.photo}.jpg`; photo.alt = o.alt; }
  stage.dataset.mix = o.photo ? o.first || 'photo' : '3d'; stage.dataset.state = 'loading';
  try {
    const [d] = await Promise.all([cache[k] || import(`./prints/${k}.js`).then(m => m.default), engine()]); if (my !== seq) return;
    cur = cache['b' + k] ||= (o.sim ? buildSim(d, o, k) : k === 'marbles' ? buildMarbles(d) : buildMaze(d, o)); cur.r = 0; stage.dataset.state = '';
    if (o.photo) { mix = ''; setMix(o.first || 'both'); } else { mix = ''; toFree(false); setMix(o.first); if (!still) playing = true; } show();
  } catch (e) { if (my !== seq) return; console.warn('3D view unavailable', e); stage.dataset.state = 'failed'; $('pmsg').textContent = 'This browser can’t show the 3D view.'; }
}
function loop(t) {
  if (!visible) return; requestAnimationFrame(loop); const dt = Math.min(.1, (t - last) / 1000); last = t; if (!cur) return;
  if (playing) { at += dt / cur.time; if (at >= 1) { if (cur.loop) at %= 1; else { at = 1; playing = false; } } show(); }
  if (tween) tween(dt); if (dirty && stage.clientWidth) { dirty = false; ren.render(cur.scene, camera); }
}
const click = (box, f) => $(box).addEventListener('click', e => { const b = e.target.closest('button'); if (b) f(b.dataset); });
click('pmix', d => setMix(d.x)); click('proutes', d => { if (!cur) return; setRoute(+d.r); if (!still) play(); });
$('pplay').addEventListener('click', () => playing ? stop() : play());
$('prange').addEventListener('input', e => { if (!cur) return; playing = false; if (mix !== '3d' && mix !== 'follow' && mix !== 'side') setMix('3d'); at = e.target.value / 1000; show(); });
// Runs only while the bench is open.
const watch = () => {
  const [v, k] = location.hash.slice(1).split('/'), on = v === 'prints' && k in INFO;
  if (on && k !== id) open(k); if (on && !visible) { last = performance.now(); requestAnimationFrame(loop); }
  visible = on; dirty = true; if (!on && playing) stop();
};
document.addEventListener('pane', watch); watch();
