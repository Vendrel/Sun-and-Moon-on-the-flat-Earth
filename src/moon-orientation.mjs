import {Matrix4, Quaternion, Vector3} from '../vendor/three/build/three.module.js';

// Local +Z points from the Moon towards its city. Local Y is as close to the
// world's vertical as possible; at the zenith a stable fallback is used.
export function moonFacingQuaternion(direction) {
  const forward = new Vector3(-direction.x, -direction.y, -direction.z).normalize();
  if (forward.lengthSq() === 0) throw new RangeError('Moon direction must be nonzero');
  const up = Math.abs(forward.y) > 0.99999 ? new Vector3(0, 0, -1) : new Vector3(0, 1, 0);
  return new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(forward, new Vector3(), up));
}
