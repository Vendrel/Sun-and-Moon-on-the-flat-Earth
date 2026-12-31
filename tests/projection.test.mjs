import {test} from 'node:test';
import assert from 'node:assert/strict';
import {project, unproject, localDirection} from '../src/projection.mjs';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10, `${a} != ${b}`);
test('cardinal positions and round trip',()=>{
 let p=project(Math.PI/2,0); near(p.x,0); near(p.z,0);
 p=project(0,0); near(p.x,0); near(p.z,-0.5);
 p=project(0,Math.PI/2); near(p.x,-0.5); near(p.z,0);
 for(const lat of [-1.4,-0.5,0,0.8,1.4]) for(const lon of [-3,-1,0,1,3]) {p=project(lat,lon);const q=unproject(p.x,p.z);near(q.lat,lat);near(q.lon,lon)}
 assert.equal(unproject(2,0),null);
});
test('local compass is orthonormal',()=>{
 for(const lon of [-3,-1,0,1,3]) {const n=localDirection(lon,1,0,0), e=localDirection(lon,0,1,0);near(n.x*e.x+n.z*e.z,0);near(Math.hypot(n.x,n.y,n.z),1);near(Math.hypot(e.x,e.y,e.z),1);}
});

test('east and north form a right-handed local frame on the disk',()=>{
 for(const lon of [-3,-1,0,1,3]){
  const n=localDirection(lon,1,0,0),e=localDirection(lon,0,1,0);
  // In the right-handed X/Y/Z scene, east × north points upward.
  near(e.z*n.x-e.x*n.z,1);
  const lat=0.3,eps=1e-6,p=project(lat,lon),east=project(lat,lon+eps),north=project(lat+eps,lon);
  assert.ok((east.x-p.x)*e.x+(east.z-p.z)*e.z>0);
  assert.ok((north.x-p.x)*n.x+(north.z-p.z)*n.z>0);
 }
 const east=project(0,Math.PI/2),west=project(0,-Math.PI/2);
 assert.ok(east.x<0&&west.x>0);
});

test('globe surface inverse matches rendered geographic coordinates',async()=>{
 const {unprojectGlobe}=await import('../src/projection.mjs');
 const {surfacePoint}=await import('../src/morph.mjs');
 for(const lat of [-1.4,-.4,0,.7,1.4])for(const lon of [-2,0,1.7]){
  const p=surfacePoint(lat,lon,2,1),q=unprojectGlobe(p.x,p.y,p.z);
  assert.ok(Math.abs(q.lat-lat)<1e-10);assert.ok(Math.abs(q.lon-lon)<1e-10);
 }
 assert.equal(unprojectGlobe(0,0,0),null);
});
test('globe hover rejects hidden markers and hits behind the visible surface',async()=>{
 const {visibleGlobeHover}=await import('../src/projection.mjs');
 assert.equal(visibleGlobeHover(3,4,false),true);
 assert.equal(visibleGlobeHover(5,4,false),false);
 assert.equal(visibleGlobeHover(3,4,true),false);
 assert.equal(visibleGlobeHover(3,null,false),true);
});
