import {test} from 'node:test';
import assert from 'node:assert/strict';
import {trajectory} from '../src/trajectories.mjs';
import {direction} from '../src/astronomy/direction.mjs';
import {project,localDirection} from '../src/projection.mjs';
import {boundedSphereDistance} from '../src/sphere-placement.mjs';

test('trajectory samples 48 hours and follows disk sphere placement',()=>{
 const city={lat:47.498,lon:19.04,heightM:0},time=Date.parse('2024-06-21T12:00:00Z'),radius=2;
 for(const body of ['solar','moon']){
  const points=trajectory(city,body,time,radius);assert.equal(points.length,1921);
  assert.ok(points.every(p=>p!==null));
  for(const i of [0,40,960,1880,1920]){
   const hours=-24+i/40,v=direction(body,time+hours*3600000,city.lat,city.lon),d=localDirection(city.lon*Math.PI/180,v.north,v.east,v.up),o=project(city.lat*Math.PI/180,city.lon*Math.PI/180,radius),start={...o,y:.006},dist=d.y<0?boundedSphereDistance({...start,y:-start.y},{...d,y:-d.y},radius/4,radius):boundedSphereDistance(start,d,radius/4,radius),p=points[i];
   if(dist===null){assert.equal(p,null);continue}
   for(const axis of ['x','y','z'])assert.ok(Math.abs(p[axis]-(start[axis]+d[axis]*dist))<1e-10);
   const physicalRadius=body==='moon'?1737.4:695700;
   assert.ok(Math.abs(p.bodyRadius-dist*physicalRadius/(v.distanceAU*149597870.7))<1e-12);
   assert.equal(p.opacity,Math.min(1,24-Math.abs(hours)));
  }
 }
});
