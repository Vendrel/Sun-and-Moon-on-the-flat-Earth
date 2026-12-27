import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sphereDistance} from '../src/sphere-placement.mjs';
test('sphere distance intersects the requested height on the forward ray',()=>{
 for(const up of [1,.5,.1,-.1,-.5,-1]){
  const height=Math.sign(up)*2/4, distance=sphereDistance(up,height,20);
  assert.ok(distance>0);assert.ok(Math.abs(distance*up-height)<1e-12);
 }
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
