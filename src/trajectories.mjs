import {direction} from './astronomy/direction.mjs';
import {project,localDirection} from './projection.mjs';
import {signedSphereDistance,apparentSphereRadius} from './sphere-placement.mjs?v=4';

// Above the horizon use the sphere placement; below it extend symmetrically beneath the disk.
export function trajectory(city,body,instant,radius,steps=1920){
 const origin=project(city.lat*Math.PI/180,city.lon*Math.PI/180,radius),points=[];
 for(let i=0;i<=steps;i++){
  const hours=-24+48*i/steps, v=direction(body,instant+hours*3600000,city.lat,city.lon,city.heightM??0);
  const dir=localDirection(city.lon*Math.PI/180,v.north,v.east,v.up),start={x:origin.x,y:.006,z:origin.z};
  const distance=signedSphereDistance(start,dir,radius/4,radius);
  points.push(distance===null?null:{x:start.x+dir.x*distance,y:start.y+dir.y*distance,z:start.z+dir.z*distance,opacity:Math.min(1,24-Math.abs(hours)),bodyRadius:apparentSphereRadius(distance,v.distanceAU*149597870.7,body==='moon'?1737.4:695700)});
 }
 return points;
}
