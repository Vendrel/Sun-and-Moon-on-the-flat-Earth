import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {direction} from '../src/astronomy/direction.mjs';
function error(v,c){const r=Math.PI/180,dot=v.north*Math.cos(c.alt*r)*Math.cos(c.az*r)+v.east*Math.cos(c.alt*r)*Math.sin(c.az*r)+v.up*Math.sin(c.alt*r);return Math.acos(Math.max(-1,Math.min(1,dot)))/r*3600}
test('Moon directions against independent Skyfield DE421 fixtures',()=>{for(const c of JSON.parse(fs.readFileSync(new URL('./moon-skyfield.json',import.meta.url)))){const v=direction('moon',Date.parse(c.utc),c.lat,c.lon);assert.ok(error(v,c)<5,`${c.name}: ${error(v,c)} arcsec`);}});
test('Moon directions against independent deterministic 80-point Skyfield grid',()=>{for(const c of JSON.parse(fs.readFileSync(new URL('./skyfield-grid.json',import.meta.url)))){const v=direction('moon',Date.parse(c.utc),c.lat,c.lon);assert.ok(error(v,c.moon)<15,`${c.utc}: ${error(v,c.moon)} arcsec`);}});
