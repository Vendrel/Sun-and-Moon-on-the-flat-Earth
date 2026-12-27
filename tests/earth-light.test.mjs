import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sunEcef} from '../src/earth-light.mjs';
import {direction as calc} from '../src/astronomy/direction.mjs';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-12);
test('local horizon directions produce Earth-centered sunlight vectors',()=>{
 let s=sunEcef(0,0,{north:0,east:0,up:1});near(s.x,1);near(s.y,0);near(s.z,0);
 s=sunEcef(0,Math.PI/2,{north:0,east:0,up:1});near(s.x,0);near(s.y,1);near(s.z,0);
 s=sunEcef(0,0,{north:1,east:0,up:0});near(s.x,0);near(s.y,0);near(s.z,1);
 s=sunEcef(0,0,{north:0,east:1,up:0});near(s.x,0);near(s.y,1);near(s.z,0);
});

test('projected illumination agrees with independent local Sun altitudes',async()=>{

 const time=Date.parse('2024-06-21T12:00:00Z')/1000,rad=Math.PI/180;
 function direction(lat,lon){return calc('solar',time*1000,lat,lon,0)}
 const sun=sunEcef(25*rad,55*rad,direction(25,55));
 for(const [lat,lon] of [[47.4979,19.0402],[-33.8688,151.2093],[0,-78.4678],[51.5,0]]){
  const p=lat*rad,l=lon*rad,dot=sun.x*Math.cos(p)*Math.cos(l)+sun.y*Math.cos(p)*Math.sin(l)+sun.z*Math.sin(p);
  assert.ok(Math.abs(dot-direction(lat,lon).up)<0.00012,`${lat},${lon}: ${dot}`);
 }
});
