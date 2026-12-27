import {test} from 'node:test';
import assert from 'node:assert/strict';
import {surfacePoint,surfaceDirection} from '../src/morph.mjs';
import {project,localDirection} from '../src/projection.mjs';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} vs ${b}`);
test('morph endpoints preserve disk projection and form a sphere',()=>{
 for(const lat of [-1.4,-.7,0,.8,1.4])for(const lon of [-3,-1,0,1,3]){
  const d=project(lat,lon,2),a=surfacePoint(lat,lon,2,0),b=surfacePoint(lat,lon,2,1);near(a.x,d.x);near(a.y,0);near(a.z,d.z);near(Math.hypot(b.x,b.y,b.z),2);
  const normal=surfaceDirection(lat,lon,0,0,1,1);near(normal.x,b.x/2);near(normal.y,b.y/2);near(normal.z,b.z/2);
  const flat=localDirection(lon,.6,.8,0),v=surfaceDirection(lat,lon,.6,.8,0,0);near(flat.x,v.x);near(flat.y,v.y);near(flat.z,v.z);
 }
});
test('morph positions transition continuously',()=>{let a=surfacePoint(.3,.4,2,.499999),b=surfacePoint(.3,.4,2,.5);assert.ok(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<.00001)});

test('astronomical topocentric distances remain in physical AU',async()=>{
 const {direction}=await import('../src/astronomy/direction.mjs');const time=Date.parse('2024-06-21T12:00:00Z');
 const sun=direction('solar',time,47.5,19),moon=direction('moon',time,47.5,19);
 assert.ok(sun.distanceAU>.97&&sun.distanceAU<1.03);assert.ok(moon.distanceAU>.0022&&moon.distanceAU<.0028);assert.ok(sun.distanceAU/moon.distanceAU>300);
});

test('globe direction rays nearly converge at each physical body',async()=>{
 const {direction}=await import('../src/astronomy/direction.mjs');const t=Date.parse('2024-06-21T12:00:00Z'),rad=Math.PI/180,auInEarthRadii=149597870.7/6378.137;
 for(const body of ['solar','moon']){
  const endpoints=[[47.4979,19.0402],[-33.8688,151.2093],[0,-78.4678],[51.5,0]].map(([lat,lon])=>{
   const v=direction(body,t,lat,lon),p=surfacePoint(lat*rad,lon*rad,1,1),d=surfaceDirection(lat*rad,lon*rad,v.north,v.east,v.up,1),scale=v.distanceAU*auInEarthRadii;
   return [p.x+d.x*scale,p.y+d.y*scale,p.z+d.z*scale];
  });
  for(const p of endpoints)assert.ok(Math.hypot(...p.map((v,i)=>v-endpoints[0][i]))<.008,'spherical display versus ellipsoidal observer');
 }
});

test('body distances and arrow lengths transition to physical globe scale',async()=>{
 const {bodyDistance,arrowSize}=await import('../src/morph.mjs');const radius=2,au=0.0025,actual=au*149597870.7/6378.137*radius;
 near(bodyDistance(1,au,radius,0),1);near(bodyDistance(1,au,radius,1),actual);near(bodyDistance(1,au,radius,.5),(1+actual)/2);
 near(arrowSize(.4,0),.4);near(arrowSize(.4,1),1.6);near(arrowSize(.4,.5),1);
 assert.throws(()=>bodyDistance(1,0,radius,1));
});

test('Sun exponential easing follows Earth-radius distance scale in both directions',async()=>{
 const {exponentialEase}=await import('../src/morph.mjs'),ratio=150000000/6378.137;
 near(exponentialEase(0,ratio,true),0);near(exponentialEase(1,ratio,true),1);
 near(exponentialEase(0,ratio,false),0);near(exponentialEase(1,ratio,false),1);
 assert.ok(exponentialEase(.5,ratio,true)<.02);
 assert.ok(exponentialEase(.5,ratio,false)>.98);
 near(exponentialEase(.25,ratio,false),1-exponentialEase(.75,ratio,true));
 assert.ok(exponentialEase(.5,ratio,true)<exponentialEase(.5,100,true));
});
