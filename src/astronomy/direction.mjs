import {Observer,Equator,Horizon} from '../../vendor/astronomy-engine/astronomy.mjs';

// Coordinates are geometric horizontal angles (no atmospheric refraction).
export function direction(body, utcMs, latitude, longitude, heightM = 0) {
  if (!['solar','moon'].includes(body) || !Number.isFinite(utcMs) || !Number.isFinite(latitude) || Math.abs(latitude)>90 || !Number.isFinite(longitude) || Math.abs(longitude)>180 || !Number.isFinite(heightM)) throw new RangeError('Invalid astronomy input');
  const date=new Date(utcMs), observer=new Observer(latitude,longitude,heightM);
  const equatorial=Equator(body==='solar'?'Sun':'Moon',date,observer,true,true);
  const horizontal=Horizon(date,observer,equatorial.ra,equatorial.dec,null);
  const rad=Math.PI/180, alt=horizontal.altitude*rad, az=horizontal.azimuth*rad;
  const horizontalLength=Math.cos(alt);
  return {north:horizontalLength*Math.cos(az),east:horizontalLength*Math.sin(az),up:Math.sin(alt),distanceAU:equatorial.dist,altitude:horizontal.altitude,azimuth:Math.abs(horizontalLength)<1e-10?null:horizontal.azimuth};
}
