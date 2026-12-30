import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advanceTimeMotion} from '../src/time-key-motion.mjs';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('attack accelerates smoothly in either direction and is frame-rate independent',()=>{
 const step=(v,t,dt)=>advanceTimeMotion(v,t,dt,.3,.65),target=21600;
 const full=step(0,target,1),a=step(0,target,.4),b=step(a.velocity,target,.6);
 near(full.velocity,b.velocity);near(full.delta,a.delta+b.delta);assert.ok(full.velocity>0&&full.velocity<target);assert.ok(full.delta>0&&full.delta<target);
 const negative=step(0,-target,1);near(negative.delta,-full.delta);near(negative.velocity,-full.velocity);
});
test('release continues moving and decays independently of key repeat',()=>{
 const a=advanceTimeMotion(20000,0,.2,.3,.65),b=advanceTimeMotion(a.velocity,0,.8,.3,.65),full=advanceTimeMotion(20000,0,1,.3,.65);
 assert.ok(a.delta>0&&a.velocity>0&&a.velocity<20000);near(a.delta+b.delta,full.delta);near(b.velocity,full.velocity);
 const reverse=advanceTimeMotion(1000,-21600,.3,.3,.65);assert.ok(reverse.velocity<0);
 assert.throws(()=>advanceTimeMotion(1,0,-1,.3,.65));
});
test('now transition uses smooth, symmetric easing',async()=>{
 const {easeTimeTransition}=await import('../src/time-key-motion.mjs');
 near(easeTimeTransition(100,300,0),100);near(easeTimeTransition(100,300,.5),200);near(easeTimeTransition(100,300,1),300);
 assert.ok(easeTimeTransition(100,300,.1)<120);assert.ok(easeTimeTransition(100,300,.9)>280);
 assert.throws(()=>easeTimeTransition(0,1,1.1));
});
test('sound selection supports multiple and empty sound lists',async()=>{
 const {pickSound}=await import('../src/time-key-motion.mjs');
 assert.equal(pickSound(['one'],.999),'one');assert.equal(pickSound(['one','two','three'],0),'one');assert.equal(pickSound(['one','two','three'],.4),'two');assert.equal(pickSound(['one','two','three'],.999),'three');assert.equal(pickSound([],.5),null);assert.throws(()=>pickSound(['one'],1));
});
test('mode sound avoids the previously played file when an alternative exists',async()=>{
 const {pickSound}=await import('../src/time-key-motion.mjs');
 for(const random of [0,.3,.7,.999])assert.notEqual(pickSound(['one','two','one','three'],random,'one'),'one');
 assert.equal(pickSound(['one','one'],.5,'one'),'one');
 assert.equal(pickSound(['one','two'],0,'missing'),'one');
});
test('keyboard offset keeps advancing after the slider reaches either edge',async()=>{
 const {keyboardTimeOffset}=await import('../src/time-key-motion.mjs');
 const right=keyboardTimeOffset(86400,10000,0,-1e9,1e9,true);assert.equal(right.offset,96400);assert.equal(right.display,86400);
 const left=keyboardTimeOffset(-86400,-10000,0,-1e9,1e9,true);assert.equal(left.offset,-96400);assert.equal(left.display,-86400);
 const released=keyboardTimeOffset(right.offset,100,0,-1e9,1e9,false);assert.equal(released.offset,96500);assert.equal(released.display,0);
 assert.equal(keyboardTimeOffset(999999,100,0,-1e9,1e9,true).offset,1e6);
});
test('spatial return interpolates vectors in a straight line with ease',async()=>{
 const {interpolateDirection}=await import('../src/time-key-motion.mjs');
 const from={north:1,east:0,up:0,distanceAU:1},to={north:0,east:1,up:0,distanceAU:2};
 const mid=interpolateDirection(from,to,.5);near(mid.north,.5);near(mid.east,.5);near(mid.distanceAU,1.5);near(mid.azimuth,45);
 near(interpolateDirection(from,to,.1).east,.028);near(interpolateDirection(from,to,1).east,1);
});
test('spatial return captures both bodies at fixed source and destination times',async()=>{
 const {createSkySnapshot}=await import('../src/time-key-motion.mjs');
 const calls=[],calculate=(body,time,lat,lon,height)=>{calls.push({body,time,lat,lon,height});return {body,time}};
 const a={lat:47,lon:19},b={lat:1,lon:2,heightM:25},snapshot=createSkySnapshot([a,b],100,200,calculate);
 assert.equal(calls.length,8);assert.equal(snapshot.size(),2);
 assert.equal(snapshot.get(a).solar.from.time,100);assert.equal(snapshot.get(a).solar.to.time,200);assert.equal(snapshot.get(a).moon.to.time,200);
 snapshot.get(a);assert.equal(calls.length,8);
 const later=snapshot.get({lat:3,lon:4});assert.equal(later.moon.to.time,200);assert.equal(calls.length,12);
});
test('interrupted audio ramps resume at the current gain',async()=>{
 const {envelopeValue}=await import('../src/time-key-motion.mjs');
 const fadeIn={from:0,to:1,start:1,end:1.2};near(envelopeValue(fadeIn,1.05),.25);
 const fadeOut={from:envelopeValue(fadeIn,1.05),to:0,start:1.05,end:1.25};near(envelopeValue(fadeOut,1.15),.125);
 const resumed={from:envelopeValue(fadeOut,1.15),to:1,start:1.15,end:1.35};near(envelopeValue(resumed,1.15),.125);near(envelopeValue(resumed,1.35),1);
});
test('audio envelope follows the same exponential attack and release as time motion',async()=>{
 const {exponentialEnvelopeValue}=await import('../src/time-key-motion.mjs');
 const attack={from:0,to:1,start:0,tau:.3},release={from:1,to:0,start:0,tau:.65};
 near(exponentialEnvelopeValue(attack,.2),advanceTimeMotion(0,1,.2,.3,.65).velocity);
 near(exponentialEnvelopeValue(release,.2),advanceTimeMotion(1,0,.2,.3,.65).velocity);
 const value=exponentialEnvelopeValue(attack,.1),interrupted={from:value,to:0,start:.1,tau:.65};near(exponentialEnvelopeValue(interrupted,.1),value);
});
test('snapshot destination is the actual solar and lunar direction at the captured time',async()=>{
 const {createSkySnapshot,interpolateDirection}=await import('../src/time-key-motion.mjs');
 const {direction}=await import('../src/astronomy/direction.mjs');
 const city={lat:47.4979,lon:19.0402,heightM:100},from=Date.UTC(2020,0,1),to=Date.UTC(2026,5,21,12);
 const snapshot=createSkySnapshot([city],from,to,direction);
 for(const body of ['solar','moon']){
  const pair=snapshot.get(city)[body],actual=direction(body,to,city.lat,city.lon,city.heightM),end=interpolateDirection(pair.from,pair.to,1);
  near(end.north,actual.north);near(end.east,actual.east);near(end.up,actual.up);near(end.distanceAU,actual.distanceAU);
 }
});
