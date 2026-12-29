// Grows one world with the real planner and keeps a record of every decision on the way: which land a doorway lay in,
// which pages belonged there, what was tried and refused, what was offered, what was picked, and how the loose ends were tied.
import { Plan, MOST } from '../town/plan.js'; import { PIECES } from '../town/pieces.js'; import { raise, country } from '../town/scene.js'; import { STARTS, TWIN, ALIAS } from '../town/lands.js';
export { Plan };
const all = Object.keys(PIECES), book = (plan) => { const used = new Set(plan.list.map((q) => q.p.id)); return all.filter((id) => PIECES[id].tier !== 0 && !used.has(id) && !used.has(TWIN[id])); };
export const belongs = (id, land) => PIECES[id].realm === land || !!ALIAS[land]?.[id];
function* finish(g) { let r; do { r = g.next(); yield; } while (!r.done); return r.value; }
// What one doorway is offered, and everything that was turned down on the way there.
function ask(plan, s) {
  const tried = [], was = plan.clear; plan.clear = function (q, ends) { const ok = was.call(this, q, ends); tried.push({ q, ok }); return ok; }; const left = book(plan), land = plan.realm(s); let offered; try { offered = plan.options(s); } finally { delete plan.clear; }
  return { s, land, left: left.length, kin: land ? left.filter((id) => belongs(id, land)).length : left.filter((id) => !PIECES[id].realm).length, tried: tried.filter((t) => !t.ok).map((t) => t.q), offered };
}
// route: the lands to visit, in order. Each stays until its places run out or its turn is over.
export function* story(seed, start, route = [['coast', 5], ['wood', 4], ['gorge', 3], ['river', 3]]) {
  const plan = new Plan(seed, start), log = [], first = plan.list[0]; log.push({ type: 'start', q: first, out: yield* finish(raise(plan, first)), doors: [...first.open] }); let leg = 0, spent = 0, last = first;
  while (!plan.full && plan.open.length) {
    const land = route[leg]?.[0], near = (s) => Math.hypot(s.x - last.x, s.z - last.z), open = plan.open.map((s) => ({ s, land: plan.realm(s) })); if (land && spent >= route[leg][1]) { leg++; spent = 0; continue; }
    const begun = plan.list.some((q) => q.p.realm === land), rank = (o) => (land ? (o.land === land ? 0 : begun ? 300 : o.land ? 500 : 100) : 0) + near(o.s); open.sort((a, b) => rank(a) - rank(b)); let got = null, spare = null;
    for (const o of open.slice(0, 7)) { const a = ask(plan, o.s); yield; if (!a.offered.length) { o.s.state = 'closed'; log.push({ type: 'closed', s: o.s, land: a.land }); continue; } const k = land ? a.offered.findIndex((c) => (begun ? c.p.realm === land && (PIECES[c.id].realm === land || belongs(c.id, land)) : STARTS[c.id] === land)) : a.offered.findIndex((c) => PIECES[c.id].mood !== PIECES[last.p.id]?.mood); if (k >= 0) { got = [a, k]; break; } spare ??= [a, 0]; if (begun && o.land !== land) break; }
    if (!got && land) { if (begun) { leg++; spent = 0; continue; } if (route[leg].tries = (route[leg].tries ?? 0) + 1, route[leg].tries > 2) { leg++; continue; } } got ??= spare; if (!got) continue;
    const [a, k] = got, c = a.offered[k], made = plan.place(a.s, c); if (plan.list.some((q) => q.p.realm === land)) spent++; const outs = []; for (const q of made) outs.push(yield* finish(raise(plan, q))); last = made[0]; log.push({ type: 'choose', ...a, picked: k, made, outs, doors: made.flatMap((q) => q.open.filter((s) => s.state === 'open')), n: plan.count });
  }
  const loose = plan.list.flatMap((q) => q.open.filter((s) => s.state === 'closed' || s.state === 'open')), made = yield* finish(plan.weave()), outs = []; for (const q of made) outs.push(yield* finish(raise(plan, q))); const recut = []; for (const q of plan.list) if (q.recut && !made.includes(q)) recut.push({ q, out: yield* finish(raise(plan, q)) });
  log.push({ type: 'weave', loose, made, outs, recut }); const land = yield* finish(country(plan)); return { plan, log, land, most: MOST };
}
