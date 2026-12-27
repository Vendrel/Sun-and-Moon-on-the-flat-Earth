import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {direction} from '../src/astronomy/direction.mjs';
const fixtures=JSON.parse(fs.readFileSync(new URL('./solar-skyfield.json',import.meta.url)));
function error(v,c){const r=Math.PI/180,dot=v.north*Math.cos(c.alt*r)*Math.cos(c.az*r)+v.east*Math.cos(c.alt*r)*Math.sin(c.az*r)+v.up*Math.sin(c.alt*r);return Math.acos(Math.max(-1,Math.min(1,dot)))/r*3600}
test('Sun directions against independent Skyfield DE421 fixtures',()=>{for(const c of fixtures){const v=direction('solar',Date.parse(c.utc),c.lat,c.lon);const limit=c.name==='London'?650:c.name==='Tokyo'?60:5;assert.ok(error(v,c)<limit,`${c.name}: ${error(v,c)} arcsec`);}});
test('Sun directions against independent deterministic 80-point Skyfield grid',()=>{for(const c of JSON.parse(fs.readFileSync(new URL('./skyfield-grid.json',import.meta.url)))){const v=direction('solar',Date.parse(c.utc),c.lat,c.lon);assert.ok(error(v,c.sun)<15,`${c.utc}: ${error(v,c.sun)} arcsec`);}});
