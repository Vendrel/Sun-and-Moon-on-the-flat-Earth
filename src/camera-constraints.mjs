// The disk remains above the camera horizon; the globe allows both poles.
export function cameraConstraints(morph){
 if(!Number.isFinite(morph)||morph<0||morph>1)throw new RangeError('Invalid morph');
 return {minPolarAngle:.08,maxPolarAngle:1.48+(Math.PI-.08-1.48)*morph,far:100+(100000-100)*morph};
}

// Keep a panned target in the disk plane, including when a drag crosses its edge.
export function clampDiskTarget(x,z,radius){
 if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(radius)||radius<=0)throw new RangeError('Invalid disk target');
 const length=Math.hypot(x,z),scale=length>radius?radius/length:1;
 return {x:x*scale,y:0,z:z*scale};
}

// A centered sphere fits when its angular radius is below both half-FOVs.
export function globeFitDistance(radius,verticalFovDegrees,aspect){
 if(!Number.isFinite(radius)||radius<=0||!Number.isFinite(verticalFovDegrees)||verticalFovDegrees<=0||verticalFovDegrees>=180||!Number.isFinite(aspect)||aspect<=0)throw new RangeError('Invalid camera geometry');
 const verticalHalf=verticalFovDegrees*Math.PI/360,horizontalHalf=Math.atan(Math.tan(verticalHalf)*aspect);
 return radius/Math.sin(Math.min(verticalHalf,horizontalHalf));
}
export function globeEntryDistance(radius,verticalFovDegrees,aspect,flatDistance,flatDolly){
 if(!Number.isFinite(flatDistance)||flatDistance<=0||!Number.isFinite(flatDolly)||flatDolly<=0)throw new RangeError('Invalid flat camera');
 return Math.max(Math.hypot(4,6.6),globeFitDistance(radius,verticalFovDegrees,aspect)*1.05,flatDistance/flatDolly);
}

// A triple click is three stationary mouse clicks within one second.
export function nextDiskClick(previous,x,y,time){
 if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(time))throw new RangeError('Invalid click');
 if(!previous||time<previous.time||time-previous.time>1000||Math.hypot(x-previous.x,y-previous.y)>1)return {x,y,time,count:1};
 return {...previous,count:previous.count+1};
}
