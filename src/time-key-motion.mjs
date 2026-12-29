// Exact integral of a first-order velocity envelope, independent of frame rate.
// Velocities and offsets use simulated seconds; dt and time constants use real seconds.
export function advanceTimeMotion(velocity,target,dt,attack,release){
 if(![velocity,target,dt,attack,release].every(Number.isFinite)||dt<0||attack<=0||release<=0)throw new RangeError('Invalid time motion');
 const tau=target===0?release:attack,decay=Math.exp(-dt/tau);
 return {velocity:target+(velocity-target)*decay,delta:target*dt+(velocity-target)*tau*(1-decay)};
}
