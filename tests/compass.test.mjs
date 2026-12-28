import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compassPoint} from '../src/compass.mjs';
import {languages} from '../src/i18n.mjs';
test('compass uses nearest 16-point direction and wraps around north',async()=>{
 assert.equal(compassPoint(0,'É|K|D|Ny'),'É');assert.equal(compassPoint(22.5,'É|K|D|Ny'),'ÉÉK');assert.equal(compassPoint(67.5,'N|E|S|W'),'ENE');assert.equal(compassPoint(348.75,'N|E|S|W'),'N');assert.equal(compassPoint(-22.5,'N|E|S|W'),'NNW');assert.equal(compassPoint(null,'N|E|S|W'),null);
 for(const code of languages){const d=(await import(`../locales/${code}.js`)).dictionary;assert.equal(d['Compass cardinals'].split('|').length,4,code);for(let n=0;n<16;n++)assert.ok(compassPoint(n*22.5,d['Compass cardinals']))}
});
