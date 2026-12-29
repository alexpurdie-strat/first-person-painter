import * as THREE from 'three';

// What you paint next door is really there: its houses, walls and trees are built into the place you are standing in,
// exactly where the opening says they are. So roofs rise over the wall, and the view around a gate agrees with the view through it.
// keep(q, name, object): which triangles come along. q is in the opening's own axes: x right, y up, z towards you.
export function graft(host, frame, guest, T, keep, page = false) {
  const meshes = [], turn = new THREE.Matrix3().setFromMatrix4(T), ground = page ? 1200 : 0;
  // An object is borrowed whole or not at all, whatever it is made of, and never if it reaches through to this side of the opening. Only walls and land are cut.
  const whole = new Map(), name = (piece, v, part) => { const k = piece.getX(v), from = guest.world.sourceOf[k]; return /^(House|Tree|Oak|Far_|Barn|Farm|Cottage|Poplar|Windmill)/.test(from) ? from : from + k + part; };
  const parts = guest.world.parts.map((p) => {
    const g = p.geometry, ix = g.index.array, at = g.attributes.position.clone().applyMatrix4(T), piece = g.attributes.piece, c = new THREE.Vector3(), vote = new Uint8Array(ix.length / 3), of = [];
    for (let i = 0; i < ix.length; i += 3) { c.set(0, 0, 0); for (let k = 0; k < 3; k++) { const v = ix[i + k]; c.x += at.getX(v) / 3; c.y += at.getY(v) / 3; c.z += at.getZ(v) / 3; } const q = frame.local(c), deep = q.z, yes = keep(q, p.name, guest.world.sourceOf[piece.getX(ix[i])]), n = name(piece, ix[i], p.name), w = whole.get(n) ?? [0, 0, -99]; vote[i / 3] = +yes; of.push(n); w[0] += +yes; w[1]++; w[2] = Math.max(w[2], deep); whole.set(n, w); }
    return { p, g, ix, at, vote, of };
  });
  for (const { p, g, ix, at, vote, of } of parts) {
    const pick = [], long = /stone|hill|mountain|grass/.test(p.name);
    for (let i = 0; i < ix.length; i += 3) { const [yes, all, near] = whole.get(of[i / 3]), alone = !/^(House|Barn|Farm|Cottage|Windmill)/.test(of[i / 3]); if (long && alone ? vote[i / 3] : yes > all * 0.6 && (page || near < 0)) pick.push(ix[i], ix[i + 1], ix[i + 2]); }
    if (!pick.length) continue;
    const seat = new Map(), order = [], index = pick.map((v) => { if (!seat.has(v)) { seat.set(v, order.length); order.push(v); } return seat.get(v); }), out = new THREE.BufferGeometry(); out.setIndex(index);
    for (const [name, a] of Object.entries(g.attributes)) { const src = name === 'position' ? at : a, n = a.itemSize, arr = new Float32Array(order.length * n); order.forEach((v, i) => { for (let k = 0; k < n; k++) arr[i * n + k] = src.getComponent(v, k); }); out.setAttribute(name, new THREE.BufferAttribute(arr, n)); }
    out.attributes.normal.applyNormalMatrix(turn); if (ground) { const q = out.attributes.piece.array; for (let i = 0; i < q.length; i++) q[i] = ground + (q[i] % 780); } // numbers that belong to nothing you have to color
    for (const [scene, m] of [[host.ink.scene, host.ink.material(p.map, p.id)], [host.color.scene, host.color.material(p.map, -1, p.name === 'water' ? { defines: { WATER: 1 } } : {})]]) { const o = new THREE.Mesh(out, m); o.frustumCulled = false; o.visible = page; scene.add(o); meshes.push(o); }
  }
  return { id: guest.id, page, meshes, show(on) { for (const m of meshes) m.visible = page || on; }, drop() { for (const m of meshes) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } } };
}
