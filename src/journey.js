import * as THREE from 'three';

const ease = (t) => (1 - Math.cos(Math.PI * t)) / 2; // soft at both ends, unhurried in the middle
// The passage from page to place: page -> wash -> travel -> inside. Knows only about time and the camera.
export class Journey {
  constructor(settings, pageCam, calm) { this.s = settings.enter; this.pageCam = pageCam; this.calm = calm; this.view = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 400); this.look = new THREE.Vector2(); this.aim = new THREE.Vector2(); this.reset(); }
  reset() { this.base = null; this.stage = 'page'; this.time = 0; this.enter = 0; this.tide = -1; this.veil = 0; this.look.set(0, 0); this.place(0); }
  arrive(base) { this.reset(); this.stage = 'inside'; this.time = 9; this.base = base; this.place(1); } // on foot, through an opening
  static fov(aspect, base = 50) { const wide = Math.min(1, Math.max(0.6, aspect / (16 / 9))); return THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(base / 2)) / wide ** 0.6)); }
  begin(x, y, w, h) { this.stage = 'wash'; this.time = 0; this.origin = [x, y]; this.reach = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 160; }
  glance(x, y) { this.aim.set(x, y); }
  resize(aspect) { this.view.aspect = aspect; this.place(this.at ?? 0); }
  update(dt) {
    this.time += dt; const s = this.s;
    if (this.stage === 'wash') { const t = Math.min(1, this.time / s.wash); this.tide = this.reach * (0.25 * t + 0.75 * t * t); if (this.time > s.wash + s.pause) { this.stage = this.hold ? 'done' : 'travel'; this.time = 0; } } // a page chosen at the arch goes back into it first
    if (this.stage === 'travel') {
      if (this.calm) { const t = Math.min(1, this.time / 2); this.veil = Math.sin(Math.PI * t) ** 0.6; this.place(t < 0.5 ? 0 : 1); if (t >= 1) { this.veil = 0; this.stage = 'inside'; this.time = 0; } } // no camera movement for people who ask for less motion
      else { const t = Math.min(1, this.time / s.travel); this.place(ease(t)); if (t >= 1) { this.stage = 'inside'; this.time = 0; } }
    } else if (this.stage === 'inside') { this.look.lerp(this.aim, 1 - Math.exp(-dt * 2.2 * Math.min(1, this.time))); this.place(1); }
  }
  // k = 0 is exactly the page's view; k = 1 is standing in the square.
  place(k) {
    this.at = k; this.enter = Math.min(1, k * 1.6); const s = this.s, c = this.pageCam, v = this.view, V = (a) => new THREE.Vector3(...a);
    const path = new THREE.CubicBezierCurve3(c.position.clone(), V(s.arc[0]), V(s.arc[1]), V(s.stand)); v.position.copy(path.getPoint(k));
    const from = new THREE.Vector3(0, 0, -26).applyQuaternion(c.quaternion).add(c.position), aim = from.lerp(V(s.look), k); // eyes drift from the page's centre to the arch
    if (k > 0) { v.up.set(0, 1, 0); v.lookAt(aim); const g = Math.sin(2 * Math.PI * k), r = THREE.MathUtils.degToRad; v.rotateOnWorldAxis(v.up, r(s.glance) * g); v.rotateZ(r(s.bank) * g); } /* look left over the houses, then right to the tree */ else v.quaternion.copy(c.quaternion);
    v.rotateY(-this.look.x * 0.16); v.rotateX(-this.look.y * 0.07); v.position.x += this.look.x * 0.35; // a small glance with the pointer
    const t1 = Math.tan(THREE.MathUtils.degToRad(Journey.fov(v.aspect, s.fov) / 2)), t0 = Math.tan(THREE.MathUtils.degToRad(c.fov / 2));
    v.fov = THREE.MathUtils.radToDeg(2 * Math.atan(t0 + (t1 - t0) * k)); v.updateProjectionMatrix(); v.updateMatrixWorld();
  }
  pan(h) { const f = h / (2 * Math.tan(THREE.MathUtils.degToRad(this.view.fov / 2))), e = new THREE.Euler().setFromQuaternion(this.view.quaternion, 'YXZ'), p = new THREE.Euler().setFromQuaternion(this.pageCam.quaternion, 'YXZ'); this.base ??= p.y; return [-(e.y - this.base) * f, (e.x - (this.hold ? 0 : p.x)) * f]; } // base: which way counts as straight ahead for the pen's wobble; carried through openings
}
