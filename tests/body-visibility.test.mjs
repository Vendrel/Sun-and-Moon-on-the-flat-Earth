import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sphereInCameraFrustum,moonLodLevel} from '../src/body-visibility.mjs';
const camera={fov:90,aspect:1,near:.1,far:100,margin:0};
test('expanded frustum retains partial spheres and rejects fully invisible spheres',()=>{
 const visible=(x,y,z,r,cameraOptions=camera)=>sphereInCameraFrustum({x,y,z},r,cameraOptions);
 assert.equal(visible(0,0,10,1),true);
 assert.equal(visible(10.5,0,10,1),true); // centre is outside, the sphere intersects
 assert.equal(visible(12,0,10,1),false);
 assert.equal(visible(12,0,10,1,{...camera,margin:5}),true);
 assert.equal(visible(0,0,-3,.5),false);
 assert.equal(visible(0,0,.05,.1),true); // partially crosses near plane
 assert.equal(visible(0,0,102,1),false);
 assert.equal(visible(0,0,100.5,1),true);
 assert.equal(visible(0,10.5,10,1),true);
 assert.equal(visible(0,12,10,1),false);
 assert.equal(visible(11.3,11.3,10,1),false); // misses the corner despite intersecting each face plane
 assert.equal(visible(18,0,10,1,{...camera,aspect:2}),true);
 assert.throws(()=>visible(0,0,1,-1));
});
test('Moon LOD follows camera distance, GPU limit and globe view',()=>{
 const levels=[{level:8,maxDistance:.18},{level:4,maxDistance:.35},{level:2,maxDistance:.7}];
 for(const [distance,level] of [[.1,8],[.18,8],[.19,4],[.35,4],[.36,2],[.7,2],[.71,1]])assert.equal(moonLodLevel(distance,0,levels,8192),level);
 assert.equal(moonLodLevel(.1,1,levels,8192),1);
 for(const morph of [0,.0001,.5,.9999,1])assert.equal(moonLodLevel(.1,morph,levels,8192,true),1);
 assert.equal(moonLodLevel(.1,.0001,levels,8192),1);
 assert.equal(moonLodLevel(.1,0,levels,8192,false),8);
 assert.equal(moonLodLevel(.1,0,levels,4096),4);
 assert.equal(moonLodLevel(.1,0,levels,2048),2);
 assert.equal(moonLodLevel(.1,0,levels,1024),1);
 assert.throws(()=>moonLodLevel(-1,0,levels));
});
