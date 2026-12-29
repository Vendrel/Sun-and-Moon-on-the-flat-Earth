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
