// Normalize Hungarian geographic abbreviations before recognizing hemispheres.
function normalize(input){
 return input.trim().toUpperCase().replace(/−/g,'-')
  .replace(/É\s*\.\s*SZ\s*\.?/g,'É')
  .replace(/D\s*\.\s*SZ\s*\.?/g,'D')
  .replace(/NY\s*\.\s*H\s*\.?/g,'NY')
  .replace(/K\s*\.\s*H\s*\.?/g,'K');
}
const directions={N:['lat',1],S:['lat',-1],É:['lat',1],D:['lat',-1],E:['lon',1],W:['lon',-1],K:['lon',1],NY:['lon',-1]};
export function parseCoordinate(input,axis){
 if(!['lat','lon'].includes(axis))return null;
 let text=normalize(input);if(!text)return null;
 const marker=text.match(/NY|[NESWÉKD]/g)||[];if(marker.length>1)return null;
 let sign=null;
 if(marker.length){const dir=marker[0];if(directions[dir][0]!==axis)return null;sign=directions[dir][1];text=text.replace(dir,'').trim()}
 text=text.replace(/,/g,'.');
 if(/[^\d.+\-°º'′"″:\s]/.test(text))return null;
 // A sign is permitted only on degrees. Fractions must be the final component.
 const matches=[...text.matchAll(/[+-]?\d+(?:\.\d+)?/g)];if(!matches.length||matches.length>3)return null;
 const parts=matches.map(m=>m[0]);
 if(parts.slice(1).some(x=>/^[+-]/.test(x))||parts.slice(0,-1).some(x=>x.includes('.')))return null;
 let rest=text;for(const m of matches)rest=rest.replace(m[0],'');if(/[.+-]/.test(rest))return null;
 const nums=parts.map(Number);if(nums.slice(1).some(n=>n>=60))return null;
 const first=parts[0],negative=first.startsWith('-'),positive=first.startsWith('+');
 if(sign!==null&&((negative&&sign>0)||(positive&&sign<0)))return null;
 const result=(sign??(negative?-1:1))*(Math.abs(nums[0])+(nums[1]??0)/60+(nums[2]??0)/3600);
 return Math.abs(result)<=(axis==='lat'?90:180)?result:null;
}
export function parseCoordinatePair(input){
 const text=normalize(input);if(!text)return null;
 // Decimal pairs have unambiguous separators. A comma between integers means
 // two coordinates; decimal commas can be separated by whitespace or semicolon.
 for(const pattern of [
  /^\s*([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)\s*$/,
  /^\s*([+-]?\d+(?:[.,]\d+)?)\s+([+-]?\d+(?:[.,]\d+)?)\s*$/
 ]){const m=text.match(pattern);if(m){const lat=parseCoordinate(m[1],'lat'),lon=parseCoordinate(m[2],'lon');return lat===null||lon===null?null:{lat,lon}}}
 // Try boundaries rather than assuming direction markers precede or follow
 // numbers. Reject genuinely ambiguous parses instead of guessing.
 const matches=[];
 for(let i=1;i<text.length;i++){
  if(!/[\s,;]/.test(text[i]))continue;
  const left=text.slice(0,i).trim().replace(/[,;]\s*$/,''),right=text.slice(i+1).trim().replace(/^[,;]\s*/,'');
  if(!left||!right)continue;
  const lat=parseCoordinate(left,'lat'),lon=parseCoordinate(right,'lon');
  if(lat!==null&&lon!==null&&!matches.some(x=>Math.abs(x.lat-lat)<1e-10&&Math.abs(x.lon-lon)<1e-10))matches.push({lat,lon});
 }
 return matches.length===1?matches[0]:null;
}
