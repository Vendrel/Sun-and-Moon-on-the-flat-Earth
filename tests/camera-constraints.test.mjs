import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cameraConstraints} from '../src/camera-constraints.mjs';
test('camera limits interpolate from disk to both globe poles',()=>{
 const disk=cameraConstraints(0),half=cameraConstraints(.5),globe=cameraConstraints(1);
 assert.equal(disk.maxPolarAngle,1.48);assert.ok(globe.maxPolarAngle>3);assert.ok(half.maxPolarAngle>disk.maxPolarAngle&&half.maxPolarAngle<globe.maxPolarAngle);
 assert.equal(disk.far,100);assert.equal(globe.far,100000);assert.equal(disk.minPolarAngle,globe.minPolarAngle);
});
