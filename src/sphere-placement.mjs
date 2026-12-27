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
