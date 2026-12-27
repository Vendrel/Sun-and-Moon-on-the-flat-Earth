import {project,localDirection} from './projection.mjs';

// A north-polar azimuthal equidistant disk and a globe share longitude and
// latitude; the globe uses +Y for north and the same prime-meridian orientation.
export function surfacePoint(latitude,longitude,radius,blend){
 if(!Number.isFinite(blend)||blend<0||blend>1)throw new RangeError('Invalid blend');
 const disk=project(latitude,longitude,radius),c=Math.cos(latitude);
 const globe={x:-radius*c*Math.sin(longitude),y:radius*Math.sin(latitude),z:-radius*c*Math.cos(longitude)};
 return {x:disk.x+(globe.x-disk.x)*blend,y:globe.y*blend,z:disk.z+(globe.z-disk.z)*blend};
}
export function surfaceDirection(latitude,longitude,north,east,up,blend){
 const flat=localDirection(longitude,north,east,up),s=Math.sin(latitude),c=Math.cos(latitude),sl=Math.sin(longitude),cl=Math.cos(longitude);
 const n={x:s*sl,y:c,z:s*cl},e={x:-cl,y:0,z:sl},u={x:-c*sl,y:s,z:-c*cl};
 const sphere={x:n.x*north+e.x*east+u.x*up,y:n.y*north+e.y*east+u.y*up,z:n.z*north+e.z*east+u.z*up};
 const x=flat.x+(sphere.x-flat.x)*blend,y=flat.y+(sphere.y-flat.y)*blend,z=flat.z+(sphere.z-flat.z)*blend,length=Math.hypot(x,y,z);
 if(length<1e-12)return null;
 return {x:x/length,y:y/length,z:z/length};
}

// The disk representation is bounded; the globe uses the true topocentric
// distance. Missing disk intersections start at the observer and move out.
export function bodyDistance(diskDistance,distanceAU,radius,blend){
 if(!Number.isFinite(distanceAU)||distanceAU<=0||!Number.isFinite(radius)||radius<=0||!Number.isFinite(blend)||blend<0||blend>1)throw new RangeError('Invalid distance input');
 const physical=distanceAU*149597870.7/6378.137*radius;
 return (diskDistance??0)*(1-blend)+physical*blend;
}
export function arrowSize(diskLength,blend){return diskLength*(1+3*blend)}

// Natural exponential curve; the scale is the physical distance in Earth radii.
export function exponentialEase(t, distanceInEarthRadii, outward) {
 if(!Number.isFinite(t)||t<0||t>1||!Number.isFinite(distanceInEarthRadii)||distanceInEarthRadii<=0)throw new RangeError('Invalid exponential easing input');
 const k=Math.log1p(distanceInEarthRadii);
 const easeIn=x=>Math.expm1(k*x)/Math.expm1(k);
 return outward?easeIn(t):1-easeIn(1-t);
}
