import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sphereDistance} from '../src/sphere-placement.mjs';
test('sphere distance intersects the requested height on the forward ray',()=>{
 for(const up of [1,.5,.1,-.1,-.5,-1]){
  const height=Math.sign(up)*2/4, distance=sphereDistance(up,height,20);
  assert.ok(distance>0);assert.ok(Math.abs(distance*up-height)<1e-12);
 }
});

test('spatial transition never invents an observer position for a missing body',async()=>{
 const {interpolateBodyPosition}=await import('../src/sphere-placement.mjs');
 const a={x:1,y:.5,z:-.8},b={x:-.4,y:.5,z:1};
 assert.deepEqual(interpolateBodyPosition(a,b,0),{position:a,opacity:1});
 assert.deepEqual(interpolateBodyPosition(a,b,1),{position:b,opacity:1});
 const mid=interpolateBodyPosition(a,b,.5);assert.ok(Math.abs(mid.position.x-.3)<1e-12);assert.ok(Math.abs(mid.position.z-.1)<1e-12);
 assert.deepEqual(interpolateBodyPosition(null,b,0),{position:b,opacity:0});
 assert.deepEqual(interpolateBodyPosition(null,b,1),{position:b,opacity:1});
 assert.deepEqual(interpolateBodyPosition(a,null,0),{position:a,opacity:1});
 assert.deepEqual(interpolateBodyPosition(a,null,1),{position:a,opacity:0});
 assert.deepEqual(interpolateBodyPosition(null,null,.5),{position:null,opacity:0});
});

test('real sky positions keep the same visible endpoints during a spatial return',async()=>{
 const {interpolateBodyPosition,signedSphereDistance}=await import('../src/sphere-placement.mjs');
 const {direction}=await import('../src/astronomy/direction.mjs');
 const {project,localDirection}=await import('../src/projection.mjs');
 const times=[Date.UTC(2020,0,1,12),Date.UTC(2026,5,21,12)],rad=Math.PI/180;
 let both=0,below=0;
 for(const [lat,lon] of [[47.5,19],[0,0],[-33.9,151.2],[40.7,-74],[35.7,139.7]])for(const body of ['solar','moon']){
  const origin={...project(lat*rad,lon*rad,2),y:.006};
  const positions=times.map(time=>{const v=direction(body,time,lat,lon),d=localDirection(lon*rad,v.north,v.east,v.up),distance=signedSphereDistance(origin,d,.5,2);if(d.y<0)below++;return distance===null?null:{x:d.x*distance,y:d.y*distance,z:d.z*distance}});
  const [from,to]=positions,start=interpolateBodyPosition(from,to,0),end=interpolateBodyPosition(from,to,1);
  if(from&&to){both++;assert.deepEqual(start.position,from);assert.deepEqual(end.position,to)}
  else assert.fail('Expected a valid position on either side of the disk');
 }
 assert.equal(both,10);assert.ok(below>0);
});
test('below-disk sphere follows the mirrored trajectory on the original ray',async()=>{
 const {signedSphereDistance}=await import('../src/sphere-placement.mjs');
 const origin={x:.4,y:.006,z:.3},upper={x:.6,y:.8,z:0},lower={...upper,y:-upper.y};
 const a=signedSphereDistance(origin,upper,.5,2),b=signedSphereDistance(origin,lower,.5,2);
 assert.ok(a>0&&b>0);assert.ok(Math.abs(origin.y+upper.y*a-.5)<1e-12);assert.ok(Math.abs(origin.y+lower.y*b+.5)<1e-12);
 assert.ok(Math.hypot(origin.x+lower.x*b,origin.y+lower.y*b,origin.z)<=2+1e-12);
});
test('horizontal, backward and excessive-distance intersections are hidden',()=>{
 assert.equal(sphereDistance(0,2/4,20),null);
 assert.equal(sphereDistance(-.5,2/4,20),null);
 assert.equal(sphereDistance(.01,2/4,20),null);
 assert.equal(sphereDistance(NaN,2/4,20),null);
});

test('radius limit preserves ray, height when possible, and handles horizon',async()=>{
 const {boundedSphereDistance}=await import('../src/sphere-placement.mjs');
 const p={x:1,y:.006,z:0},r=2;
 for(const angle of [Math.PI/2,.5,.01,0]){
  const d={x:Math.cos(angle),y:Math.sin(angle),z:0};
  const distance=boundedSphereDistance(p,d,.5,r);
  assert.ok(distance>0);
  const x=p.x+distance*d.x,y=p.y+distance*d.y;
  assert.ok(Math.hypot(x,y)<=r+1e-12);
  assert.ok(y<=.5+1e-12);
  if(angle===Math.PI/2)assert.ok(Math.abs(y-.5)<1e-12);
 }
 assert.equal(boundedSphereDistance(p,{x:1,y:-.1,z:0},.5,r),null);
});
test('apparent sphere radius preserves the actual angular diameter at any scene distance',async()=>{
 const {apparentSphereRadius}=await import('../src/sphere-placement.mjs');
 for(const [physicalRadius,physicalDistance] of [[1737.4,384400],[695700,149597870.7]])for(const sceneDistance of [.1,.5,2]){
  const radius=apparentSphereRadius(sceneDistance,physicalDistance,physicalRadius);
  assert.ok(Math.abs(Math.asin(radius/sceneDistance)-Math.asin(physicalRadius/physicalDistance))<1e-14);
 }
 assert.throws(()=>apparentSphereRadius(1,1,1));
});
