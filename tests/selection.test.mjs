import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selectionContains,validSelection} from '../src/selection.mjs';
import {encodePermalink,decodePermalink} from '../src/permalink.mjs';
test('disk selection includes its boundary and handles an empty selection',()=>{
 const s={x:.5,z:-.5,radius:.5};assert.equal(selectionContains(null,100,100),true);assert.equal(selectionContains(s,1,-.5),true);assert.equal(selectionContains(s,1.01,-.5),false);assert.equal(validSelection(s),true);assert.equal(validSelection({...s,radius:-1}),false);assert.equal(validSelection({...s,x:3}),false);assert.equal(validSelection({...s,radius:5}),false);
});
test('selection round trips in flat and globe permalinks and rejects invalid regions',()=>{
 const base={mode:'flat',live:true,time:null,camera:[0,3,5],city:'x',lang:'en',terminator:false,pin:true,panel:true,moonOffset:-75,selection:{x:.5,z:-.25,radius:1}};
 for(const mode of ['flat','globe'])assert.deepEqual(decodePermalink(encodePermalink({...base,mode})),{...base,mode,custom:null});
 const bad=encodePermalink(base).replace('selection=0.5%2C-0.25%2C1','selection=3%2C0%2C1');assert.equal(decodePermalink(bad),null);assert.equal(decodePermalink(encodePermalink(base).replace('selection=0.5%2C-0.25%2C1','selection=%2C%2C')),null);
});
