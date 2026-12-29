import {test} from 'node:test';
import assert from 'node:assert/strict';
import {touchTimeOffset,classifyTwoFinger,drawerOpenAfterDrag,tooltipHorizontalPosition} from '../src/touch-gestures.mjs';
test('two-finger time mapping reaches both 24-hour endpoints from asymmetric starts',()=>{
 for(const start of [100,250,500,700,900]){assert.equal(touchTimeOffset(start,start,1000),0);assert.equal(touchTimeOffset(start,100,1000),start===100?0:-86400);assert.equal(touchTimeOffset(start,900,1000),start===900?0:86400)}
 assert.equal(touchTimeOffset(250,575,1000),43200);assert.equal(touchTimeOffset(250,175,1000),-43200);assert.equal(touchTimeOffset(250,0,1000),-86400);assert.throws(()=>touchTimeOffset(1,2,0));
});
test('gesture classification separates coordinated horizontal travel and pinch',()=>{
 const s={centerX:300,centerY:100,distance:120};assert.equal(classifyTwoFinger(s,{centerX:304,centerY:100,distance:122}),null);assert.equal(classifyTwoFinger(s,{centerX:340,centerY:102,distance:123}),'time');assert.equal(classifyTwoFinger(s,{centerX:305,centerY:100,distance:170}),'camera');assert.equal(classifyTwoFinger(s,{centerX:305,centerY:125,distance:120}),'camera');
});
test('drawer drag snaps at halfway and clamps extremes',()=>{
 assert.equal(drawerOpenAfterDrag(true,-49,100),true);assert.equal(drawerOpenAfterDrag(true,-51,100),false);assert.equal(drawerOpenAfterDrag(false,49,100),false);assert.equal(drawerOpenAfterDrag(false,50,100),true);assert.equal(drawerOpenAfterDrag(false,999,100),true);assert.throws(()=>drawerOpenAfterDrag(true,0,0));
});

test('tooltip stays on the selected hand side within viewport bounds',()=>{
 assert.equal(tooltipHorizontalPosition(500,200,1000,'right'),285);
 assert.equal(tooltipHorizontalPosition(500,200,1000,'left'),515);
 assert.equal(tooltipHorizontalPosition(500,200,1000,undefined),515);
 assert.equal(tooltipHorizontalPosition(500,200,1000,'right',90),210);
 assert.equal(tooltipHorizontalPosition(500,200,1000,'left',90),590);
 assert.equal(tooltipHorizontalPosition(50,200,1000,'right'),4);
 assert.equal(tooltipHorizontalPosition(950,200,1000,'left'),796);
});
test('only a right-side mouse exit closes a hover-open drawer',async()=>{
 const {shouldCloseDrawerOnMouseLeave}=await import('../src/touch-gestures.mjs');
 assert.equal(shouldCloseDrawerOnMouseLeave(-1,390),false);assert.equal(shouldCloseDrawerOnMouseLeave(0,390),false);
 assert.equal(shouldCloseDrawerOnMouseLeave(389,390),false);assert.equal(shouldCloseDrawerOnMouseLeave(390,390),false);
 assert.equal(shouldCloseDrawerOnMouseLeave(391,390),true);assert.throws(()=>shouldCloseDrawerOnMouseLeave(5,0));
});
