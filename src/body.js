import * as THREE from 'three';

// A body made of joints. You say where the hips, back, head, hands and feet should be; the elbows and knees find their
// own way there, the wrists turn to suit, and whatever hangs loose (scarf, hair, bag, hem) follows a moment late.
// Everything is in the body's own space: x to their left, y up, z ahead, from the point where they meet the seat. 0 is their right side, 1 their left.
const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), turn = (x, y, z, a) => Q().setFromAxisAngle(V(x, y, z), a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const PAINTER = {
  hip: [0.10, 0.088, -0.02], knee: [0.12, 0.088, 0.412], ankle: [0.122, -0.35, 0.454], sole: 0.096, waist: [0, 0.08, -0.02], neck: [0, 0.62, 0],
  shoulder: [0.142, 0.464, -0.022], elbow: [0.243, 0.284, -0.036], wrist: [[-0.151, 0.231, 0.209], [0.127, 0.216, 0.228]],
  loose: [[0.04, 0.60, -0.15], [0.17, 0.31, -0.09], [0, 0.088, -0.02], [0, 0.088, -0.02], [0, 0.80, 0.03], [0, 0.779, 0.142]], // where the scarf's tail, the bag, each half of the hem and the hair hang from; and the eyes
  rise: [0.06, 0.52], // the back bends between these heights
  stands: 1, // the model has a second shape for standing: straight legs, a coat that hangs
};
export const skeleton = (r) => { const thigh = Math.hypot(r.knee[1] - r.hip[1], r.knee[2] - r.hip[2]), shin = Math.hypot(r.ankle[1] - r.knee[1], r.ankle[2] - r.knee[2]); return { ...r, thigh, shin, thigh0: Math.atan2(r.knee[1] - r.hip[1], r.knee[2] - r.hip[2]), shin0: Math.atan2(r.ankle[1] - r.knee[1], r.ankle[2] - r.knee[2]), tall: r.sole + thigh + shin + 0.002 }; };
const frame = (d, n) => { const z = d.clone().normalize(), x = n.clone().cross(z).normalize(), y = z.clone().cross(x); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); }; // which way the fingers point, and which way the palm faces
const aim = (a, b) => Q().setFromUnitVectors(a.clone().normalize(), b.clone().normalize());

// How the face curves under the left eye: where the eye is, how the skin falls away to the outside and upward, and how it bends. The right one is its mirror image.
const curves = new WeakMap();
export function brow(shape, size = 0.94) { // size: how large the eyes are, against the model
  const flat = [new THREE.Vector4(), new THREE.Vector4(0, 0, 1, 0)]; if (!shape?.attributes.loose) return flat; const A = shape.attributes, key = A.position; if (curves.has(key)) return curves.get(key); curves.set(key, flat);
  const at = (i) => [key.getX(i), key.getY(i), key.getZ(i)], isEye = (i) => A.loose.getX(i) > 0.5 && Math.abs(A.loose.getY(i) - 5) < 0.5, eyes = new Map(); for (let i = 0; i < key.count; i++) if (isEye(i) && key.getX(i) > 0) { const g = A.piece.getX(i), e = eyes.get(g) ?? eyes.set(g, [9, -9, 9, -9]).get(g), [x, y] = at(i); e[0] = Math.min(e[0], x); e[1] = Math.max(e[1], x); e[2] = Math.min(e[2], y); e[3] = Math.max(e[3], y); }
  const E = [...eyes.values()].sort((a, b) => b[1] - b[0] - a[1] + a[0])[0]; if (!E) return flat; const X = (E[0] + E[1]) / 2, Y = (E[2] + E[3]) / 2, R = (E[1] - E[0]) * 0.75, N = 9, hits = new Map(), n = shape.index?.count ?? key.count, id = (i) => (shape.index ? shape.index.getX(i) : i);
  for (let i = 0; i < n; i += 3) { const k = id(i); if (isEye(k) || A.limb.getX(k) < 0.9) continue; const a = at(k), b = at(id(i + 1)), c = at(id(i + 2)); if (Math.max(a[0], b[0], c[0]) < X - R || Math.min(a[0], b[0], c[0]) > X + R || Math.max(a[1], b[1], c[1]) < Y - R || Math.min(a[1], b[1], c[1]) > Y + R) continue; const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-12) continue;
    for (let j = 0; j < N * N; j++) { const x = X + R * ((2 * (j % N)) / (N - 1) - 1), y = Y + R * ((2 * Math.floor(j / N)) / (N - 1) - 1), s = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, t = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d; if (s < 0 || t < 0 || s + t > 1) continue; const z = s * a[2] + t * b[2] + (1 - s - t) * c[2], g = A.piece.getX(k), h = hits.get(g) ?? hits.set(g, []).get(g); if (!(h[j] >= z)) h[j] = z; } }
  const skin = [...hits.values()].map((h) => [h, Object.keys(h).length]).filter((h) => h[1] > N * N * 0.9).map(([h, l]) => [h, h.reduce((s, z) => s + z, 0) / l]).sort((a, b) => b[1] - a[1])[0]?.[0]; if (!skin) return flat; // the frontmost thing that covers the whole eye: not a lash, not a brow, and not the hair, which runs on under the skin
  const M = [...Array(5)].map(() => Array(6).fill(0)); skin.forEach((z, j) => { const x = R * ((2 * (j % N)) / (N - 1) - 1), y = R * ((2 * Math.floor(j / N)) / (N - 1) - 1), v = [1, x, y, x * x, y * y, z]; for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) M[r][c] += v[r] * v[c]; });
  for (let c = 0; c < 5; c++) { let p = c; for (let r = c + 1; r < 5; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c], M[p]] = [M[p], M[c]]; for (let r = 0; r < 5; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k < 6; k++) M[r][k] -= f * M[c][k]; } } const k = M.map((r, i) => r[5] / r[i]); flat[0].set(X, Y, k[1], k[2]); flat[1].set(k[3], k[4], size, k[0]); return flat;
}

export class Body {
  constructor(rig = PAINTER, shape = null) { // shape: the geometry it moves, to find the curve of the face under the eyes
    const r = this.rig = skeleton(rig), arr = (n, f) => ({ value: [...Array(n)].map(f) }); this.uniforms = { breath: { value: 0 }, stands: { value: r.stands ?? 0 }, brow: { value: brow(shape) }, lean: { value: 0 }, root: { value: V(0, 0, 0) }, spine: { value: V(0, 0, 0) }, head: { value: V(0, 0, 0) }, hips: { value: new THREE.Vector2() }, knees: { value: new THREE.Vector2() }, feet: { value: new THREE.Vector2() }, splay: { value: new THREE.Vector4() },
      upper: arr(2, () => new THREE.Vector4(1, 0, 0, 0)), fore: arr(2, () => new THREE.Vector4(1, 0, 0, 0)), hand: arr(2, () => new THREE.Vector4(1, 0, 0, 0)), dangle: arr(6, () => V(0, 0, 0)), joint: { value: [r.hip, r.knee, r.ankle, r.waist, r.neck, r.shoulder, r.elbow, ...r.wrist, ...r.loose, [...r.rise, 0]].map((v) => V(...v)) } };
    this.arms = [0, 1].map((i) => { const g = i ? 1 : -1, U = V(g * r.shoulder[0], r.shoulder[1], r.shoulder[2]), E = V(g * r.elbow[0], r.elbow[1], r.elbow[2]), W = V(...r.wrist[i]), u = E.clone().sub(U), f = W.clone().sub(E), d = f.clone().normalize(), n = V(0, -1, 0); n.addScaledVector(d, -n.dot(d)).normalize(); return { g, U, E, W, u, f, a: u.length(), b: f.length(), d, n, still: frame(d, n), bend: V(g * 0.55, -0.62, -0.5) }; });
    this.knee = [V(0, 0, 0), V(0, 0, 0)]; this.along = [V(0, 0, 1), V(0, 0, 1)]; this.S = { root: [0, 0], side: 0, lean: 0, spine: [0, 0, 0], head: [0, 0, 0], breath: 0 };
  }
  // The chest moves as one piece above the waist: from its resting place to where it is now, and back.
  chest() { const S = this.S, r = this.rig, w = 0.95, [x, y, z] = S.spine; this.Qs = turn(1, 0, 0, -x * w).multiply(turn(0, 0, 1, -z * w)).multiply(turn(0, 1, 0, y * w)); this.Ql = turn(1, 0, 0, -S.lean); this.Qc = this.Ql.clone().multiply(this.Qs); this.B = V(...r.waist); this.H = V(0, r.hip[1], r.hip[2]); }
  out(p) { return p.clone().sub(this.B).applyQuaternion(this.Qs).add(this.B).sub(this.H).applyQuaternion(this.Ql).add(this.H).add(V(this.S.side, ...this.S.root)); }
  into(p) { return p.clone().sub(V(this.S.side, ...this.S.root)).sub(this.H).applyQuaternion(this.Ql.clone().invert()).add(this.H).sub(this.B).applyQuaternion(this.Qs.clone().invert()).add(this.B); }
  shoulder(i) { return this.out(this.arms[i].U); }
  // hands: [{p, d, n, loose}] the wrist, where the fingers point and the palm faces, and how far the wrist is left to hang by itself. feet: [{x, y, z, yaw, tip}] the ankle, which way the toes point, and how far they tip up.
  solve(hands, feet) {
    const S = this.S, u = this.uniforms, r = this.rig; this.chest(); u.breath.value = S.breath; u.lean.value = S.lean; u.root.value.set(S.side, ...S.root); u.spine.value.set(...S.spine); u.head.value.set(...S.head);
    hands.forEach((h, i) => {
      const A = this.arms[i], to = this.into(h.p).sub(A.U), far = to.length(), l = clamp(far, Math.abs(A.a - A.b) + 0.02, A.a + A.b - 0.004), dir = to.normalize(), bend = (h.bend ?? A.bend).clone(); bend.addScaledVector(dir, -bend.dot(dir)).normalize();
      const c = clamp((A.a ** 2 + l * l - A.b ** 2) / (2 * A.a * l), -1, 1), E = dir.clone().multiplyScalar(A.a * c).addScaledVector(bend, A.a * Math.sqrt(1 - c * c)), qu = aim(A.u, E), qf = aim(A.f, dir.clone().multiplyScalar(l).sub(E).applyQuaternion(qu.clone().invert()));
      const held = this.Qc.clone().multiply(qu).multiply(qf), want = frame(h.d, h.n).multiply(A.still.clone().invert()), qh = held.invert().multiply(want); if (h.loose) qh.slerp(Q(), h.loose);
      const s = V(qh.x, qh.y, qh.z).dot(A.d), roll = Q().set(A.d.x * s, A.d.y * s, A.d.z * s, qh.w); if (roll.length() < 1e-4) roll.identity(); else roll.normalize(); if (roll.w < 0) roll.set(-roll.x, -roll.y, -roll.z, -roll.w); const some = Q().slerp(roll, 0.62); qf.multiply(some); qh.premultiply(some.invert()); // most of a turned palm comes from the forearm
      for (const [q, id, most] of [[qu, 'upper', 3], [qf, 'fore', 3], [qh, 'hand', 1.35]]) { if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const a = 2 * Math.acos(Math.min(1, q.w)), n = Math.hypot(q.x, q.y, q.z); if (n < 1e-5) u[id].value[i].set(1, 0, 0, 0); else u[id].value[i].set(q.x / n, q.y / n, q.z / n, Math.min(a, most)); }
    });
    feet.forEach((f, i) => {
      const g = i ? 1 : -1, x = f.x - g * r.hip[0] - S.side, y = f.y - r.hip[1] - S.root[0], z = f.z - r.hip[2] - S.root[1], yaw = f.yaw ?? 0, c = Math.cos(yaw), s = Math.sin(yaw), X = x * c - z * s - g * (r.ankle[0] - r.hip[0]), Z = x * s + z * c, tilt = Math.atan2(-X, -y), Y = -Math.hypot(X, y);
      let d = Math.hypot(Y, Z); const most = r.thigh + r.shin - 0.002; d = Math.min(d, most); const line = Math.atan2(Y, Z), thigh = line + Math.acos(clamp((r.thigh ** 2 + d * d - r.shin ** 2) / (2 * r.thigh * d), -1, 1)), ky = Math.sin(thigh) * r.thigh, kz = Math.cos(thigh) * r.thigh, shin = Math.atan2(Math.sin(line) * d - ky, Math.cos(line) * d - kz), set = (n, v) => u[n].value.setComponent(i, v), a = thigh - r.thigh0, b = shin - r.shin0;
      set('hips', a); set('knees', b - a); set('feet', -b + (f.tip ?? 0)); u.splay.value.setComponent(i, tilt); u.splay.value.setComponent(2 + i, yaw);
      const at = (y, z) => V(Math.sin(-tilt) * -y, Math.cos(tilt) * y, z).applyAxisAngle(V(0, 1, 0), yaw); this.along[i].copy(at(Math.sin(thigh), Math.cos(thigh))); this.knee[i].copy(this.along[i]).multiplyScalar(r.thigh).add(V(g * r.hip[0] + S.side, r.hip[1] + S.root[0], r.hip[2] + S.root[1]));
    });
  }
}

// Bends the skin. p and n are the spot and the way it faces.
export const FLESH = `
uniform float breath,lean,stands; uniform vec3 spine,head,root,joint[16],dangle[6]; uniform vec4 brow[2]; uniform vec2 hips,knees,feet; uniform vec4 splay,upper[2],fore[2],hand[2]; in vec3 limb,pose; in vec2 arm,loose; in vec4 stand; in vec3 standn; float risen; /* stand, standn: how far each spot moves, turns and brightens in the standing shape; risen: how much of it shows */ // limb: how much each spot follows the head and each shin; pose: thigh, forearm, foot; arm: upper arm, hand; loose: how far it swings, and with what
vec2 spin(vec2 v,float a){ float c=cos(a),s=sin(a); return vec2(c*v.x+s*v.y,c*v.y-s*v.x); }
vec3 about(vec3 v,vec4 q,float w){ float a=q.w*w,c=cos(a),s=sin(a); return v*c+cross(q.xyz,v)*s+q.xyz*dot(q.xyz,v)*(1.-c); }
void flesh(inout vec3 p,inout vec3 n){
  float X=p.x,y0=p.y,g=X<0.?-1.:1.; int i=X<0.?0:1; if(loose.y>7.5){ i=0; g=-1.; } vec3 J; // what the right hand holds stays with it, even across the middle
  if(loose.y>.5&&loose.y<1.5) y0=mix(y0,.17,loose.x); // the bag keeps its shape while the back bends
  float k=joint[5].y/.464,up=smoothstep(.15*k,.42*k,y0),trunk=1.-smoothstep(k*.46,k*.58,y0); p.z+=breath*.0065*k*up*trunk; p.y+=breath*.0046*k*up; p.x*=1.+breath*.011*up*trunk*(1.-arm.x);
  // Sitting and standing are two shapes of the same clothes. The hips decide which one the coat shows (it falls as soon as they leave the seat), the knees which one the legs show.
  bool leg=pose.x>0.&&loose.y<.5; float both=.5*(hips.x+hips.y); risen=stands*mix(max(smoothstep(.12,.88,(lean-both)/1.571),smoothstep(.0,leg?.07:.17,root.y)),smoothstep(.06,.88,(i==0?knees.x:knees.y)/1.488),leg?smoothstep(.23,.39,p.z):0.);
  float near=loose.y>1.5&&loose.y<3.5?smoothstep(.01,.125,abs(X+stand.x*risen)):1., hip=mix(both,i==0?hips.x:hips.y,near); // where its two halves meet, the skirt follows both legs
  p+=stand.xyz*risen; n+=standn*risen; if(loose.y<.5&&pose.x<.5){ float in_=.6*risen*(1.-risen)*(1.-smoothstep(.05,.13,y0))*(1.-arm.x)*step(limb.y+limb.z,.001); p.x*=1.-in_; p.z=mix(p.z,-.03,in_); } if(leg){ float in_=.75*risen*(1.-smoothstep(1.,1.45,lean-hip))*(1.-smoothstep(.14,.23,p.z)); p.y=mix(p.y,.035,in_); p.x=mix(p.x,g*.08,in_*.8); } // half way, what is under the skirt stays under it
  if(loose.x>0.){ int c=int(loose.y+.5); vec3 a=(near<1.?mix(.5*(dangle[2]+dangle[3]),dangle[c],near):dangle[c])*loose.x; if(loose.y>1.5&&loose.y<3.5) a.x*=mix(1.,smoothstep(.3,.6,loose.x),risen); /* standing, a leg pushes the front of the skirt ahead of it; only the back swings free */ J=joint[9+c]; if(c==5){ vec2 o=brow[1].z*(vec2(p.x*g,p.y)-brow[0].xy); p.y=brow[0].y+mix(o.y+a.z,-.0045+o.y*.11+o.x*o.x*16.,a.x); p.x=g*(brow[0].x+o.x)+a.y; vec2 e=vec2(p.x*g,p.y)-brow[0].xy; p.z=brow[1].w+mix(.0022,.0046,a.x)+(p.z-brow[1].w+.0032)*mix(.42,-.18,a.x)+dot(e,brow[0].zw)+dot(brow[1].xy,e*e); a=vec3(0.); } /* the eyes: closed (a thin dark lid, the glint behind it), and looking aside. They lie flat on the face, rim and all, and follow its curve, or one of them sinks into it at every glance */ p-=J; p.xz=spin(p.xz,a.y); p.xy=spin(p.xy,a.z); p.yz=spin(p.yz,a.x); p+=J; n.xz=spin(n.xz,a.y); n.xy=spin(n.xy,a.z); n.yz=spin(n.yz,a.x); }
  if(limb.x>0.){ J=joint[4]; vec3 a=head*limb.x; p-=J; p.xz=spin(p.xz,a.x); p.xy=spin(p.xy,a.z); p.yz=spin(p.yz,a.y); p+=J; n.xz=spin(n.xz,a.x); n.xy=spin(n.xy,a.z); n.yz=spin(n.yz,a.y); }
  if(arm.x+pose.y>0.){ J=joint[7+i]; p=about(p-J,hand[i],arm.y)+J; n=about(n,hand[i],arm.y); J=joint[6]*vec3(g,1.,1.); p=about(p-J,fore[i],pose.y)+J; n=about(n,fore[i],pose.y); J=joint[5]*vec3(g,1.,1.); p=about(p-J,upper[i],arm.x)+J; n=about(n,upper[i],arm.x); }
  float w=mix(smoothstep(joint[15].x,joint[15].y,y0),.95,arm.x)*(1.-pose.x); J=joint[3]; p-=J; p.xz=spin(p.xz,spine.y*w); p.xy=spin(p.xy,spine.z*w); p.yz=spin(p.yz,spine.x*w); p+=J; n.xz=spin(n.xz,spine.y*w); n.xy=spin(n.xy,spine.z*w); n.yz=spin(n.yz,spine.x*w);
  float a=(i==0?feet.x:feet.y)*pose.z,b=limb.y*knees.x+limb.z*knees.y,t=mix(lean,hip,pose.x); J=joint[2]; p.yz=spin(p.yz-J.yz,a)+J.yz; J=joint[1]; p.yz=spin(p.yz-J.yz,b)+J.yz; J=joint[0]*vec3(g,1.,1.); p-=J; p.yz=spin(p.yz,t); n.yz=spin(n.yz,a+b+t);
  vec2 s=mix(.5*(splay.xz+splay.yw),i==0?splay.xz:splay.yw,near)*pose.x; p.xy=spin(p.xy,s.x); p.xz=spin(p.xz,s.y); n.xy=spin(n.xy,s.x); n.xz=spin(n.xz,s.y); p+=J+root;
}`;
