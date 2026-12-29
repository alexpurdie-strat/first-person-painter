import * as THREE from 'three';
import { computeBoundsTree, disposeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';
import { settings, sliders } from './settings.js';
import { PLACES } from './places.js';
import { loadWorlds, fitCamera } from './world.js';
import { InkPass } from './ink.js';
import { ColorPass } from './color.js';
import { Paint } from './paint.js';
import { Page } from './page.js';
import { createPanel } from './panel.js';
import { Journey } from './journey.js';
import { Life, loadAnimals } from './life.js';
import { Nudge } from './nudge.js';
import { Walker } from './walker.js';
import { Held } from './held.js';
import { Sitter } from './sit.js';
import { Frame, cut, tan } from './frames.js';
import { CLIP } from './glsl.js';
import { graft } from './next.js';
import { splash } from './splash.js';

THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree; THREE.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree; THREE.Mesh.prototype.raycast = acceleratedRaycast; // quick ray casts, for placing things
const MODELS = import.meta.env.BASE_URL + 'models/', phone = matchMedia('(pointer: coarse)').matches;
const canvas = document.getElementById('page'), msg = document.getElementById('msg'), $ = (id) => document.getElementById(id);
try {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // shaders already write sRGB
  renderer.autoClear = false;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, page = new Page(settings), places = {};
  const [painter, worlds] = await Promise.all([Sitter.load(MODELS + 'painter.glb'), loadWorlds(PLACES), loadAnimals(MODELS + 'animals.glb')]);
  let P = null, passage = null; // P: the place you are in, or whose page is on the table. passage: a page on its way out of its opening, or back into it.

  // A place is a page and the world behind it. All of them share the large drawing surfaces, since only one is drawn at a time.
  const build = (spec, world) => {
    world.sloping = !!(spec.heart || spec.steps);
    const first = places.square, s = { ...settings, enter: { ...settings.enter, ...spec.enter } }; for (const p of world.parts) p.geometry.computeBoundsTree({ indirect: true });
    const ink = new InkPass(world, s, first?.ink), color = new ColorPass(world, spec.sun, first?.color, spec.air), paint = new Paint(s), life = new Life(world, ink, color, s, calm, spec), me = (places[spec.id] = {}), frames = spec.frames.map((f, i) => new Frame(f, me, i)), walker = spec.look ? null : new Walker(world, s, life, calm, frames), held = new Held(ink, color, life, s, calm);
    const sitter = walker && new Sitter(painter, ink, color, life, walker, s, calm, spec.seats ?? []), journey = new Journey(s, world.camera, calm); journey.hold = !!first; for (const f of frames) { f.places = places; f.build(ink, color, life.map, world.parts.find((p) => p.name === 'wood_teal')?.map); }
    Object.assign(me, { spec, id: spec.id, title: spec.title, first: !first, world, frames, ink, color, paint, life, walker, held, sitter, journey, nudge: new Nudge(s, paint, world.objectOf, calm), picture: new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 }), colored: false });
    Object.defineProperty(me, 'arch', { get: () => frames.find((f) => f.focus) ?? frames.find((f) => f.count > 1) ?? frames[0] }); // the opening you are looking at
    walker?.listen(canvas, () => P === me && !passage && journey.stage === 'inside', sitter, { pick: () => choose() }); if (sitter && spec.indoors) sitter.inside = [-2.8, 2.8, -2.8, 2.4]; if (sitter) sitter.around = () => me.next.flatMap((n) => n.meshes).filter((m) => m.visible && m.parent === color.scene); if (!first) color.bake(renderer); return me;
  };
  PLACES.forEach((spec, i) => build(spec, worlds[i])); P = places.square;
  // Where each page is seen from: standing square in front of its opening, looking through.
  const portal = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), portalB = portal.clone(), beyond = { data: places.square.ink.data.clone(), target: places.square.ink.target.clone(), color: places.square.color.target.clone(), shadow: new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: new THREE.DepthTexture(2048, 2048, THREE.FloatType) }) }, lens = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
  const doorTo = (p) => { for (const o of Object.values(places)) for (const f of o.frames) if (!f.home && f.all.includes(p.id)) return f; };
  // What is painted next door is built into the place you are in, on both sides of the opening, as soon as the two are joined.
  const lent = (p, f, id) => { const g = places[id], rule = (g.spec.lends ?? {})[p.id] ?? ((q, name, from) => q.z < -1.0 && q.z > -34 && !/grass|cobble|hill|mountain|water|straw/.test(name) && !/^(Crates|Clutter|Market|Props|Undergrowth|Stones|Posts|Fountain|Boats|Railings|Jetty|Gate|Ivy|Hedgerow)/.test(from)); return graft(p, f, g, f.other(id).M.clone().multiply(new THREE.Matrix4().makeScale(-1, 1, -1)).multiply(f.inv).invert(), f.over ? (q, ...n) => f.over(q) && rule(q, ...n) : rule, !!p.spec.indoors); };
  for (const p of Object.values(places)) p.next = p.spec.indoors ? [lent(p, p.frames[0], p.spec.indoors)] : [];
  // Two openings become one: from now on f and g are the two sides of the same way through.
  const join = (f, g) => { f.lock(g.place.id, g); g.lock(f.place.id, f); if (f.flat) return; for (const [a, b] of [[f, g], [g, f]]) if (!a.place.spec.indoors && !b.place.spec.indoors) { const n = lent(a.place, a, b.place.id); a.place.next.push(n); } };
  // The rest of the way: openings not yet used offer what is still unpainted. Once nothing of their kind is left, they find each other,
  // so every loose end becomes a way round: the place with the most of them goes first, and no place opens onto itself.
  const onward = () => {
    const all = Object.values(places).flatMap((p) => p.frames).filter((f) => f.onward && !f.sure); for (const f of all) f.offer(f.all.filter((id) => !places[id].colored));
    const free = all.filter((f) => !f.count && f.place.colored), many = (f) => free.filter((g) => g.kind === f.kind && g.place === f.place).length, linked = (a, b) => a.place.frames.some((f) => f.sure && f.page() === b.place.id);
    for (;;) { let pair = null, best = -1; for (const a of free) for (const b of free) { if (a.kind !== b.kind || a.place === b.place || (a.kind === 'arch' && all.some((f) => f.kind === 'arch' && f.count))) continue; const worth = many(a) + many(b) + (linked(a, b) ? 0 : 0.5); if (worth > best) { best = worth; pair = [a, b]; } } if (!pair) return; join(...pair); for (const f of pair) free.splice(free.indexOf(f), 1); }
  };
  const near = (p, on) => { for (const n of p.next) n.show(on && places[n.id].colored); };
  const frameCam = (p) => { const cam = p.world.camera; if (p.first) { fitCamera(cam, innerWidth / innerHeight); cam.updateMatrixWorld(); return; } const f = doorTo(p), at = f.stand_(), home = f.other(p.id), m = new THREE.Matrix4().compose(at.p, at.q, new THREE.Vector3(1, 1, 1)).premultiply(f.across(p.id)); m.decompose(cam.position, cam.quaternion, cam.scale); cam.aspect = innerWidth / innerHeight; cam.fov = Journey.fov(cam.aspect); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); const o = new THREE.Vector3(...home.at).addScaledVector(home.n, home.clear ?? 1.0); if (home.flat) cut(cam, new THREE.Vector3(...home.at), home.n); else p.clip = new THREE.Vector4(home.n.x, home.n.y, home.n.z, -o.dot(home.n)); };
  const clip = (p) => (p?.clip ? CLIP.value.copy(p.clip) : CLIP.value.set(0, 0, 0, 1));
  let W = 1920, H = 1080, scale = 1, dirty = true, showing = 'page';

  // On the page, ink, color and paper are still, so they are drawn once per window size and only the paint runs.
  const drawPage = (p = P) => {
    const cam = p.world.camera; near(p, false); p.life.show(false); p.held.show(false); p.sitter?.show(false); p.color.shade(renderer);
    p.ink.quad.material.uniforms.air.value = -1; clip(p); p.ink.render(renderer, cam, W, H, scale); p.color.render(renderer, cam, W, H, scale, p.paint.a?.texture ?? null, 0); clip(null); showing = 'page';
  };
  // Keeps a picture of the page as it looks now, for the archway.
  const keep = (p) => { p.picture.setSize(renderer.domElement.width, renderer.domElement.height); page.render(renderer, p.paint.a.texture, false, 0, 0, null, { to: p.picture }); };
  const lay = (p) => {
    const cam = p.world.camera; frameCam(p); const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    drawPage(p); p.paint.resize(renderer, p.ink.target.texture, W, H, t * cam.aspect, t); if (page.for !== `${W},${H},${scale}`) { page.for = `${W},${H},${scale}`; page.resize(renderer, p.ink.target.texture, p.color.target.texture, p.color.target.textures[1], W, H, scale); }
    clip(p); p.ink.freeze(renderer, cam, W, H); clip(null); p.paint.mapObjects(renderer, p.ink.frozen.textures[1], p.world.objectOf); p.nudge.resize(p.ink.frozen.textures[1], W, H); p.color.setPage(cam, p.ink.frozen.textures[0]); p.journey.resize(innerWidth / innerHeight); keep(p);
  };
  let later = 0; const others = () => { for (const p of Object.values(places)) { if (p !== P) lay(p); } lay(P); dirty = true; };
  const layout = () => {
    const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio, phone ? 1.6 : 2); scale = (h * dpr) / 1080; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); H = 1080; W = (1080 * w) / h; lay(P); dirty = true;
    clearTimeout(later); later = setTimeout(others, 180); // the other pages follow once the window settles
  };
  layout(); clearTimeout(later); others();
  for (const p of Object.values(places).reverse()) { p.life.show(true); p.held.show(true); p.sitter?.place0(); p.sitter?.show(true); p.color.shade(renderer); p.color.render(renderer, p.world.camera, W, H, scale, p.paint.a.texture, 0); p.ink.render(renderer, p.world.camera, W, H, scale); drawPage(p); } // load everything now, so stepping in never stutters
  page.overlay(renderer, places.square.picture.texture, 0, 0, 360); places.square.life.awake = true; addEventListener('resize', layout);

  // Moving the pointer paints. No click; on touch, dragging paints.
  // Slow movement gives a fine tip, sweeping opens it up. Speed is smoothed so the stroke swells rather than jumps.
  let last = null, speed = 0, radius = settings.brush.slowSize; const stopped = [960, 540];
  const tip = () => { const b = settings.brush, t = Math.min(1, Math.max(0, (speed - 120) / Math.max(1, b.sweepSpeed - 120))); return b.slowSize + (b.size - b.slowSize) * t * t * (3 - 2 * t); };
  const at = (e) => [(e.clientX / innerWidth) * W, (1 - e.clientY / innerHeight) * H, e.timeStamp];
  canvas.addEventListener('pointermove', (e) => {
    P.journey.glance((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    if (P.journey.stage !== 'page' || passage) { last = null; return; }
    for (const q of (e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e])) {
      const p = at(q); if (last) {
        const d = Math.hypot(p[0] - last[0], p[1] - last[1]); if (d < 1.5) continue;
        const ms = Math.max(1, p[2] - last[2]); speed += ((d / ms) * 1000 - speed) * (1 - Math.exp(-ms / 90));
        const next = tip(); P.nudge.stir(); P.paint.stroke(last[0], last[1], p[0], p[1], radius, next); radius = next; [stopped[0], stopped[1]] = p;
      } else { speed = 0; radius = settings.brush.slowSize; }
      last = p;
    }
  });
  canvas.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { last = at(e); speed = 0; radius = settings.brush.slowSize; } });
  for (const t of ['pointerleave', 'pointercancel', 'pointerup']) canvas.addEventListener(t, (e) => { if (t === 'pointerleave' || e.pointerType !== 'mouse') last = null; });

  // ---------- openings ----------
  const soft = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
  // A click or tap on a bare page takes it out to be colored; on a closed door it opens the door. True if it did either.
  const choose = () => { const f = P.arch; if (passage || !f?.focus) return false; if (f.wing && !f.ajar) { f.ajar = true; return true; } const to = places[f.page()]; if (to.colored || (f.wing && f.leaf < 0.6)) return false; P.walker.halt(); if (document.pointerLockElement) document.exitPointerLock(); f.settle(); start('open', f, to); return true; };
  const start = (kind, frame, to) => { const v = frame.place.journey.view, aim = frame.stand_(); passage = { kind, frame, from: frame.place, to, t: 0, p: v.position.clone(), q: v.quaternion.clone(), aim, wide: Math.hypot(W / H, 1) * frame.half(v.fov, frame.deep) }; if (kind === 'open') { const e = new THREE.Euler().setFromQuaternion(v.quaternion, 'YXZ'); frame.was = { p: v.position.clone(), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(e.x, e.y, 0, 'YXZ')) }; } showing = 'world'; };
  const putBack = () => { const to = P, f = to.source; if (to.colored) { join(f, to.frames.find((g) => g.home)); onward(); } keep(to); if (showing !== 'page') drawPage(to); P = f.place; if (to.colored && !to.life.awake) { to.life.reset(); to.life.awake = true; } start('close', f, to); const v = P.journey.view; v.position.copy(passage.aim.p); v.quaternion.copy(passage.aim.q); v.updateMatrixWorld(); P.life.show(true); }; // the page settles back into its opening, and from then on the place is simply there
  const move = (dt) => {
    const m = passage, v = m.from.journey.view, open = m.kind === 'open', flat = m.frame.flat; m.t = Math.min(1, m.t + dt / (open ? 2.0 : flat ? 2.8 : 1.9)); const k = open ? soft(m.t / 0.6) : flat ? soft((m.t - 0.45) / 0.55) : 0, [a, b] = open ? [m, m.aim] : [m.aim, m.frame.was];
    if (!calm) { v.position.lerpVectors(a.p, b.p, k); v.quaternion.slerpQuaternions(a.q, b.q, k); v.updateMatrixWorld(); }
    if (m.t < 1) return; passage = null;
    if (open) { P = m.to; P.source = m.frame; P.journey.reset(); P.nudge.reset(); last = null; drawPage(); dirty = true; }
    else { const end = flat ? m.frame.was : m.aim; v.position.copy(end.p); v.quaternion.copy(end.q); m.from.walker.take(v); }
  };
  // Through an opening on foot. The next place takes over in mid-stride, from exactly the same view.
  const through = () => { if (P.sitter.on) return; const w = P.walker; for (const f of P.frames) { if (f.flat || !f.open || f.t < 1) continue; const q = f.local(w.pos); if (q.z >= 0 || q.z < -0.7 || Math.abs(q.x) > f.w / 2 + 0.1 || q.y < -1 || q.y > f.h) continue; cross(f); return; } };
  const cross = (f) => {
    const from = P, id = f.page(), to = places[id], T = f.across(id), e = new THREE.Vector3(0, 0, -1).transformDirection(T), turned = Math.atan2(-e.x, -e.z), j = from.journey, base = (j.base ?? 0) + turned, home = f.other(id); from.life.show(true); from.held.show(false); from.sitter.show(false);
    P = to; to.journey.arrive(base); to.walker.adopt(from.walker, T, turned); to.held.adopt(from.held, turned); to.sitter.reset(); to.journey.view.fov = j.view.fov; to.walker.update(1e-4, to.journey.view); for (const g of to.frames) { g.focus = false; g.update(0, to.journey.view, false); } arrive();
  };
  addEventListener('wheel', (e) => { const f = P.arch; if (passage || !f?.focus || P.journey.stage !== 'inside') return; e.preventDefault(); f.scroll(e.deltaMode ? e.deltaY * 30 : Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX, e.timeStamp); }, { passive: false });
  addEventListener('keydown', (e) => { if (e.code === 'Escape' && P.source && P.journey.stage === 'page' && !passage) putBack(); }); // leave a page half colored; the paint stays
  const card = $('arch'), name = $('archname'), how = $('archhow'); let told = '';
  for (const [id, d] of [['prev', -1], ['next', 1]]) $(id).addEventListener('click', () => { $(id).blur(); P.arch.step(d); });
  name.addEventListener('click', () => { name.blur(); choose(); });
  const say = (k, t) => `<span class="k">${k}</span><span class="t">${t}</span>`;
  const label = (on) => {
    const f = P.arch, shut = f?.wing && !f.ajar, to = f?.count ? places[f.page()] : null, many = f?.count > 1, now = on && f?.focus && !(to.colored && !many) ? `${to.id}|${to.colored}|${shut}|${f.slot}` : ''; if (now === told) return; told = now; card.classList.toggle('on', !!now); if (!now) return; // a place that is already there needs no caption
    name.textContent = shut ? f.title : to.title; card.classList.toggle('one', !many); how.innerHTML = shut ? say('Click to open it', 'Tap to open it') : to.colored ? say('Walk in, or scroll to turn the page', 'Walk in') : many ? say('Scroll to turn the page, click to color it', 'Tap the page to color it') : say('Click to color it', 'Tap to color it');
  };

  // ---------- controls ----------
  const hint = $('hint'), act = $('act'), says = act.lastElementChild; let said = '';
  act.addEventListener('click', () => { act.blur(); P.sitter.use(); });
  const offer = (inside) => { const now = (inside && !P.arch?.focus && P.sitter?.offer?.[0]) || ''; if (now === said) return; said = now; act.classList.toggle('on', !!now); act.classList.toggle('rest', now === 'Stand up'); if (now) says.textContent = now; }; // a small prompt for what E does here
  const finish = () => { if (P.journey.stage === 'page' && !passage) P.journey.begin(...stopped, W, H); };
  const newPage = () => { passage = null; for (const p of Object.values(places)) { p.journey.reset(); p.life.reset(); p.life.awake = p.first; p.walker?.reset(); p.held.reset(); p.sitter?.reset(); for (const f of p.frames) { f.reset(); f.pose(); } p.nudge.reset(); p.paint.clear(renderer); p.colored = false; for (const n of p.next) if (!n.page) n.drop(); p.next = p.next.filter((n) => n.page); near(p, false); } onward(); P = places.square; offer(false); label(false); others(); panel.report(0); panel.todo([]); };
  const panel = createPanel(settings, sliders, { onChange: () => { dirty = true; P.paint.idle = Math.min(P.paint.idle, 1); }, onClear: newPage, onFinish: finish });
  // The tuning panel is out of sight. The ` key, or ?settings in the address, brings it back.
  const drawer = $('panel'); drawer.hidden = !new URLSearchParams(location.search).has('settings'); addEventListener('keydown', (e) => { if (e.code === 'Backquote' && !e.repeat) { drawer.hidden = !drawer.hidden; if (!drawer.hidden && document.pointerLockElement) document.exitPointerLock(); } });
  document.documentElement.style.setProperty('--splash', splash());
  const NOTE = { wash: 'One last wash…', done: 'One last wash…', travel: 'Stepping in…', inside: 'Inside the page' };

  // Keeps the walk smooth on a busy machine: a run of late frames trims sharpness a step; a long calm spell gives it back.
  const quality = { now: phone ? 0.7 : 1, taps: 6, late: 0, seen: 0, calm: 0, wait: 6, judge(ms) {
    if (ms > 90) return; this.seen++; if (ms > 18.6) this.late++; if (this.seen < 30) return; const bad = this.late > 4; this.calm = bad ? 0 : this.calm + 0.5; this.seen = this.late = 0;
    if (bad && this.now > 0.56) { if (this.rose) { this.wait = Math.min(60, this.wait * 2); this.rose = false; } this.now = Math.max(0.55, this.now - 0.15); } else if (this.calm > this.wait && this.now < 1) { this.now = Math.min(1, this.now + 0.15); this.calm = 0; this.rose = true; } } };
  let lastPose = ''; const v3 = (c) => [...c.position.toArray(), ...c.quaternion.toArray(), c.fov, c.aspect].map((x) => x.toFixed(5)).join();
  // Once inside, let go of the last button, so Space jumps instead of pressing it; on touch, fold the settings out of the way.
  const arrive = () => { document.activeElement?.blur?.(); if (innerWidth < 900 || matchMedia('(any-pointer: coarse)').matches) $('panel').open = false; };
  // Tells the page what hangs in each opening: a still page, or a live view of the place beyond.
  const dress = (p, view, H_, alive) => (u) => {
    u.frames.value = p.frames.length; u.ratio.value = W / H; u.inv.value.multiplyMatrices(view.matrixWorld, view.projectionMatrixInverse); u.eye.value.setFromMatrixPosition(view.matrixWorld); u.portal.value = portal.texture; u.portalB.value = portalB.texture; u.turn.value.set(-1, 0, 0, 0); u.airy.value = alive ? p.frames.findIndex((f) => f.kind === 'gate' && f.live) : -1; if (!alive) u.portal.value = u.portalB.value = null;
    p.frames.forEach((f, i) => {
      u.fI.value[i].copy(f.inv); u.fW.value[i].set(f.w / 2, f.y0, f.h, f.round); if (!f.count) { u.fS.value[i].set(f.z, 1, f.eye, 0); u.fL.value[i].set(0, 0); return; }
      const T = f.turned_, a = places[T ? f.front : f.page()], live = alive && a.colored && f.live; u.fS.value[i].set(f.z, f.half(p.journey.view.fov, f.open ? 0 : f.deep), f.eye, f.on); u.fL.value[i].set(+live, f.flat ? 1 + (calm ? 0 : p.life.time) : 0); u[`pic${i}`].value = live ? null : a.picture.texture;
      if (T) { const b = places[f.back]; u.turn.value.set(i, T, +(live), +(alive && b.colored && f.live)); u.onB.value = 1; u.picB.value = b.picture.texture; u.toScreen.value.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse).multiply(f.M); }
    });
  };
  // Draws the place beyond an opening, as seen from where you stand.
  const glimpse = (f, id, view, box, into) => {
    f.place.ink.quad.material.uniforms.air.value = -1; const to = places[id], home = f.other(id), k = 1, j = f.place.journey, q = quality; new THREE.Matrix4().multiplyMatrices(f.across(id), view.matrixWorld).decompose(lens.position, lens.quaternion, lens.scale); lens.fov = view.fov; lens.aspect = view.aspect; lens.updateMatrixWorld(); lens.updateProjectionMatrix(); cut(lens, new THREE.Vector3(...home.at), home.n);
    near(to, true); to.life.show(true); to.held.show(false); to.sitter?.show(false); for (const g of to.frames) { g.pose(); if (g === home) for (const o of [...g.paper, ...g.glass]) o.visible = false; }
    to.color.shade(renderer, 4, beyond.shadow); to.color.render(renderer, lens, W, H, scale, to.paint.a.texture, k, settings.enter.maxColor * q.now * 0.85, beyond.color, box); to.ink.render(renderer, lens, W, H, scale, settings.enter.sharpness, j.pan(H), settings.enter.maxLines * q.now * 0.85, q.taps, 0.2, beyond, box, 1);
    into.setSize(canvas.width, canvas.height); page.render(renderer, to.paint.a.texture, true, k, 0, null, { frames: dress(to, lens, H, false), to: into, from: beyond, box });
    home.pose();
  };
  const drawWorld = (dt = 0) => {
    const { journey: j, color, ink, paint, sitter } = P, v = j.view, k = j.enter; showing = 'world'; near(P, true);
    if (k >= 1) { // farther openings first, so the nearest is never overdrawn
      const seen = P.frames.filter((f) => f.count && f.sees).map((f) => ({ f, d: f.local(v.position).length(), box: f.box(v) })); for (const f of P.frames) f.live = false; const woke = new Set(); let lit = 0; // each opening in view has a surface of its own
      for (const { f, d, box } of seen.sort((a, b) => b.d - a.d)) { if (!box || d > 45 || lit > 1) continue; const T = f.turned_, ids = T ? [f.front, f.back] : [f.page()]; if (!ids.some((id) => places[id].colored) || (!T && f.t < 1)) continue; f.live = T ? 1 : ++lit; ids.forEach((id, i) => { const p = places[id]; if (!p.colored) return; if (!woke.has(p)) { woke.add(p); p.life.eye.copy(v.position).applyMatrix4(f.across(id)); p.life.update(dt); } glimpse(f, id, v, box, (T ? i : lit > 1) ? portalB : portal); }); }
    }
    const free = P.frames.findIndex((f) => f.kind === 'gate' && f.live); ink.quad.material.uniforms.air.value = free < 0 ? -1 : 200 + free; color.shade(renderer, 2);
    color.render(renderer, v, W, H, scale, paint.a.texture, k, settings.enter.maxColor * quality.now); ink.render(renderer, v, W, H, scale, settings.enter.sharpness, j.pan(H), settings.enter.maxLines * quality.now, quality.taps, 1 - 0.8 * k, undefined, null, k);
    page.render(renderer, paint.a.texture, true, k, Math.max(j.veil, sitter.veil), null, { frames: dress(P, v, H, true) });
  };
  // Draws every place once, out of sight, so nothing has to be prepared in the middle of a step.
  const warm = () => { for (const p of Object.values(places)) for (const q of Object.values(places)) { const f = q.frames.find((f) => !f.home && f.all.includes(p.id)); if (!f) continue; p.held.show(true); p.sitter?.show(true); glimpse(f, p.id, q.world.camera, [0, 0, 1, 1], portal); p.life.show(false); near(p, false); break; } };
  const tick = (dt) => {
    if (passage) { // between page and opening
      const m = passage, { life, held, walker, journey, frames } = m.from; move(dt); if (!passage && P !== m.from) { if (showing === 'page') page.render(renderer, P.paint.a.texture, false); return; }
      life.show(true); life.update(dt); held.update(dt, journey.view, walker); held.show(true); for (const f of frames) f.update(dt, journey.view, false); offer(false); label(false); hint.classList.remove('on'); drawWorld(dt); lastPose = '';
      const open = m.kind === 'open', t = open ? soft((m.t - 0.42) / 0.58) : 1 - soft(m.t / (m.frame.flat ? 0.5 : 0.8)), late = open ? 1 : Math.min(1, t / 0.3); if (t > 0) page.overlay(renderer, m.to.picture.texture, calm ? t : late, calm ? 99 : t * (m.wide + 0.7), H / 2 / m.frame.half(journey.view.fov, m.frame.deep), m.frame); return;
    }
    const { journey, sitter, walker, held, life, paint, nudge, frames } = P, before = journey.stage; journey.update(dt);
    if (before === 'wash' && journey.stage !== 'wash') { P.colored = true; keep(P); }
    if (journey.stage === 'done') { paint.idle = 1e9; putBack(); return; }
    if (journey.stage === 'inside') { if (before !== 'inside') arrive(); if (sitter.on) sitter.update(dt, journey.view); else walker.update(dt, journey.view); const own = !sitter.on || sitter.lowers < 1; if (sitter.was && !sitter.on) held.reset(); sitter.was = sitter.on; held.away = sitter.on ? sitter.lowers : 0; if (own) held.update(dt, journey.view, walker); held.show(own); through(); if (P.journey !== journey) { P.held.update(0, P.journey.view, P.walker); P.held.show(true); P.life.show(true); P.life.update(dt); label(false); offer(false); drawWorld(dt); lastPose = ''; return; } }
    life.eye.copy(journey.view.position); const inWorld = journey.stage === 'travel' || journey.stage === 'inside'; if (inWorld) for (const f of frames) f.update(dt, journey.view, journey.stage === 'inside' && !sitter.on); offer(journey.stage === 'inside'); label(journey.stage === 'inside');
    const tell = journey.stage === 'inside' && !walker.walked && !P.arch?.focus && journey.time > 1 && P === places.square; if (hint.classList.contains('on') !== tell) hint.classList.toggle('on', tell);
    if (journey.stage === 'wash') paint.flood(journey.origin[0], journey.origin[1], journey.tide);
    const wet = paint.update(renderer, dt), glowing = nudge.update(renderer, dt, journey.stage === 'page');
    if (inWorld) {
      const pose = v3(journey.view); if (!wet && !dirty && showing === 'world' && !journey.veil && life.still && !walker.moving && !sitter.moving && !held.moving && !frames.some((f) => f.moving) && pose === lastPose) return; lastPose = pose; // nothing moved: rest
      if (journey.at > 0 || journey.stage === 'inside') { life.show(true); life.update(dt); }
      drawWorld(dt);
    } else if (glowing || wet || dirty) { if (showing !== 'page') drawPage(); page.render(renderer, paint.a.texture, false, 0, 0, nudge); }
    dirty = false;
  };
  let then = performance.now(), frames = 0, since = then, checked = 0;
  const frame = (now) => {
    const dt = Math.max(0, Math.min(0.1, (now - then) / 1000)); if (showing === 'world' && !document.hidden) quality.judge(now - then); then = now; frames++;
    if (window.__town.paused) return requestAnimationFrame(frame); // tests step time themselves
    tick(dt); const { journey, paint } = P, here = P;
    if (journey.stage === 'page' && !passage && paint.active && now - checked > 400) { checked = now; paint.measure(renderer).then((c) => { if (here !== P) return; panel.report(c); if (paint.finished && paint.active) finish(); }); }
    if (now - since > 1000) { panel.report(paint.covered, Math.round((frames * 1000) / (now - since)), NOTE[journey.stage]); panel.todo(journey.stage === 'page' && paint.covered > 0 ? paint.missing : []); frames = 0; since = now; }
    requestAnimationFrame(frame);
  };
  warm(); onward(); lay(P); dirty = true;
  msg.remove(); const town = (window.__town = { paused: false, ready: true, renderer, page, places, quality, settings, tick, finish, choose, cross, join, onward, get place() { return P; }, get passage() { return passage; }, get stats() { return P.world.stats; }, get covered() { return P.paint.covered; } });
  for (const k of ['paint', 'ink', 'color', 'journey', 'life', 'walker', 'held', 'sitter', 'nudge', 'arch']) Object.defineProperty(town, k, { get: () => P[k] }); // whatever belongs to the place you are in
  requestAnimationFrame(frame);
} catch (e) {
  console.error(e); msg.textContent = 'This page could not be drawn. Try a browser with WebGL 2.'; window.__town = { error: String(e) };
}
