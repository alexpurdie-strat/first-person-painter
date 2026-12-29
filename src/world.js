import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Give every separate piece (shutter, chimney, crate...) its own number, so the pen can outline it.
// Numbers are reused within one object after a while: they only have to differ between neighbors, and there is room for about 2,000.
function labelPieces(geo, next, MOST = 29) {
  const pos = geo.attributes.position, idx = geo.index.array, parent = [], seen = new Map(), key = new Int32Array(pos.count);
  const find = (a) => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a; };
  for (let i = 0; i < pos.count; i++) {
    const k = `${Math.round(pos.getX(i) * 500)},${Math.round(pos.getY(i) * 500)},${Math.round(pos.getZ(i) * 500)}`;
    if (!seen.has(k)) { seen.set(k, parent.length); parent.push(parent.length); }
    key[i] = seen.get(k);
  }
  for (let i = 0; i < idx.length; i += 3) { const a = find(key[idx[i]]); parent[find(key[idx[i + 1]])] = a; parent[find(key[idx[i + 2]])] = a; }
  let first; const ids = new Map(), out = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) { const r = find(key[i]); if (!ids.has(r)) ids.set(r, ids.size < MOST ? next() : first + ((ids.size * 29) % MOST)); first ??= ids.get(r); out[i] = ids.get(r); }
  geo.setAttribute('piece', new THREE.BufferAttribute(out, 1));
}

const PAINTS = {}; // painted textures by name, shared by every place

// Copies the northern hills to the other three sides. None of the copies can be seen from the page.
function ring(g, wide) { // wide: the side ranges run on until they meet the northern one, leaving no gap
  g.computeBoundingBox(); let edge = 26; if (wide) { const q = g.attributes.position; let z = -999; for (let i = 0; i < q.count; i++) if (Math.abs(q.getX(i)) < 12) z = Math.max(z, q.getZ(i)); edge = Math.max(26, -z + 14); }
  const all = [g];
  for (const [turn, x, z, side] of [[Math.PI, 0, -14, false], [Math.PI / 2, 6, 0, true], [-Math.PI / 2, -6, 0, true]]) {
    const c = g.clone().rotateY(turn).translate(x, 0, z), p = c.attributes.position;
    if (side) { // slopes down into the ground before it reaches the painted view, rather than ending in a cut
      for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, (p.getZ(i) + edge) / 22)), e = k * k * (3 - 2 * k); p.setY(i, p.getY(i) * e - 2.5 * (1 - e)); }
      const ix = [...c.index.array], kept = []; for (let i = 0; i < ix.length; i += 3) if (Math.max(p.getZ(ix[i]), p.getZ(ix[i + 1]), p.getZ(ix[i + 2])) > -edge) kept.push(ix[i], ix[i + 1], ix[i + 2]); c.setIndex(kept);
    }
    all.push(c);
  }
  return mergeGeometries(all);
}

// Loads a scene and merges it to one mesh per material, which keeps draw calls low.
// "objects" says what counts as one thing when judging whether the page is finished. Anything without a piece is sky.
// The first place brings most of the paint, so places are prepared in order once all of them have arrived.
export async function loadWorlds(specs) { const files = await Promise.all(specs.map((s) => new GLTFLoader().loadAsync(s.url))); return files.map((g, i) => prepare(g, specs[i].objects, specs[i].heart, specs[i].id !== 'square')); }
function prepare(gltf, objects, [hx, hz] = [0, 0], wide = false) { // heart: the point the far hills stand around
  gltf.scene.updateMatrixWorld(true);
  const groups = new Map(), objectOf = ['sky'], sourceOf = []; let id = 1, camera = null, source = 0;
  gltf.scene.traverse((o) => {
    if (o.isCamera) camera = o;
    if (!o.isMesh) return;
    if (o.material.name === 'WT_paper') return; // openings bring their own paper
    source++;
    let g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    if (/^(Hills|Mountains)/.test(o.name)) g = ring(g.translate(-hx, 0, -hz), wide).translate(hx, 0, hz); // hills on every side, for when you turn around
    const object = objects[o.name] ?? objects[o.parent?.name], first = id; labelPieces(g, () => id++, object === null ? 7 : 29);
    if (o.material.name === 'WT_cobble' || o.name === 'Railings') { const one = id++; g.attributes.piece.array.fill(one); } // paving reads as one surface
    for (let k = first; k < id; k++) { objectOf[k] = object; sourceOf[k] = o.name in objects ? o.name : o.parent?.name in objects ? o.parent.name : o.name; }
    if (!groups.has(o.material.name)) groups.set(o.material.name, { map: (PAINTS[o.material.name] ??= o.material.map), geos: [] });
    groups.get(o.material.name).geos.push(g);
  });
  const parts = [...groups].map(([name, { map, geos }]) => {
    if (map) map.anisotropy = 8;
    return { leafy: /leaves|flower/.test(name), name: name.replace('WT_', ''), map, geometry: mergeGeometries(geos) };
  });
  const cam = new THREE.PerspectiveCamera(camera.fov, 16 / 9, 0.1, 400);
  camera.matrixWorld.decompose(cam.position, cam.quaternion, new THREE.Vector3());
  cam.userData.fov = camera.fov;
  return { parts, objectOf, sourceOf, camera: cam, stats: { source, draws: parts.length, pieces: id - 1 } };
}

// Keep the whole 16:9 composition visible whatever the window shape.
export function fitCamera(cam, aspect) {
  const t = Math.tan(THREE.MathUtils.degToRad(cam.userData.fov / 2)), a = 16 / 9;
  cam.aspect = aspect;
  cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(aspect < a ? (t * a) / aspect : t));
  cam.updateProjectionMatrix();
}
