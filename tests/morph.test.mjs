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

test('intermediate surfaces bend radially along circular meridians',()=>{
 const R=2,blend=.5,scale=1+(Math.PI-1)*blend,curvatureRadius=R*scale/(Math.PI*blend);
 for(const lat of [-Math.PI/2,-.7,0,.8,Math.PI/2])for(const lon of [-2,0,1.7]){
  const p=surfacePoint(lat,lon,R,blend),rho=Math.hypot(p.x,p.z);
  near(Math.hypot(rho,p.y-(R*blend-curvatureRadius)),curvatureRadius);
  near(p.x*Math.cos(lon)-p.z*Math.sin(lon),0);
 }
 const edge=surfacePoint(-Math.PI/2,0,R,blend);
 assert.ok(Math.hypot(edge.x,edge.z)>0.1,'the entire edge has not collapsed prematurely');
});

test('local north, east and up follow the curved surface throughout the morph',()=>{
 const h=1e-6;
 for(const blend of [0,1e-8,.25,.5,.9,1])for(const lat of [-1.4,-.4,.7,1.4])for(const lon of [-2,.3,2]){
  const unit=(a,b)=>{const v=[a.x-b.x,a.y-b.y,a.z-b.z],length=Math.hypot(...v);return v.map(x=>x/length)};
  const north=unit(surfacePoint(lat+h,lon,2,blend),surfacePoint(lat-h,lon,2,blend));
  const east=unit(surfacePoint(lat,lon+h,2,blend),surfacePoint(lat,lon-h,2,blend));
  const n=surfaceDirection(lat,lon,1,0,0,blend),e=surfaceDirection(lat,lon,0,1,0,blend),u=surfaceDirection(lat,lon,0,0,1,blend);
  for(const [i,key] of ['x','y','z'].entries()){assert.ok(Math.abs(n[key]-north[i])<1e-8);assert.ok(Math.abs(e[key]-east[i])<1e-8)}
  near(n.x*u.x+n.y*u.y+n.z*u.z,0);near(e.x*u.x+e.y*u.y+e.z*u.z,0);
 }
 const a=surfacePoint(.3,.4,2,0),b=surfacePoint(.3,.4,2,1e-12);
 assert.ok(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<1e-10);
});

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
test('arrow dimensions track perspective depth without changing directions',async()=>{
 const {arrowViewScale}=await import('../src/morph.mjs');
 const near=.01,reference=5;
 nearEqual(arrowViewScale(5,reference,near),1);nearEqual(arrowViewScale(1,reference,near),.2);
 nearEqual(arrowViewScale(-2,reference,near),.002);
 assert.throws(()=>arrowViewScale(1,0,near));
 function nearEqual(a,b){assert.ok(Math.abs(a-b)<1e-12)}
});
test('grid opacity eases out and in, including interrupted reversals',async()=>{
 const {gridTransitionOpacity}=await import('../src/morph.mjs');
 assert.equal(gridTransitionOpacity(1,true,0),1);
 assert.equal(gridTransitionOpacity(1,true,.5),.25);
 assert.equal(gridTransitionOpacity(1,true,1),0);
 assert.equal(gridTransitionOpacity(0,false,.5),.25);
 assert.equal(gridTransitionOpacity(0,false,1),1);
 const partial=gridTransitionOpacity(1,true,.5);
 assert.equal(gridTransitionOpacity(partial,false,0),partial);
 assert.equal(gridTransitionOpacity(partial,false,1),1);
});
test('grid can follow the perimeter below the entire curved surface',()=>{
 const radius=2;
 for(const blend of [0,.1,.25,.5,.75,1]){
  const edge=surfacePoint(-Math.PI/2,0,radius,blend).y;
  for(const lat of [-Math.PI/2,-1,0,1,Math.PI/2])for(const lon of [-2,0,2])assert.ok(surfacePoint(lat,lon,radius,blend).y>=edge-1e-12);
 }
 near(surfacePoint(-Math.PI/2,0,radius,.5).y,-1.6366197723675806);
 near(surfacePoint(-Math.PI/2,0,radius,1).y,-radius);
});
