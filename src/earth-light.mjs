// Local north/east/up to Earth-centered axes: X at Greenwich, Y at 90°E, Z north.
export function sunEcef(lat,lon,{north,east,up}) {
 const cp=Math.cos(lat),sp=Math.sin(lat),cl=Math.cos(lon),sl=Math.sin(lon);
 const x=-sp*cl*north-sl*east+cp*cl*up;
 const y=-sp*sl*north+cl*east+cp*sl*up;
 const z=cp*north+sp*up;
 const length=Math.hypot(x,y,z);
 return {x:x/length,y:y/length,z:z/length};
}
