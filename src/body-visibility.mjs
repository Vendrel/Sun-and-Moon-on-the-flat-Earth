// Camera coordinates: x right, y up, z forward (unlike Three.js camera space).
// Test the complete sphere against the angularly expanded truncated frustum.
export function sphereInCameraFrustum(center,radius,{fov,aspect,near,far,margin=0}){
 const {x,y,z}=center;
 if(![x,y,z,radius,fov,aspect,near,far,margin].every(Number.isFinite)||radius<0||fov<=0||fov>=180||aspect<=0||near<0||far<=near||margin<0||margin>=90)throw new RangeError('Invalid camera frustum');
 const vertical=fov*Math.PI/360,horizontal=Math.atan(Math.tan(vertical)*aspect),extra=margin*Math.PI/180,limit=Math.PI/2-1e-6;
 const hx=Math.min(limit,horizontal+extra),hy=Math.min(limit,vertical+extra);
 const ax=Math.abs(x),ay=Math.abs(y),tx=Math.tan(hx),ty=Math.tan(hy);
 // The nearest point in the truncated pyramid can lie on a face, an edge,
 // or a corner. Minimize its squared distance over the depth of each slice.
 const breaks=[near,far];for(const d of [ax/tx,ay/ty])if(d>near&&d<far)breaks.push(d);breaks.sort((a,b)=>a-b);
 for(let i=0;i<breaks.length-1;i++){
  const lo=breaks[i],hi=breaks[i+1],mid=(lo+hi)/2,activeX=ax>mid*tx,activeY=ay>mid*ty;
  const optimum=(z+(activeX?ax*tx:0)+(activeY?ay*ty:0))/(1+(activeX?tx*tx:0)+(activeY?ty*ty:0));
  const depth=Math.max(lo,Math.min(hi,optimum)),dx=Math.max(0,ax-depth*tx),dy=Math.max(0,ay-depth*ty),dz=z-depth;
  if(dx*dx+dy*dy+dz*dz<=radius*radius+1e-12)return true;
 }
 return false;
}

// Limits are distances from the camera to the centre, in scene units.
export function moonLodLevel(distance,morph,levels,maxTextureSize=Infinity,transitioning=false){
 if(!Number.isFinite(distance)||distance<0||!Number.isFinite(morph)||morph<0||morph>1||!(maxTextureSize>0))throw new RangeError('Invalid Moon LOD input');
 if(transitioning||morph>0)return 1;
 for(const {level,maxDistance} of levels)if(level*1000<=maxTextureSize&&distance<=maxDistance)return level;
 return 1;
}
