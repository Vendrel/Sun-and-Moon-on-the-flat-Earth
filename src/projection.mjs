// North-polar spherical azimuthal equidistant projection; angles in radians.
export function project(lat, lon, radius = 1) {
  if (!Number.isFinite(lat) || Math.abs(lat) > Math.PI / 2 || !Number.isFinite(lon) || !(radius > 0)) throw new RangeError('Invalid projection input');
  const rho = radius * (Math.PI / 2 - lat) / Math.PI;
  return {x: -rho * Math.sin(lon), z: -rho * Math.cos(lon)};
}
export function unproject(x, z, radius = 1) {
  const rho = Math.hypot(x, z);
  if (!Number.isFinite(rho) || !(radius > 0) || rho > radius) return null;
  return {lat: Math.PI / 2 - Math.PI * rho / radius, lon: rho === 0 ? 0 : Math.atan2(-x, -z)};
}
export function localDirection(lon, north, east, up) {
  return {x: Math.sin(lon) * north - Math.cos(lon) * east, y: up, z: Math.cos(lon) * north + Math.sin(lon) * east};
}
