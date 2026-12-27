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
