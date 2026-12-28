// Compass points clockwise, with localized cardinal abbreviations.
export function compassPoint(azimuth,cardinals){
 if(azimuth===null||!Number.isFinite(azimuth))return null;
 const [n,e,s,w]=cardinals.split('|');
 const points=[n,n+n+e,n+e,e+n+e,e,e+s+e,s+e,s+s+e,s,s+s+w,s+w,w+s+w,w,w+n+w,n+w,n+n+w];
 return points[Math.floor((((azimuth%360)+360)%360+11.25)/22.5)%16];
}
