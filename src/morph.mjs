// Every meridian bends into a circular arc. Its length grows from R to πR,
// since the disk radius and the globe radius are both R.
export function surfacePoint(latitude,longitude,radius,blend){
 if(!Number.isFinite(blend)||blend<0||blend>1)throw new RangeError('Invalid blend');
 if(!Number.isFinite(latitude)||Math.abs(latitude)>Math.PI/2||!Number.isFinite(longitude)||!(radius>0))throw new RangeError('Invalid projection input');
 const arc=(Math.PI/2-latitude)/Math.PI,theta=Math.PI*blend*arc,scale=radius*(1+(Math.PI-1)*blend)*arc;
 // Stable limits at the start of the transition and at the north pole.
 const sinc=Math.abs(theta)<.001?1-theta*theta/6:Math.sin(theta)/theta;
 const cosc=Math.abs(theta)<.001?theta/2-theta*theta*theta/24:2*Math.sin(theta/2)**2/theta;
 const rho=scale*sinc;
 return {x:-rho*Math.sin(longitude),y:radius*blend-scale*cosc,z:-rho*Math.cos(longitude)};
}
export function surfaceDirection(latitude,longitude,north,east,up,blend){
 const theta=blend*(Math.PI/2-latitude),s=Math.sin(theta),c=Math.cos(theta),sl=Math.sin(longitude),cl=Math.cos(longitude);
 const x=sl*(c*north-s*up)-cl*east,y=s*north+c*up,z=cl*(c*north-s*up)+sl*east,length=Math.hypot(x,y,z);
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

// Ease-out when fading away, ease-in when fading back; from is the current
// opacity so reversing an unfinished transition remains continuous.
export function gridTransitionOpacity(from,toGlobe,t){
 if(!Number.isFinite(from)||from<0||from>1||!Number.isFinite(t)||t<0||t>1)throw new RangeError('Invalid grid transition');
 const progress=toGlobe?1-(1-t)*(1-t):t*t;
 return from+((toGlobe?0:1)-from)*progress;
}

// Perspective makes world lengths proportional to camera-space depth on screen.
export function arrowViewScale(depth,referenceDistance,nearPlane){
 if(!Number.isFinite(depth)||!Number.isFinite(referenceDistance)||referenceDistance<=0||!Number.isFinite(nearPlane)||nearPlane<=0)throw new RangeError('Invalid arrow view scale');
 return Math.max(depth,nearPlane)/referenceDistance;
}

// Natural exponential curve; the scale is the physical distance in Earth radii.
export function exponentialEase(t, distanceInEarthRadii, outward) {
 if(!Number.isFinite(t)||t<0||t>1||!Number.isFinite(distanceInEarthRadii)||distanceInEarthRadii<=0)throw new RangeError('Invalid exponential easing input');
 const k=Math.log1p(distanceInEarthRadii);
 const easeIn=x=>Math.expm1(k*x)/Math.expm1(k);
 return outward?easeIn(t):1-easeIn(1-t);
}
