/* The sun as a light whose shadows reach as far as one sees. One shadow picture for the whole view would be either
   sharp and end a stone's throw away, or reach far and be nothing but blots. So there are two, side by side on one
   sheet: a sharp one round whatever is close, and a wide one for the rest; where the one ends it runs over into the
   other. (three.js draws such a light by itself, it only has no name for it: a light that says `isSunLight`, whose
   shadow has two parts.) */
import { THREE } from './kit.js';

const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), c = new THREE.Vector3(), ahead = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(1, 0, 0);

/* What of the land one part of the shadows is drawn from. The wide part leaves out what is small (`userData.small`:
   people, bushes, tools: their shadows are not to be seen from that far). And whatever stands so that its shadow falls
   on nothing one sees is left out of both: most of a valley's trees stand behind whoever looks at it. (A thing's ball
   is moved down the sun's light as far as the lowest ground: does it touch the view on its way?) `userData.casts`: the
   ball round something that is there for its shadow alone (plants.js). */
const ball = new THREE.Sphere(), view = new THREE.Frustum();
class Part extends THREE.Frustum {
  constructor(wide) { super(); this.wide = wide; this.sides = Array.from({length: 6}, () => new THREE.Plane()); this.way = new THREE.Vector3(0, 1, 0); this.floor = -1e4; this.loose = 0; }
  intersectsObject(o) {
    const d = o.userData, own = d.casts || (o.boundingSphere !== undefined ? o : o.geometry);
    if ((this.wide && d.small) || (d.part !== undefined && d.part !== (this.wide ? 1 : 0))) return false;
    if (d.casts) ball.copy(own); else { if (own.boundingSphere === null) own.computeBoundingSphere(); ball.copy(own.boundingSphere); }
    if (!this.intersectsSphere(ball.applyMatrix4(o.matrixWorld))) return false;
    const {center: c0, radius} = ball, far = Math.max(0, c0.y + radius - this.floor) / Math.max(0.03, this.way.y);
    for (const s of this.sides) if (s.distanceToPoint(c0) + Math.max(0, -far * s.normal.dot(this.way)) < -radius - this.loose) return false;
    return true;
  }
}
class SunShadow extends THREE.LightShadow {
  constructor() {
    super(new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 6000));
    this._frameExtents.set(2, 1); this._viewportCount = 2;
    this._viewports = [new THREE.Vector4(0, 0, 1, 1), new THREE.Vector4(1, 0, 1, 1)];
    this.parts = [0, 1].map(j => ({camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 6000), frustum: new Part(j === 1), matrix: new THREE.Matrix4(), radius: 0}));
    this.parts[1].camera.userData.wide = true;                    // (asked by what throws a plainer shadow far off: kit.js thinShade)
    this._cascadeData = [new THREE.Vector4(0, 60, 50, 0), new THREE.Vector4(50, 400, 340, 0)];
    this.floor = -1e4; this.loose = 0;                            // the lowest ground there is (metres); and how much the view may turn (radians) before the shadows are drawn anew
  }
  getCamera(j) { return this.parts[j].camera; }
  getFrustum(j) { return this.parts[j].frustum; }
  getMatrix(j) { return this.parts[j].matrix; }
  /* Where each part begins and ends, in metres along the line of sight: [[0, a], [b, c]] (b a little before a). */
  reach(near, far) {
    const [p, q] = this._cascadeData;
    p.set(0, near, near * 0.86, 0); q.set(near * 0.84, far, far * 0.78, 0);
  }
  /* Asked by three.js before it draws them: each part looks along the sun's light at a ball round its part of the view.
     (A ball, so that the shadows do not crawl while one looks about; and it moves by whole points of its picture.) */
  updateMatrices(light, camera) {
    const dir = v.setFromMatrixPosition(light.matrixWorld).normalize(), wide = Math.tan(camera.fov * Math.PI / 360), k2 = wide * wide * (1 + camera.aspect * camera.aspect);
    ahead.set(0, 0, -1).transformDirection(camera.matrixWorld);
    view.setFromProjectionMatrix(m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
    const from = c.setFromMatrixPosition(camera.matrixWorld).dot(ahead);
    this.parts.forEach((p, j) => {
      const a = this._cascadeData[j].x, b = this._cascadeData[j].y, mid = Math.min(b, (a + b) / 2 * (1 + k2)), r = Math.ceil(Math.sqrt((b - mid) ** 2 + b * b * k2) * 4) / 4, cam = p.camera;
      c.setFromMatrixPosition(camera.matrixWorld).addScaledVector(ahead, mid);
      const high = 900 + r;                                        // (how far up the sun's side what throws a shadow into this part may stand)
      if (p.radius !== r) { p.radius = r; cam.left = cam.bottom = -r; cam.right = cam.top = r; }
      cam.near = 1; cam.far = high + r + 400;
      cam.up.copy(Math.abs(dir.y) > 0.99 ? side : up); cam.position.set(0, 0, 0); m4.lookAt(dir, cam.position, cam.up);
      cam.quaternion.setFromRotationMatrix(m4);
      const step = 2 * r / this.mapSize.x, q = cam.quaternion.clone().invert();
      c.applyQuaternion(q); c.x = Math.round(c.x / step) * step; c.y = Math.round(c.y / step) * step; c.applyQuaternion(cam.quaternion);
      cam.position.copy(c).addScaledVector(dir, high);
      cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      this._updateMatrix(cam, p.matrix, p.frustum, this._viewports[j]);
      const F = p.frustum; for (let i = 0; i < 4; i++) F.sides[i].copy(view.planes[i]);
      F.sides[4].setComponents(ahead.x, ahead.y, ahead.z, -from - a); F.sides[5].setComponents(-ahead.x, -ahead.y, -ahead.z, from + b);
      F.way.copy(dir); F.floor = this.floor; F.loose = this.loose * b;
      p.matrix.premultiply(m4.makeTranslation(0, 0, -(0.03 + 1.6 * step) / (cam.far - cam.near)));      // (a face does not throw a shadow on itself: a hand's breadth close by, more where the picture is coarser)
    });
  }
}
/* The light. Its place is only the way it comes from (seen from the middle of the world). */
export class SunLight extends THREE.Light {
  constructor(color, intensity) { super(color, intensity); this.isSunLight = true; this.type = 'SunLight'; this.shadow = new SunShadow(); }
  dispose() { super.dispose(); this.shadow.dispose(); }
}
