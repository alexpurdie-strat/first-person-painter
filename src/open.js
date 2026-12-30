// Opens a model and turns its packed numbers (see tools/pack.mjs) back into plain ones, so nothing else has to know.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
export const open = async (url) => {
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url), done = new Set();
  g.scene.traverse((o) => { const G = o.geometry, Q = G?.userData.q; if (!Q || done.has(G)) return; done.add(G); for (const [k, { scale, from }] of Object.entries(Q)) { const name = NAME[k] ?? k.toLowerCase(), a = G.attributes[name], n = a.itemSize, out = new Float32Array(a.count * n), src = a.isInterleavedBufferAttribute ? a.data.array : a.array, step = a.isInterleavedBufferAttribute ? a.data.stride : n, at = a.isInterleavedBufferAttribute ? a.offset : 0; for (let c = 0; c < n; c++) { const s = scale[c], f = from[c]; for (let i = 0; i < a.count; i++) out[i * n + c] = f + src[i * step + at + c] * s; } G.setAttribute(name, new THREE.BufferAttribute(out, n)); } G.boundingBox = G.boundingSphere = null; G.computeBoundingSphere(); });
  return g;
};
const NAME = { POSITION: 'position', NORMAL: 'normal', TEXCOORD_0: 'uv', TEXCOORD_1: 'uv1', COLOR_0: 'color' };
