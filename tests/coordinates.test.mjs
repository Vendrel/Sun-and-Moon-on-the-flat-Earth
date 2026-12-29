import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseCoordinate,parseCoordinatePair} from '../src/coordinates.mjs';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} vs ${b}`);
test('decimal coordinates and common separators',()=>{
 for(const text of ['46.9075, 19.6916667','46.9075 19.6916667','46,9075; 19,6916667','46,9075 19,6916667']){const p=parseCoordinatePair(text);assert.ok(p,text);near(p.lat,46.9075);near(p.lon,19.6916667)}
 assert.deepEqual(parseCoordinatePair('-33.5, -70.25'),{lat:-33.5,lon:-70.25});
});
test('degrees minutes seconds with directional prefixes and suffixes',()=>{
 for(const text of ['N 46° 54′ 27″, E 19° 41′ 30″','É 46° 54′ 27″, K 19° 41′ 30″','é. sz. 46° 54′ 27″, k. h. 19° 41′ 30″','46°54′27″N, 19°41′30″E','46° 54\' 27" N 19° 41\' 30" E']){const p=parseCoordinatePair(text);assert.ok(p,text);near(p.lat,46+54/60+27/3600);near(p.lon,19+41/60+30/3600)}
 near(parseCoordinate('d. sz. 33° 30′ 0″','lat'),-33.5);near(parseCoordinate('ny. h. 19° 30′','lon'),-19.5);
});
test('reject invalid, contradictory and ambiguous input',()=>{
 for(const [text,axis] of [['90.1','lat'],['19W','lat'],['47° 61′ N','lat'],['-47N','lat'],['+47S','lat'],['47.5° 3′ N','lat'],['1--2','lat']])assert.equal(parseCoordinate(text,axis),null,text);
 assert.equal(parseCoordinatePair('12, 999'),null);assert.equal(parseCoordinatePair('46 54 19'),null);
});
