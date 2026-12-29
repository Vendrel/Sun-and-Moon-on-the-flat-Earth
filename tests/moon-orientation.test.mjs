import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../vendor/three/build/three.module.js';
import {moonFacingQuaternion} from '../src/moon-orientation.mjs';
test('moon local forward faces its own city, including near zenith',()=>{
 for(const a of [[1,0,0],[0,1,0],[0,-1,0],[1,2,-3]]) {
  const dir=new Vector3(...a).normalize(),q=moonFacingQuaternion(dir);
  const forward=new Vector3(0,0,1).applyQuaternion(q);
  assert.ok(forward.distanceTo(dir.clone().negate())<1e-10);
 }
 assert.throws(()=>moonFacingQuaternion(new Vector3()));
});

test('lunar texture illumination remains fixed across observers and morph states',async()=>{
 const {lunarFrame,projectedLunarFrame}=await import('../src/moon-orientation.mjs');
 const time=Date.parse('2024-06-21T12:00:00Z'),frame=lunarFrame(time),reference=frame.light.clone().applyQuaternion(new (await import('../vendor/three/build/three.module.js')).Quaternion().setFromRotationMatrix(new (await import('../vendor/three/build/three.module.js')).Matrix4().makeBasis(frame.x,frame.y,frame.z)).invert());
 for(const [lat,lon] of [[47.5,19],[-33.87,151.21],[0,-78.47],[51.5,0],[89,120]])for(const blend of [0,.5,1]){
  const {quaternion,light}=projectedLunarFrame(frame,time,{lat,lon},blend),local=light.clone().applyQuaternion(quaternion.clone().invert());
  assert.ok(local.distanceTo(reference)<1e-10,`${lat},${lon},${blend}`);
 }
});
test('solar texture axes remain coherent across observer projections',async()=>{
 const {solarFrame,projectedLunarFrame}=await import('../src/moon-orientation.mjs');
 const time=Date.parse('2024-06-21T12:00:00Z'),frame=solarFrame(time);
 assert.ok(Math.abs(frame.x.length()-1)<1e-12&&Math.abs(frame.y.length()-1)<1e-12&&Math.abs(frame.z.length()-1)<1e-12);
 assert.ok(frame.x.clone().cross(frame.y).distanceTo(frame.z)<1e-10);
 for(const [lat,lon] of [[47.5,19],[-33.87,151.21],[0,-78.47]])for(const blend of [0,.5,1]){
  const {quaternion,light}=projectedLunarFrame(frame,time,{lat,lon},blend);
  assert.ok(light.clone().applyQuaternion(quaternion.clone().invert()).distanceTo(new Vector3(0,1,0))<1e-10);
 }
});
