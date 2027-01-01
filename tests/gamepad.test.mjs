import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readGamepad} from '../src/gamepad.mjs';

test('standard DualSense mapping reads sticks, triggers and the requested buttons',()=>{
 const buttons=Array.from({length:16},()=>({pressed:false,value:0}));
 for(const i of [1,2,10,12,14])buttons[i].pressed=true;
 buttons[6].value=.2;buttons[7].value=.8;
 const state=readGamepad({axes:[1,-1,.1,-.575],buttons});
 assert.equal(state.panX,1);assert.equal(state.panY,-1);assert.equal(state.orbitX,0);assert.ok(Math.abs(state.orbitY+.5)<1e-12);assert.ok(Math.abs(state.zoom-.6)<1e-12);
 for(const key of ['mode','screenshot','reset','now','left'])assert.equal(state[key],true);
 assert.equal(state.hover,false);
 assert.equal(state.right,false);
});
test('L1 directs the left stick to hover and suppresses camera input',()=>{
 const buttons=Array.from({length:16},()=>({pressed:false,value:0}));buttons[4].pressed=true;buttons[7].value=.8;
 const state=readGamepad({axes:[1,-1,1,-1],buttons});
 assert.equal(state.hover,true);assert.equal(state.panX,0);assert.equal(state.panY,0);assert.equal(state.orbitX,0);assert.equal(state.orbitY,0);assert.ok(Math.abs(Math.hypot(state.hoverX,state.hoverY)-1)<1e-12);assert.ok(state.hoverX>0&&state.hoverY<0);
 assert.equal(state.zoom,.8);
 buttons[4].pressed=false;buttons[5].pressed=true;assert.equal(readGamepad({axes:[1,0,0,0],buttons}).hover,false);
});
test('both sticks contribute to hover and opposite inputs cancel',()=>{
 const buttons=Array.from({length:16},()=>({pressed:false,value:0}));buttons[4].pressed=true;
 const right=readGamepad({axes:[0,0,1,0],buttons});assert.equal(right.hoverX,1);
 const cancel=readGamepad({axes:[1,0,-1,0],buttons});assert.equal(cancel.hoverX,0);assert.equal(cancel.hoverY,0);
});
test('gamepad hover cursor moves in pixel space and stays in the viewport',async()=>{
 const {moveGamepadPointer}=await import('../src/gamepad.mjs');
 assert.deepEqual(moveGamepadPointer({x:50,y:50},1,-1,.1,100,100,600),{x:100,y:0});
 assert.deepEqual(moveGamepadPointer({x:20,y:30},.5,0,.1,200,100,600),{x:50,y:30});
 const buttons=Array.from({length:16},()=>({pressed:false,value:0}));buttons[3].pressed=true;assert.equal(readGamepad({buttons,axes:[]}).panel,true);
});
test('unavailable controller input is neutral',()=>{
 const state=readGamepad(null);assert.equal(state.orbitX,0);assert.equal(state.zoom,0);assert.equal(state.hover,false);
});
test('DualSense cross selects the body size action',()=>{
 const buttons=Array.from({length:16},()=>({pressed:false,value:0}));buttons[0].pressed=true;
 assert.equal(readGamepad({axes:[],buttons}).sizeMode,true);
});
