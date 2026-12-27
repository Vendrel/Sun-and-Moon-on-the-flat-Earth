// The disk remains above the camera horizon; the globe allows both poles.
export function cameraConstraints(morph){
 if(!Number.isFinite(morph)||morph<0||morph>1)throw new RangeError('Invalid morph');
 return {minPolarAngle:.08,maxPolarAngle:1.48+(Math.PI-.08-1.48)*morph,far:100+(100000-100)*morph};
}
