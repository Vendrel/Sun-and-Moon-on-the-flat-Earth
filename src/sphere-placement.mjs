// Intersect a unit viewing ray with a horizontal plane relative to its origin.
// Rays too close to the horizon are omitted instead of placing spheres at infinity.
export function sphereDistance(up, height, maxDistance) {
  if (!Number.isFinite(up) || !Number.isFinite(height) || !Number.isFinite(maxDistance) || maxDistance <= 0 || up === 0) return null;
  const distance = height / up;
  return distance > 0 && distance <= maxDistance ? distance : null;
}

// Keep the sphere center on the forward ray and inside the 3D radius around
// the disk center. At the horizon the radial boundary replaces the height plane.
export function boundedSphereDistance(origin, direction, targetY, radius) {
  const {x,y,z}=origin, d=direction;
  if (![x,y,z,d.x,d.y,d.z,targetY,radius].every(Number.isFinite) || radius<=0 || d.y<0) return null;
  const a=d.x*d.x+d.y*d.y+d.z*d.z;
  if(a===0) return null;
  const b=x*d.x+y*d.y+z*d.z, c=x*x+y*y+z*z-radius*radius;
  const discriminant=b*b-a*c;
  if(discriminant<0) return null;
  const limit=(-b+Math.sqrt(discriminant))/a;
  if(limit<=0) return null;
  const heightDistance=d.y>0?(targetY-y)/d.y:Infinity;
  if(heightDistance<=0) return null;
  return Math.min(limit,heightDistance);
}

// Reflect the lower hemisphere into the upper one for the same radial and
// height constraints; the returned distance still follows the original ray.
export function signedSphereDistance(origin,direction,targetY,radius){
 return direction.y<0?boundedSphereDistance({...origin,y:-origin.y},{...direction,y:-direction.y},targetY,radius):boundedSphereDistance(origin,direction,targetY,radius);
}

// Match the exact angular radius of a spherical body at its topocentric range.
export function apparentSphereRadius(sceneDistance,actualDistanceKm,bodyRadiusKm){
 if(!Number.isFinite(sceneDistance)||sceneDistance<0||!Number.isFinite(actualDistanceKm)||!Number.isFinite(bodyRadiusKm)||bodyRadiusKm<=0||actualDistanceKm<=bodyRadiusKm)throw new RangeError('Invalid apparent sphere geometry');
 return sceneDistance*bodyRadiusKm/actualDistanceKm;
}

// A below-horizon disk body has no position. Never substitute the observer as
// an invented endpoint: fade at the valid endpoint if only one exists.
export function interpolateBodyPosition(from,to,blend){
 if(!from&&!to)return {position:null,opacity:0};
 if(!from)return {position:{...to},opacity:blend};
 if(!to)return {position:{...from},opacity:1-blend};
 if(blend===0)return {position:{...from},opacity:1};
 if(blend===1)return {position:{...to},opacity:1};
 return {position:{x:from.x+(to.x-from.x)*blend,y:from.y+(to.y-from.y)*blend,z:from.z+(to.z-from.z)*blend},opacity:1};
}
