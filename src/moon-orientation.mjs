import {GeoMoon,GeoVector,RotationAxis,Rotation_EQJ_HOR,RotateVector,Observer} from '../vendor/astronomy-engine/astronomy.mjs';
import {surfaceDirection} from './morph.mjs';
import {Matrix4, Quaternion, Vector3} from '../vendor/three/build/three.module.js';

// Local +Z points from the Moon towards its city. Local Y is as close to the
// world's vertical as possible; at the zenith a stable fallback is used.
export function moonFacingQuaternion(direction) {
  const forward = new Vector3(-direction.x, -direction.y, -direction.z).normalize();
  if (forward.lengthSq() === 0) throw new RangeError('Moon direction must be nonzero');
  const up = Math.abs(forward.y) > 0.99999 ? new Vector3(0, 0, -1) : new Vector3(0, 1, 0);
  return new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(forward, new Vector3(), up));
}

// The Sun and Moon share the same inertial-frame orientation convention.
function bodyAxes(body,date){
  const axis=RotationAxis(body,date),rad=Math.PI/180;
  const north=new Vector3(axis.north.x,axis.north.y,axis.north.z).normalize();
  const ra=axis.ra*15*rad,node=new Vector3(-Math.sin(ra),Math.cos(ra),0);
  const prime=node.applyAxisAngle(north,axis.spin*rad).normalize();
  return {x:north.clone().cross(prime).normalize(),y:north,z:prime};
}
// Generated imagery has no calibrated solar longitude; these axes keep its
// orientation coherent across the different local observer projections.
export function solarFrame(utcMs){const axes=bodyAxes('Sun',new Date(utcMs));return {...axes,light:axes.y.clone()}}

// IAU lunar body axes and Moon-to-Sun light in the common EQJ frame.
export function lunarFrame(utcMs) {
  const date=new Date(utcMs),frame=bodyAxes('Moon',date);
  const moon=GeoMoon(date),sun=GeoVector('Sun',date,false);
  const light=new Vector3(sun.x-moon.x,sun.y-moon.y,sun.z-moon.z).normalize();
  return {...frame,light};
}

// Rotate the same physical frame into each observer's local projected frame.
export function projectedLunarFrame(frame,utcMs,city,blend) {
  const date=new Date(utcMs), observer=new Observer(city.lat,city.lon,city.heightM??0),rotation=Rotation_EQJ_HOR(date,observer),rad=Math.PI/180;
  const project=v=>{const h=RotateVector(rotation,v),p=surfaceDirection(city.lat*rad,city.lon*rad,h.x,-h.y,h.z,blend);return new Vector3(p.x,p.y,p.z)};
  const x=project(frame.x),y=project(frame.y),z=project(frame.z),light=project(frame.light);
  return {quaternion:new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z)),light};
}
