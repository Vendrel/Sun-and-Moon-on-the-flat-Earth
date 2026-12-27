import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {direction} from '../src/astronomy/direction.mjs';
const cases=JSON.parse(fs.readFileSync(new URL('./skyfield-range-de440s.json',import.meta.url)));
// UTC/UT1 conventions before 1972 and long-term delta-T estimates differ;
// these intervals therefore need wider bounds than contemporary examples.
test('Sun and Moon against Skyfield DE440s across 1900–2100',()=>{
 for(const c of cases){const year=Number(c.utc.slice(0,4)),limit=year<1960?700:year<2000?160:year<=2053?50:400;
  for(const name of ['sun','moon']){const d=direction(name==='sun'?'solar':'moon',Date.parse(c.utc),c.lat,c.lon),v=c[name],r=Math.PI/180;
   const dot=d.north*Math.cos(v.alt*r)*Math.cos(v.az*r)+d.east*Math.cos(v.alt*r)*Math.sin(v.az*r)+d.up*Math.sin(v.alt*r);
   const error=Math.acos(Math.max(-1,Math.min(1,dot)))/r*3600;
   assert.ok(error<limit,`${name} ${c.utc}: ${error} arcsec, limit ${limit}`);
  }
 }
});
