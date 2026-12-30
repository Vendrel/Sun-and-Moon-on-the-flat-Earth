// Exact integral of a first-order velocity envelope, independent of frame rate.
// Velocities and offsets use simulated seconds; dt and time constants use real seconds.
export function advanceTimeMotion(velocity,target,dt,attack,release){
 if(![velocity,target,dt,attack,release].every(Number.isFinite)||dt<0||attack<=0||release<=0)throw new RangeError('Invalid time motion');
 const tau=target===0?release:attack,decay=Math.exp(-dt/tau);
 return {velocity:target+(velocity-target)*decay,delta:target*dt+(velocity-target)*tau*(1-decay)};
}

export function easeTimeTransition(from,to,progress){
 if(![from,to,progress].every(Number.isFinite)||progress<0||progress>1)throw new RangeError('Invalid time transition');
 const eased=progress*progress*(3-2*progress);
 return from+(to-from)*eased;
}

// Linear interpolation in the observer's local Cartesian frame; keeping the
// vector length permits the arrow tip to travel along a straight segment.
export function interpolateDirection(from,to,progress){
 const f=easeTimeTransition(0,1,progress),mix=(a,b)=>a+(b-a)*f;
 const north=mix(from.north,to.north),east=mix(from.east,to.east),up=mix(from.up,to.up),length=Math.hypot(north,east,up);
 return {north,east,up,distanceAU:mix(from.distanceAU,to.distanceAU),altitude:length?Math.asin(Math.max(-1,Math.min(1,up/length)))*180/Math.PI:0,azimuth:length&&Math.hypot(north,east)>1e-10?(Math.atan2(east,north)*180/Math.PI+360)%360:null,from,to,blend:f};
}

export function keyboardTimeOffset(offset,delta,anchor,min,max,held){
 const next=Math.max((min-anchor)/1000,Math.min((max-anchor)/1000,offset+delta));
 return {offset:next,display:held?Math.max(-86400,Math.min(86400,Math.round(next))):0};
}

export function createSkySnapshot(cities,from,to,calculate){
 const records=new Map(),key=city=>`${city.lat}:${city.lon}:${city.heightM??0}`;
 const get=city=>{const k=key(city);if(!records.has(k)){const record={};for(const body of ['solar','moon'])record[body]={from:calculate(body,from,city.lat,city.lon,city.heightM??0),to:calculate(body,to,city.lat,city.lon,city.heightM??0)};records.set(k,record)}return records.get(k)};
 for(const city of cities)if(city)get(city);
 return {get,size:()=>records.size};
}

export function envelopeValue(envelope,now){
 const progress=envelope.end<=envelope.start?1:Math.max(0,Math.min(1,(now-envelope.start)/(envelope.end-envelope.start)));
 return envelope.from+(envelope.to-envelope.from)*progress;
}
export function exponentialEnvelopeValue(envelope,now){
 return envelope.to+(envelope.from-envelope.to)*Math.exp(-Math.max(0,now-envelope.start)/envelope.tau);
}

export function pickSound(files,randomValue,previous=null){
 if(!Array.isArray(files)||!Number.isFinite(randomValue)||randomValue<0||randomValue>=1)throw new RangeError('Invalid sound selection');
 const alternatives=files.filter(file=>file!==previous),choices=alternatives.length?alternatives:files;
 return choices.length?choices[Math.floor(randomValue*choices.length)]:null;
}
