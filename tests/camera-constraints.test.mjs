import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cameraConstraints} from '../src/camera-constraints.mjs';
test('camera limits interpolate from disk to both globe poles',()=>{
 const disk=cameraConstraints(0),half=cameraConstraints(.5),globe=cameraConstraints(1);
 assert.equal(disk.maxPolarAngle,1.48);assert.ok(globe.maxPolarAngle>3);assert.ok(half.maxPolarAngle>disk.maxPolarAngle&&half.maxPolarAngle<globe.maxPolarAngle);
 assert.equal(disk.far,100);assert.equal(globe.far,100000);assert.equal(disk.minPolarAngle,globe.minPolarAngle);
});
test('disk camera target remains inside the disk',async()=>{
 const {clampDiskTarget}=await import('../src/camera-constraints.mjs');
 assert.deepEqual(clampDiskTarget(1,1,2),{x:1,y:0,z:1});
 const p=clampDiskTarget(3,4,2);assert.ok(Math.abs(Math.hypot(p.x,p.z)-2)<1e-12);assert.equal(p.y,0);assert.throws(()=>clampDiskTarget(NaN,1,2));
});
test('globe entry fits a centered sphere even after a close flat zoom',async()=>{
 const {globeFitDistance,globeEntryDistance}=await import('../src/camera-constraints.mjs');
 for(const aspect of [0.35,1,16/9]){
  const fit=globeFitDistance(2,42,aspect),entry=globeEntryDistance(2,42,aspect,.3,.7);
  assert.ok(entry>fit);assert.ok(entry>=Math.hypot(4,6.6));
 }
 assert.equal(globeEntryDistance(2,42,1,10,.7),10/.7);
 assert.throws(()=>globeFitDistance(2,42,0));
});
test('disk click sequences require three clicks within one second and one pixel',async()=>{
 const {nextDiskClick}=await import('../src/camera-constraints.mjs');
 const first=nextDiskClick(null,20,30,100);const second=nextDiskClick(first,21,30,500);assert.equal(second.count,2);
 assert.equal(nextDiskClick(second,20,30,1100).count,3);
 assert.equal(nextDiskClick(second,20,30,1101).count,1);
 assert.equal(nextDiskClick(second,21,31,600).count,1);
 assert.equal(nextDiskClick(second,20,30,99).count,1);
});
