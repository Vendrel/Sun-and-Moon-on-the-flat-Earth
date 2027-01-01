import * as THREE from 'three';
import {t,languages,setLanguage,currentLanguage} from './i18n.mjs?v=4';
import {OrbitControls} from '../vendor/three/examples/jsm/controls/OrbitControls.js';
import {encodePermalink,decodePermalink} from './permalink.mjs?v=3';
import {parseCoordinate,parseCoordinatePair} from './coordinates.mjs';
import {compassPoint} from './compass.mjs';
import {project, unproject, unprojectGlobe, localDirection,visibleGlobeHover} from './projection.mjs?v=2';
import {surfacePoint,surfaceDirection,bodyDistance,arrowSize,arrowViewScale,exponentialEase,gridTransitionOpacity} from './morph.mjs?v=3';
import {sunEcef} from './earth-light.mjs';
import {cameraConstraints,clampDiskTarget,globeFitDistance,globeEntryDistance,nextDiskClick,transitionOrbitStep} from './camera-constraints.mjs?v=5';
import {direction as calculateDirection} from './astronomy/direction.mjs';
import {signedSphereDistance,interpolateBodyPosition,apparentSphereRadius} from './sphere-placement.mjs?v=4';
import {trajectory} from './trajectories.mjs?v=2';
import {touchTimeOffset,classifyTwoFinger,drawerOpenAfterDrag,tooltipHorizontalPosition,shouldCloseDrawerOnMouseLeave} from './touch-gestures.mjs?v=2';
import {lunarFrame,solarFrame,projectedLunarFrame} from './moon-orientation.mjs?v=2';
import {selectionContains} from './selection.mjs';
import {advanceTimeMotion,easeTimeTransition,interpolateDirection,keyboardTimeOffset,pickSound,createSkySnapshot,exponentialEnvelopeValue} from './time-key-motion.mjs?v=6';
import {sphereInCameraFrustum,moonLodLevel} from './body-visibility.mjs?v=2';
import {readGamepad,moveGamepadPointer} from './gamepad.mjs?v=6';
import {setupShortcutHelp,updateShortcutHints} from './shortcut-help.mjs?v=5';
const MOON_CALIBRATION_ENABLED=false, DEFAULT_MOON_OFFSET=-75;
// Camera distance multiplier in disk view; globe view always uses 1.
const dollyFlatEarth=0.7;
const invertGamepadRightStickY=true; // true: a jobb stick függőleges iránya fordított.
let realisticBodyAngularSize=false; // A felületen is váltható méretmód.
let bodySizeBlend=0,bodySizeTransition=null;
const bodySizeTransitionMs=1000,bodySizeSoundTracks=[null,null];let bodySizeSoundIndex=0;
// Hold-LOD: maximális kamera–gömbközéppont távolság jelenetegységben.
// A 1k az alap; a nagyobb textúrák csak szükség esetén töltődnek le.
const moonLodDistances=[{level:8,maxDistance:.18},{level:4,maxDistance:.35},{level:2,maxDistance:.7}];
const bodyFrustumMarginDegrees=5; // Biztonsági szögtartalék a képszéleken.
// A/D idővezérlés: szimulált óra/másodperc, felfutás és lecsengés valós másodpercben.
const timeKeyHoursPerSecond=6, timeKeyAttackSeconds=.3, timeKeyReleaseSeconds=.65;
// A Most-hang valószínűsége: 0 = soha, 1 = minden alkalommal.
const nowWhooshProbability=1;
// A módváltási hangok szabadon bővíthetők; a program véletlenszerűen választ.
const modeWhooshFiles=['./woosh-mode-1.mp3','./woosh-mode-2.mp3','./woosh-mode-3.mp3','./woosh-mode-3.mp3','./woosh-mode-4.mp3','./woosh-mode-5.mp3','./woosh-mode-6.mp3','./woosh-mode-7.mp3','./woosh-mode-8.mp3'];
const globeToFlatWhooshDelayMs=2000; // Gömb → korong hang késleltetése milliszekundumban.
const nowWhooshFile='./woosh-1.mp3';
// Touch-hover eltolása felfelé, a képernyőmagasság arányában: 0.05 = 5vh.
const touchHoverOffset=0.10;
// Pályavonalak sugara jelenetegységben, illetve alap-átlátszatlanságuk.
const trajectoryRadius=0.009, trajectoryOpacity=0.5;
const trajectoryResolution=5; // Szorzó a pályagörbefelbontáshoz.
// A rács féloldala a korongsugár szorzata; az opacity a kör szélétől kifelé csökken.
const gridDivisions=25, gridExtentFactor=1.616, gridMaxOpacity=.22, gridMinOpacity=0.02;
const CUSTOM_ID='custom';
const $=id=>document.getElementById(id), rad=Math.PI/180, D=2, arrowLength=D*.20;
const min=Date.UTC(1900,0,1), max=Date.UTC(2100,11,31,23,59,59), clamp=t=>Math.max(min,Math.min(max,t));
let liveTime=true, instant=clamp(Math.floor(Date.now()/1000)*1000), anchor=null, selected=null, cities=[], renderer, scene, camera, controls;
let queuePermalink=()=>{}, setDrawerOpen=()=>{}, resetDrawerHover=()=>{}, permalinkTouching=false, tooltipPosition=null, activeThumb=null, shiftDown=false, moonViewRenderer, moonViewScene, moonViewCamera, moonViewMesh;
let keyMotion=null,nowTransition=null,nowHold=null,lastAudioCue=null,modeWhooshTimer=null,lastModeSound=null;
let timeShiftAudio=null,timeShiftContext=null,timeShiftGain=null,timeShiftStopTimer=null;
let timeShiftActive=false,timeShiftPlaying=false,timeShiftEnvelope={from:0,to:0,start:0,tau:timeKeyAttackSeconds};
let savedFlatView=null, cameraTransition=null, targetTransition=null, selection=null, selectionArmed=false, selectionDrag=null, selectionPreview=null;
let arrows=[], freeArrows, freeCity=null, moonViewCity=null, hoverIsBody=false, cameraInteracting=false, pathKey=null, pathMeshes=[], hover=null, framePending=false, latest=[], moonOffset=DEFAULT_MOON_OFFSET, moonTexture, sunTexture, earthMaterial, rim, morph=0, morphFrom=0, morphTarget=0, morphStart=0, sunProgress=0, sunFrom=0, sunDistanceScale=1, appliedDolly=dollyFlatEarth;
let gamepadArrows=null,gamepadCity=null,gamepadTooltip=null,gamepadTooltipPosition=null;
let diskGrid=null,gridOpacity=1,gridOpacityFrom=1;
const gamepadPaths={key:null,meshes:[]};
const viewport=$('viewport'), tooltip=$('tooltip'), date=$('datetime'), slider=$('offset'),cameraForward=new THREE.Vector3();
const moonTextures={1:null},moonTextureRequests=new Set(),moonTextureFailures=new Set();let ensureMoonTexture=()=>{};
const cameraInverse=new THREE.Quaternion();
const diagnostic=location.hostname==='127.0.0.1' && (location.hash==='#diagnostics'||location.hash.startsWith('#diagnostics&'));
function format(t){return new Date(t).toISOString().slice(0,19)}
function direction(city,body){if(nowTransition?.spatial){const pair=nowTransition.snapshot.get(city)[body];return interpolateDirection(pair.from,pair.to,nowTransition.progress)}return calculateDirection(body,instant,city.lat,city.lon,city.heightM)}

const detailIcons={sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M19.07 4.93l-1.42 1.42M6.35 17.65l-1.42 1.42"/>',moon:'<path d="M19.3 15.2A8.4 8.4 0 0 1 8.8 4.7 8.5 8.5 0 1 0 19.3 15.2Z"/>',azimuth:'<circle cx="12" cy="12" r="9"/><path d="M15.8 8.2 14 14l-5.8 1.8L10 10l5.8-1.8Z"/><path d="M12 1v2"/>',altitude:'<path d="M3 19h18M5 16a7 7 0 0 1 14 0M12 17V4m-3 3 3-3 3 3"/>'};
function detailIcon(name){const wrap=document.createElement('span');wrap.className='detail-icon detail-icon-'+name;wrap.setAttribute('aria-hidden','true');wrap.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${detailIcons[name]}</svg>`;return wrap}
function detailRow(name,value,withCompass=false){
 const row=document.createElement('div');row.className='detail-row';row.setAttribute('role','group');row.setAttribute('aria-label',t(name==='sun'?'Sun':'Moon'));const body=detailIcon(name);body.title=t(name==='sun'?'Sun':'Moon');row.append(body);
 for(const [icon,label,number] of [['azimuth','Azimuth',value.azimuth],['altitude','Altitude',value.altitude]]){
  const cell=document.createElement('span');cell.className='detail-value';const angle=number===null?t('undefined'):number.toFixed(1)+'°',compass=icon==='azimuth'?compassPoint(number,t('Compass cardinals')):null;const text=angle+(compass?' '+compass:'');cell.setAttribute('aria-label',`${t(label)}: ${text}`);cell.title=t(label);const display=document.createElement('b');display.textContent=withCompass?text:angle;cell.append(detailIcon(icon));if(!withCompass&&compass){const stack=document.createElement('span');stack.className='detail-angle-stack';const direction=document.createElement('span');direction.className='detail-compass';direction.textContent=compass;stack.append(display,direction);cell.append(stack)}else cell.append(display);row.append(cell);
 }
 if(value.altitude<0){const badge=document.createElement('span');badge.className='detail-below';badge.textContent=t('below horizon');row.append(badge)}return row;
}
function coordinateLabel(city){const [n,e,s,w]=t('Compass cardinals').split('|');return `${Math.abs(city.lat).toFixed(3)}° ${city.lat<0?s:n}, ${Math.abs(city.lon).toFixed(3)}° ${city.lon<0?w:e}`}
function setDetails(city,sun,moon){
 const root=$('city-details');root.replaceChildren();const strong=document.createElement('strong');strong.textContent=city.id===CUSTOM_ID?t('Custom…'):`${city.name} · ${city.country}`;const small=document.createElement('small');small.textContent=coordinateLabel(city);root.append(strong,small,detailRow('sun',sun),detailRow('moon',moon));
}
function setTooltip(city,entries,root=tooltip){
 root.replaceChildren();if(city.id!=='pointer'){const name=document.createElement('strong');name.className='tooltip-location';name.textContent=city.id===CUSTOM_ID?coordinateLabel(city):`${city.name} · ${city.country}`;root.append(name)}
 for(const [name,value] of entries)root.append(detailRow(name,value,true));
}
// The dots are generated in framebuffer pixels, after projection, so they
// cannot merge merely because the camera sees the shaft at a shallow angle.
const dotVertex=`uniform vec2 resolution;uniform float pixelRatio;uniform float shaftLength;varying vec2 startPx;varying vec2 endPx;
void main(){vec4 a=projectionMatrix*modelViewMatrix*vec4(0.,0.,0.,1.);vec4 b=projectionMatrix*modelViewMatrix*vec4(0.,shaftLength,0.,1.);startPx=(a.xy/a.w*.5+.5)*resolution;endPx=(b.xy/b.w*.5+.5)*resolution;vec2 d=endPx-startPx;float l=length(d);vec2 n=l>0.001?vec2(-d.y,d.x)/l:vec2(0.,1.);vec4 clip=mix(a,b,position.y);clip.xy+=n*position.x*2.7*pixelRatio*2.0/resolution*clip.w;gl_Position=clip;}`;
const dotFragment=`uniform vec3 dotColor;uniform float pixelRatio;varying vec2 startPx;varying vec2 endPx;void main(){vec2 d=endPx-startPx;float len=length(d);if(len<.001)discard;vec2 axis=d/len;vec2 p=gl_FragCoord.xy-startPx;float along=dot(p,axis);float side=dot(p,vec2(-axis.y,axis.x));float phase=mod(along,8.0*pixelRatio)-4.0*pixelRatio;if(length(vec2(phase,side))>2.1*pixelRatio)discard;gl_FragColor=vec4(dotColor,1.);\n#include <colorspace_fragment>\n}`;
function makeArrow(body){
 const globe=new THREE.Group(), moonMaterial=new THREE.ShaderMaterial({uniforms:{map:{value:moonTexture},sunDirection:{value:new THREE.Vector3(0,1,0)},viewOpacity:{value:1}},vertexShader:`varying vec2 vUv;varying vec3 worldNormal;void main(){vUv=uv;worldNormal=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform sampler2D map;uniform vec3 sunDirection;uniform float viewOpacity;varying vec2 vUv;varying vec3 worldNormal;void main(){float light=max(dot(normalize(worldNormal),normalize(sunDirection)),0.);vec4 tex=texture2D(map,vUv);gl_FragColor=vec4(tex.rgb*(0.035+0.965*light),tex.a*viewOpacity);\n#include <colorspace_fragment>\n}`}),mesh=new THREE.Mesh(new THREE.SphereGeometry(D*.035,48,32),body==='moon'?moonMaterial:new THREE.MeshBasicMaterial({map:sunTexture,depthTest:true,depthWrite:true}));const outline=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.BackSide,depthTest:true,depthWrite:false}));outline.scale.setScalar(1.13);outline.visible=false;outline.renderOrder=12;outline.raycast=()=>{};globe.add(mesh,outline);globe.visible=false;globe.renderOrder=11;mesh.renderOrder=11;scene.add(globe);
 const g=new THREE.Group(), material=()=>new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false,depthWrite:false});
 const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.009,.009,1,7),material()), head=new THREE.Mesh(new THREE.ConeGeometry(.025,.065,8),material());
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0, 1,0,0,1,1,0,-1,1,0],3));
 const dots=new THREE.Mesh(geometry,new THREE.ShaderMaterial({depthTest:false,depthWrite:false,side:THREE.DoubleSide,uniforms:{resolution:{value:new THREE.Vector2()},pixelRatio:{value:1},shaftLength:{value:arrowLength-.045},dotColor:{value:new THREE.Color()}},vertexShader:dotVertex,fragmentShader:dotFragment}));dots.frustumCulled=false;dots.raycast=()=>{};
 const hit=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,1,7),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthTest:false,depthWrite:false}));
 g.add(shaft,head,dots,hit);g.renderOrder=10;for(const m of g.children)m.renderOrder=10;scene.add(g);return {group:g,shaft,head,dots,hit,globe,mesh,outline};
}
function updateArrow(a,city,v,body,p,frames){
 const d=surfaceDirection(city.lat*rad,city.lon*rad,v.north,v.east,v.up,morph) || localDirection(city.lon*rad,v.north,v.east,v.up),dir=new THREE.Vector3(d.x,d.y,d.z).normalize(),color=city.id===CUSTOM_ID?(body==='solar'?0xff45e8:0x3fefff):(body==='solar'?0xffcf77:0x719bf2);
 const depth=(p.x-camera.position.x)*cameraForward.x+(p.y-camera.position.y)*cameraForward.y+(p.z-camera.position.z)*cameraForward.z,viewScale=arrowViewScale(depth,Math.hypot(4,6.6)*appliedDolly,camera.near);a.group.scale.setScalar(viewScale);a.group.position.set(p.x,p.y+.006*(1-morph),p.z);a.group.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir);const fullLength=arrowSize(arrowLength,morph)*(v.from?Math.hypot(v.north,v.east,v.up):1),length=Math.max(0,fullLength-.045);a.shaft.scale.y=length;a.shaft.position.y=length/2;a.shaft.visible=v.up>=0;a.hit.scale.y=fullLength;a.hit.position.y=fullLength/2;a.head.position.y=Math.max(0,fullLength-.032);a.dots.material.uniforms.shaftLength.value=length;a.shaft.material.color.setHex(color);a.head.material.color.setHex(color);a.shaft.material.depthTest=morph>.5;a.head.material.depthTest=morph>.5;a.dots.material.depthTest=morph>.5;a.dots.visible=v.up<0;a.dots.material.uniforms.dotColor.value.setHex(color);renderer.getDrawingBufferSize(a.dots.material.uniforms.resolution.value);a.dots.material.uniforms.pixelRatio.value=renderer.getPixelRatio();a.group.userData={city,v,body};
 // The sphere center is on the forward ray at the requested world height.
 const flatOrigin=surfacePoint(city.lat*rad,city.lon*rad,D,0),flatVector=localDirection(city.lon*rad,v.north,v.east,v.up),flatDistance=signedSphereDistance({x:flatOrigin.x,y:.006,z:flatOrigin.z},flatVector,D/4,D);
 const bodyBlend=body==='solar'?sunProgress:morph;const distance=bodyDistance(flatDistance,v.distanceAU,D,bodyBlend);
 const endpoint=value=>{const vector=surfaceDirection(city.lat*rad,city.lon*rad,value.north,value.east,value.up,morph),flat=localDirection(city.lon*rad,value.north,value.east,value.up),dist=signedSphereDistance({x:flatOrigin.x,y:.006,z:flatOrigin.z},flat,D/4,D);if(dist===null&&morph===0)return null;return new THREE.Vector3(vector.x,vector.y,vector.z).normalize().multiplyScalar(bodyDistance(dist,value.distanceAU,D,bodyBlend))};
 const fromBody=v.from?endpoint(v.from):null,toBody=v.to?endpoint(v.to):null,transitionBody=v.from?interpolateBodyPosition(fromBody,toBody,v.blend):null;
 const available=v.from?!!transitionBody.position:(flatDistance!==null||morph>0),opacity=transitionBody?.opacity??1,baseRadius=D*.035,bodyRadiusKm=body==='moon'?1737.4:695700,flatSceneDistance=transitionBody?.position?Math.hypot(transitionBody.position.x,transitionBody.position.y,transitionBody.position.z):(flatDistance??0),realFlat=apparentSphereRadius(flatSceneDistance,v.distanceAU*149597870.7,bodyRadiusKm),flatRadius=baseRadius+(realFlat-baseRadius)*bodySizeBlend,oldGlobe=baseRadius*((body==='moon'?.2725:109.1)/.035),realGlobe=D*bodyRadiusKm/6378.137,globeRadius=oldGlobe+(realGlobe-oldGlobe)*bodySizeBlend,bodyScale=(flatRadius+(globeRadius-flatRadius)*bodyBlend)/baseRadius;a.globe.scale.setScalar(bodyScale);a.outline.visible=hover?.city?.id===city.id;
 a.mesh.material.transparent=opacity<1;a.mesh.material.depthWrite=opacity>=1;if(body==='moon')a.mesh.material.uniforms.viewOpacity.value=opacity;else a.mesh.material.opacity=opacity;a.outline.material.transparent=opacity<1;a.outline.material.opacity=opacity;
 let inFrustum=false,lod=null,requestedLod=null;
 if(available){a.globe.position.copy(a.group.position);if(v.from)a.globe.position.add(new THREE.Vector3(transitionBody.position.x,transitionBody.position.y,transitionBody.position.z));else a.globe.position.addScaledVector(dir,distance);a.globe.userData={city,v,body};const relative=a.globe.position.clone().sub(camera.position).applyQuaternion(cameraInverse),sphereRadius=D*.035*bodyScale*1.13;
  inFrustum=sphereInCameraFrustum({x:relative.x,y:relative.y,z:-relative.z},sphereRadius,{fov:camera.fov,aspect:camera.aspect,near:camera.near,far:camera.far,margin:bodyFrustumMarginDegrees});
  if(inFrustum){const frame=projectedLunarFrame(frames[body],instant,city,morph);if(v.from){const old=projectedLunarFrame(frames.previous[body],nowTransition.from,city,morph);frame.quaternion.slerpQuaternions(old.quaternion,frame.quaternion.clone(),v.blend);frame.light.lerpVectors(old.light,frame.light.clone(),v.blend).normalize()}a.globe.quaternion.copy(frame.quaternion);if(body==='moon'){a.mesh.rotation.y=moonOffset*rad;a.mesh.material.uniforms.sunDirection.value.copy(frame.light);requestedLod=moonLodLevel(a.globe.position.distanceTo(camera.position),morph,moonLodDistances,renderer.capabilities.maxTextureSize,!!cameraTransition||morph!==morphTarget);ensureMoonTexture(requestedLod);lod=[8,4,2,1].find(level=>level<=requestedLod&&moonTextures[level]);a.mesh.material.uniforms.map.value=moonTextures[lod];}}
 }
 a.globe.visible=available&&inFrustum&&opacity>0;
 const screen=a.globe.visible&&diagnostic?a.globe.position.clone().project(camera):null;
 return {visible:a.globe.visible,available,inFrustum,lod,requestedLod,textured:body==='solar'?a.mesh.material.map===sunTexture:!!a.mesh.material.uniforms.map.value,depthTest:a.mesh.material.depthTest,depthWrite:a.mesh.material.depthWrite,orientation:a.globe.quaternion.toArray(),worldPosition:available?a.globe.position.toArray():null,arrowLength:fullLength*viewScale,arrowScale:viewScale,cameraDepth:depth,outlined:a.globe.visible&&a.outline.visible,distance,position:a.globe.visible?a.globe.position.toArray():null,screen:screen?{x:(screen.x+1)*viewport.clientWidth/2,y:(1-screen.y)*viewport.clientHeight/2,z:screen.z}:null};
}

function updatePaths(city,gamepad=false){
 const key=city?`${city.id}:${city.lat}:${city.lon}:${instant}`:null;
 const oldKey=gamepad?gamepadPaths.key:pathKey;if(key===oldKey){for(const mesh of (gamepad?gamepadPaths.meshes:pathMeshes))mesh.material.uniforms.sizeBlend.value=bodySizeBlend;return}if(gamepad)gamepadPaths.key=key;else pathKey=key;
 const meshes=gamepad?gamepadPaths.meshes:pathMeshes;for(const mesh of meshes){scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose()}meshes.length=0;
 if(!city)return;
 for(const [body,color] of [['solar',0xffcf77],['moon',0x719bf2]]){
  const points=trajectory(city,body,instant,D,192*trajectoryResolution),positions=[],realPositions=[],alphas=[],sides=6,radius=trajectoryRadius;
  for(let i=0;i<points.length-1;i++){
   const a=points[i],b=points[i+1];if(!a||!b)continue;
   const av=new THREE.Vector3(a.x,a.y,a.z),bv=new THREE.Vector3(b.x,b.y,b.z),axis=bv.clone().sub(av);if(axis.lengthSq()<1e-14)continue;axis.normalize();
   const u=new THREE.Vector3(0,1,0);if(Math.abs(axis.dot(u))>.9)u.set(1,0,0);u.cross(axis).normalize();const v=axis.clone().cross(u);
   const vertex=(p,angle,sample)=>{const axis=u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v,Math.sin(angle)),q=p.clone().addScaledVector(axis,radius),real=p.clone().addScaledVector(axis,radius*sample.bodyRadius/(D*.035));positions.push(q.x,q.y,q.z);realPositions.push(real.x,real.y,real.z);alphas.push(sample.opacity*trajectoryOpacity)};
   for(let j=0;j<sides;j++){const x=j*2*Math.PI/sides,y=(j+1)*2*Math.PI/sides;vertex(av,x,a);vertex(bv,x,b);vertex(bv,y,b);vertex(av,x,a);vertex(bv,y,b);vertex(av,y,a)}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('realPosition',new THREE.Float32BufferAttribute(realPositions,3));geo.setAttribute('alpha',new THREE.Float32BufferAttribute(alphas,1));
  const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{color:{value:new THREE.Color(color)},sizeBlend:{value:bodySizeBlend}},vertexShader:'attribute float alpha;attribute vec3 realPosition;uniform float sizeBlend;varying float opacity;void main(){opacity=alpha;gl_Position=projectionMatrix*modelViewMatrix*vec4(mix(position,realPosition,sizeBlend),1.);}',fragmentShader:'uniform vec3 color;varying float opacity;void main(){gl_FragColor=vec4(color,opacity);}' });
  const mesh=new THREE.Mesh(geo,material);mesh.raycast=()=>{};scene.add(mesh);meshes.push(mesh);
 }
}

function cityBehindGlobe(city){
 if(!city||morph!==1)return false;
 const p=surfacePoint(city.lat*rad,city.lon*rad,D,1),point=new THREE.Vector3(p.x,p.y,p.z);
 return point.dot(camera.position.clone().sub(point))<=0;
}
function renderMoonView(city,frame){
 const box=$('moon-view');box.hidden=!shiftDown||!city||!!selectionDrag?.down;
 if(box.hidden)return;
 if(!moonViewRenderer){
  moonViewRenderer=new THREE.WebGLRenderer({antialias:true,alpha:false});moonViewRenderer.setPixelRatio(Math.min(devicePixelRatio,2));moonViewRenderer.setSize(180,180,false);moonViewRenderer.outputColorSpace=THREE.SRGBColorSpace;box.append(moonViewRenderer.domElement);
  moonViewScene=new THREE.Scene();moonViewScene.background=new THREE.Color(0x02050a);moonViewCamera=new THREE.OrthographicCamera(-1.25,1.25,1.25,-1.25,.01,20);
  moonViewMesh=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),freeArrows.moon.mesh.material.clone());moonViewMesh.material.transparent=true;moonViewMesh.material.uniforms.map.value=moonTextures[1];moonViewScene.add(moonViewMesh);
 }
 const lunar=projectedLunarFrame(frame,instant,city,morph),v=(city===freeCity&&morph===0?freeArrows.moon.group.userData.v:latest.find(item=>item.id===city.id)?.moon)??direction(city,'moon'),d=surfaceDirection(city.lat*rad,city.lon*rad,v.north,v.east,v.up,morph);
 moonViewMesh.quaternion.copy(lunar.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),moonOffset*rad));moonViewMesh.material.uniforms.sunDirection.value.copy(lunar.light);moonViewMesh.material.uniforms.viewOpacity.value=v.up<0?0.5:1;
 const dir=new THREE.Vector3(d.x,d.y,d.z);moonViewCamera.position.copy(dir).multiplyScalar(-4);const localUp=surfaceDirection(city.lat*rad,city.lon*rad,0,0,1,morph);moonViewCamera.up.set(localUp.x,localUp.y,localUp.z);if(Math.abs(moonViewCamera.up.dot(dir))>.9999){const north=surfaceDirection(city.lat*rad,city.lon*rad,1,0,0,morph);moonViewCamera.up.set(north.x,north.y,north.z)}moonViewCamera.lookAt(0,0,0);moonViewRenderer.render(moonViewScene,moonViewCamera);
}
function refresh(){
 framePending=false;
 if(bodySizeTransition){const f=Math.min(1,(performance.now()-bodySizeTransition.start)/bodySizeTransitionMs);bodySizeBlend=easeTimeTransition(bodySizeTransition.from,bodySizeTransition.to,f);if(f===1)bodySizeTransition=null;else schedule()}
 if(nowTransition){const f=Math.max(0,Math.min(1,(performance.now()-nowTransition.start)/1000));if(nowTransition.spatial){nowTransition.progress=f;instant=nowTransition.to}else instant=clamp(Math.round(easeTimeTransition(nowTransition.from,nowTransition.to,f)/1000)*1000);if(f===1){nowTransition=null;setLiveTime(true);syncLiveTime();queuePermalink()}else schedule()}
 date.value=format(instant); latest=[];
 if(morph!==morphTarget||cameraTransition){
  const f=Math.min(1,(performance.now()-morphStart)/3000),ease=f*f*(3-2*f);
  morph=morphFrom+(morphTarget-morphFrom)*ease;sunProgress=sunFrom+(morphTarget-sunFrom)*exponentialEase(f,sunDistanceScale,morphTarget===1);gridOpacity=gridTransitionOpacity(gridOpacityFrom,morphTarget===1,f);
  if(cameraTransition){const {fromTarget,toTarget,fromSphere,toSphere}=cameraTransition,current=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)),next=transitionOrbitStep(current,fromSphere,toSphere,cameraTransition.lastEase,ease);controls.target.lerpVectors(fromTarget,toTarget,ease);camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(new THREE.Spherical(next.radius,Math.max(controls.minPolarAngle,Math.min(cameraConstraints(morph).maxPolarAngle,next.phi)),next.theta)));cameraTransition.lastEase=ease;}
  if(f===1){morph=morphTarget;sunProgress=morphTarget;cameraTransition=null;controls.enabled=true}else schedule();
 }
 if(targetTransition&&!cameraTransition){
  const f=Math.min(1,(performance.now()-targetTransition.start)/250),ease=f*f*(3-2*f);
  controls.target.lerpVectors(targetTransition.from,targetTransition.to,ease);const {fromSphere,toSphere}=targetTransition,theta=fromSphere.theta+Math.atan2(Math.sin(toSphere.theta-fromSphere.theta),Math.cos(toSphere.theta-fromSphere.theta))*ease;camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(new THREE.Spherical(fromSphere.radius+(toSphere.radius-fromSphere.radius)*ease,fromSphere.phi+(toSphere.phi-fromSphere.phi)*ease,theta))); 
  if(f===1){targetTransition=null;queuePermalink()}else schedule();
 }
 appliedDolly=dollyFlatEarth+(1-dollyFlatEarth)*morph;controls.minDistance=.3+(3-.3)*morph;controls.maxDistance=Math.max(13,globeFitDistance(D,camera.fov,camera.aspect)*1.05);earthMaterial.uniforms.morph.value=morph;diskGrid.material.uniforms.visibility.value=gridOpacity;diskGrid.position.y=surfacePoint(-Math.PI/2,0,D,morph).y;diskGrid.visible=gridOpacity>0;const cameraLimit=cameraConstraints(morph);controls.maxPolarAngle=cameraLimit.maxPolarAngle;if(camera.far!==cameraLimit.far){camera.far=cameraLimit.far;camera.updateProjectionMatrix();}controls.update();camera.getWorldDirection(cameraForward);cameraInverse.copy(camera.quaternion).invert();rim.visible=morph<0.001;if(diagnostic)camera.updateMatrixWorld();
 const frames=nowTransition?.spatial?nowTransition.frames:{moon:lunarFrame(instant),solar:solarFrame(instant)},moonFrame=frames.moon;const reference=cities[0], refSun=direction(reference,'solar'),refMoon=direction(reference,'moon'),sunGlobal=sunEcef(reference.lat*rad,reference.lon*rad,Math.hypot(refSun.north,refSun.east,refSun.up)<1e-10?refSun.to:refSun);earthMaterial.uniforms.sunEcef.value.set(sunGlobal.x,sunGlobal.y,sunGlobal.z);
 for(const [id,v,label] of [['sky-sun',refSun,t('Sun')],['sky-moon',refMoon,t('Moon')]]){const el=$(id);el.hidden=morph<0.98;if(!el.hidden){const lat=reference.lat*rad,lon=reference.lon*rad,p=surfacePoint(lat,lon,D,1),d=surfaceDirection(lat,lon,v.north,v.east,v.up,1),u=new THREE.Vector3(p.x+d.x*v.distanceAU*149597870.7/6378.137*D,p.y+d.y*v.distanceAU*149597870.7/6378.137*D,p.z+d.z*v.distanceAU*149597870.7/6378.137*D).normalize().multiplyScalar(D*1.6).project(camera);const bounds=viewport.getBoundingClientRect();el.hidden=u.z>1;const sx=Math.max(-.94,Math.min(.86,u.x)),sy=Math.max(-.9,Math.min(.9,u.y));el.style.left=(bounds.left+(sx+1)*bounds.width/2)+'px';el.style.top=(bounds.top+(1-sy)*bounds.height/2)+'px';el.textContent=(id==='sky-sun'?'☀ ':'☾ ')+label+' · '+(id==='sky-moon'?Math.round(v.distanceAU*149597870.7).toLocaleString()+' km':v.distanceAU.toFixed(5)+' AU');}}
 for(let i=0;i<cities.length;i++){
  const city=cities[i],sun=direction(city,'solar'),moon=direction(city,'moon'),p=surfacePoint(city.lat*rad,city.lon*rad,D,morph);
  const diskPosition=project(city.lat*rad,city.lon*rad,D),included=selectionContains(selection,diskPosition.x,diskPosition.z);const sunSphere=updateArrow(arrows[i].sun,city,sun,'solar',p,frames),moonSphere=updateArrow(arrows[i].moon,city,moon,'moon',p,frames);for(const a of [arrows[i].sun,arrows[i].moon]){a.group.visible=included;a.globe.visible=a.globe.visible&&included}sunSphere.visible=arrows[i].sun.globe.visible;moonSphere.visible=arrows[i].moon.globe.visible;latest.push({id:city.id,included,position:p,sun,moon,spheres:{sun:sunSphere,moon:moonSphere},style:{sun:{color:city.id===CUSTOM_ID?'#ff45e8':'#ffcf77',pattern:sun.up<0?'screen-dots':'solid'},moon:{color:city.id===CUSTOM_ID?'#3fefff':'#719bf2',pattern:moon.up<0?'screen-dots':'solid'}}});
  if(city.id===selected)setDetails(city,sun,moon);
 }
 const activeCity=morph===0?(hover?.city??freeCity):null;
 if(freeArrows){const show=!!freeCity&&(morph===0||morph===1)&&morph===morphTarget;for(const a of [freeArrows.sun,freeArrows.moon]){a.group.visible=show;if(!show)a.globe.visible=false}if(show){const sun=direction(freeCity,'solar'),moon=direction(freeCity,'moon'),p=surfacePoint(freeCity.lat*rad,freeCity.lon*rad,D,morph);updateArrow(freeArrows.sun,freeCity,sun,'solar',p,frames);updateArrow(freeArrows.moon,freeCity,moon,'moon',p,frames)}}
 if(gamepadArrows){const show=!!gamepadCity&&(morph===0||morph===1)&&morph===morphTarget;for(const a of [gamepadArrows.sun,gamepadArrows.moon]){a.group.visible=show;if(!show)a.globe.visible=false}if(show){const sun=direction(gamepadCity,'solar'),moon=direction(gamepadCity,'moon'),p=surfacePoint(gamepadCity.lat*rad,gamepadCity.lon*rad,D,morph);updateArrow(gamepadArrows.sun,gamepadCity,sun,'solar',p,frames);updateArrow(gamepadArrows.moon,gamepadCity,moon,'moon',p,frames);if(gamepadTooltipPosition){setTooltip(gamepadCity,[['sun',sun],['moon',moon]],gamepadTooltip);gamepadTooltip.hidden=false;gamepadTooltip.style.left=Math.max(4,Math.min(gamepadTooltipPosition.x+15,innerWidth-gamepadTooltip.offsetWidth-4))+'px';gamepadTooltip.style.top=Math.max(4,Math.min(gamepadTooltipPosition.y+15,innerHeight-gamepadTooltip.offsetHeight-4))+'px'}}else gamepadTooltip.hidden=true}
 if(!tooltip.hidden&&tooltipPosition){
  const city=hover?.city??freeCity;if(city){const data=city.id==='pointer'?(morph===0?{sun:freeArrows.sun.group.userData.v,moon:freeArrows.moon.group.userData.v}:{sun:direction(city,'solar'),moon:direction(city,'moon')}):latest.find(item=>item.id===city.id);if(data){const entries=hover?[[hover.body==='solar'?'sun':'moon',hover.body==='solar'?data.sun:data.moon]]:[['sun',data.sun],['moon',data.moon]];setTooltip(city,entries);tooltip.style.left=tooltipHorizontalPosition(tooltipPosition.x,tooltip.offsetWidth,innerWidth,activeThumb?.side,innerHeight*touchHoverOffset*1)+'px';tooltip.style.top=Math.max(4,Math.min(tooltipPosition.y+15,innerHeight-tooltip.offsetHeight-4))+'px'}}
 }
 updatePaths(activeCity);
 updatePaths(morph===0?gamepadCity:null,true);
 renderMoonView(moonViewCity,moonFrame);
 if(diagnostic)$('diagnostics').textContent=JSON.stringify({utc:format(instant)+'Z',liveTime,offset:Number(slider.value),selected,selection:selection?{...selection}:null,selectionArmed,selectionDrawing:!!selectionDrag,hoverId:hover?.city?.id??null,terminator:earthMaterial.uniforms.showTerminator.value,morph,sunProgress,sunDistanceScale,moonOffset,nowTransition:nowTransition?{from:nowTransition.from,to:nowTransition.to,spatial:nowTransition.spatial,progress:nowTransition.progress}:null,nowHold:!!nowHold,audioCue:lastAudioCue,timeKey:keyMotion?{held:[...keyMotion.keys],velocity:keyMotion.velocity,offset:keyMotion.offset}:null,freeCity,freeArrowsVisible:!!freeArrows?.sun.group.visible,gamepadCity,gamepadArrowsVisible:!!gamepadArrows?.sun.group.visible,gamepadPathCount:gamepadPaths.meshes.length,moonLodLoaded:Object.keys(moonTextures).filter(level=>moonTextures[level]).map(Number),cameraInteracting,moonView:{visible:!$('moon-view').hidden,cityId:moonViewCity?.id??null,opacity:!$('moon-view').hidden?moonViewMesh.material.uniforms.viewOpacity.value:null},pathCount:pathMeshes.length,cities:latest,camera:{up:camera.up.toArray(),quaternion:camera.quaternion.toArray(),maxPolarAngle:controls.maxPolarAngle,polarAngle:controls.getPolarAngle(),far:camera.far,distance:camera.position.distanceTo(controls.target),globeFitDistance:globeFitDistance(D,camera.fov,camera.aspect),centeredGlobeFits:morph===1&&controls.target.length()<1e-7&&camera.position.distanceTo(controls.target)>=globeFitDistance(D,camera.fov,camera.aspect),position:camera.position.toArray(),target:controls.target.toArray(),flatView:savedFlatView?{position:savedFlatView.position.toArray(),target:savedFlatView.target.toArray()}:null},status:'ready'});
 renderer.render(scene,camera);
}
function schedule(){if(!framePending){framePending=true;requestAnimationFrame(refresh)}}
function cancelNowTransition(){if(nowTransition){nowTransition=null;schedule()}}
function cancelNowHold(){if(nowHold){clearTimeout(nowHold.timer);nowHold=null}}
function playEffect(file,kind){
 if(!file)return;const entry={kind,file,status:'requested'};if(diagnostic)lastAudioCue=entry;
 try{const sound=new Audio(file);const result=sound.play();if(result&&typeof result.then==='function')result.then(()=>{if(diagnostic){entry.status='playing';schedule()}},()=>{if(diagnostic){entry.status='blocked';schedule()}})}catch{if(diagnostic)entry.status='blocked'}
}
function rampTimeShiftSound(target){
 const now=timeShiftContext.currentTime,gain=timeShiftGain.gain,value=exponentialEnvelopeValue(timeShiftEnvelope,now),tau=target?timeKeyAttackSeconds:timeKeyReleaseSeconds;
 gain.cancelScheduledValues(now);gain.setValueAtTime(value,now);gain.setTargetAtTime(target,now,tau);
 timeShiftEnvelope={from:value,to:target,start:now,tau};
}
function setTimeShiftSound(active){
 try{
  if(active===timeShiftActive)return;
  if(active&&!timeShiftAudio){const AudioContextClass=window.AudioContext||window.webkitAudioContext;if(!AudioContextClass)return;timeShiftContext=new AudioContextClass();timeShiftAudio=new Audio('./time-shift.wav');timeShiftAudio.loop=true;timeShiftGain=timeShiftContext.createGain();timeShiftGain.gain.value=0;timeShiftContext.createMediaElementSource(timeShiftAudio).connect(timeShiftGain).connect(timeShiftContext.destination)}
  if(!timeShiftAudio)return;
  timeShiftActive=active;
  clearTimeout(timeShiftStopTimer);timeShiftStopTimer=null;
  if(active){timeShiftContext.resume().catch(()=>{});if(timeShiftPlaying)rampTimeShiftSound(1);else{const playback=timeShiftAudio.play();Promise.resolve(playback).then(()=>{if(timeShiftActive){if(!timeShiftPlaying){timeShiftPlaying=true;rampTimeShiftSound(1)}}else{timeShiftAudio.pause();timeShiftPlaying=false}},()=>{})}}
  else{rampTimeShiftSound(0);timeShiftStopTimer=setTimeout(()=>{if(!timeShiftActive){timeShiftAudio.pause();timeShiftPlaying=false}timeShiftStopTimer=null},timeKeyReleaseSeconds*Math.log(1000)*1000)}
 }catch{} // A hang hiánya vagy tiltása nem akadályozhatja az idővezérlést.
}
function setLiveTime(enabled){liveTime=enabled;$('now').setAttribute('aria-pressed',String(enabled))}
function setTime(t){if(!Number.isFinite(t))return;setLiveTime(false);instant=clamp(Math.round(t/1000)*1000);schedule()}
function syncLiveTime(){if(!liveTime)return;const now=clamp(Math.floor(Date.now()/1000)*1000);if(now!==instant){instant=now;schedule()}}
function commit(){if(anchor===null)return;anchor=null;slider.value='0';$('offset-label').textContent=`0 ${t('hours')}`;schedule()}
function setMoonOffset(value){moonOffset=((value+180)%360+360)%360-180;$('moon-offset').textContent=`${moonOffset}°`;schedule()}
function resize(){const w=viewport.clientWidth,h=viewport.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);schedule();if(diagnostic)queuePermalink()}

function translateUI(){
 const text=(sel,key)=>{const el=document.querySelector(sel);if(el)el.textContent=t(key)};
 text('.body-size-mode legend','Sun / Moon size');text('[data-size-label="illustrative"]','Illustrative');text('[data-size-label="realistic"]','Realistic');
 text('#texture-day .texture-name','Day texture');text('#texture-night .texture-name','Night texture');for(const level of [1,2,4,8])text(`#texture-moon-${level}k .texture-name`,'Moon texture');for(const level of [1,2,4,8])$(`texture-moon-${level}k`).querySelector('.texture-name').textContent+=` · ${level}k`;text('#texture-sun .texture-name','Sun texture');for(const row of document.querySelectorAll('.texture-row'))row.querySelector('.texture-status-text').textContent=t(row.dataset.state==='done'?'Loaded':row.dataset.state==='error'?'Loading failed':row.dataset.state==='idle'?'Not requested':'Loading');
 text('.moon-view-hint','Hold Shift to view the Moon from the hovered location.');text('.time-control-hint','Hold A or D to move time backward or forward.');text('.shortcut-hint','Hold S for one second to return to the present. Press W to switch views.');text('.eyebrow','Astronomical projection');const h=document.querySelector('h1');h.firstChild.textContent=t('Sun and Moon');h.querySelector('span').textContent=t('on the Earth disk');
 text('.intro','One moment, many horizons. Explore where the Sun and Moon appear from places around the world.');
 document.querySelector('label[for=datetime]').firstChild.textContent=t('DATE AND TIME')+' ';text('#now','Now');text('label[for=offset]','TIME SHIFT');text('.time-label output','hours');$('offset-label').textContent=`${(Number(slider.value)/3600).toFixed(2)} ${t('hours')}`;
 if($('custom-option'))$('custom-option').textContent=t('Custom…');text('#custom-lat-label','Latitude');text('#custom-lon-label','Longitude');text('.hint','Release the slider to keep the selected time and return the handle to the center.');text('label[for=city]','LOCATION');$('city-count').textContent=`${cities.length} ${t('places')}`;
 text('.calibration > span','Moon texture offset');text('#moon-reset','Reset');text('.calibration small','Shift + Left / Right');const legend=document.querySelectorAll('.legend span');legend[0].lastChild.textContent=' '+t('Sun');legend[1].lastChild.textContent=' '+t('Moon');legend[2].textContent=t('Dotted: below horizon');
 text('footer > p:not(.moon-view-hint)','Drag to orbit · scroll to zoom · hover an arrow or sphere for details. Focus the scene and use arrow keys and +/− to control the camera.');text('summary','About the model and sources');const pp=document.querySelectorAll('details p');pp[0].textContent=t('The disk is a north-pole azimuthal equidistant projection. The arrows show local Sun and Moon directions observed on a spherical Earth; their lengths are arbitrary. The projection is not the physical shape of the Earth. The lines do not necessarily meet at one Sun or Moon.');pp[1].textContent=t('Calculation: Astronomy Engine, without atmospheric refraction. Cities: GeoNames, CC BY 4.0. The source of the Earth texture is unverified. Historical UTC conventions and future estimates of Earth rotation increase uncertainty.');
 viewport.setAttribute('aria-label',t('Interactive 3D Earth disk. Use arrow keys and plus or minus.'));slider.setAttribute('aria-label',t('Time offset in seconds'));$('city').setAttribute('aria-label',t('Select location'));$('terminator-toggle').setAttribute('aria-label',t('Terminator lines'));$('terminator-toggle').title=t('Terminator lines');$('language-toggle').setAttribute('aria-label',t('Language'));$('copy-permalink').setAttribute('aria-label',t('Copy link'));$('copy-permalink').title=t('Copy link');$('selection-toggle').setAttribute('aria-label',t('Select region'));$('selection-toggle').title=t('Select region');$('panel-handle').setAttribute('aria-label',t('Toggle control panel'));$('panel-handle').title=t('Toggle control panel');$('panel-pin').setAttribute('aria-label',t('Pin panel open'));document.querySelector('.panel-pin').title=t('Pin panel open');$('language').setAttribute('aria-label',t('Language'));$('moon-left').setAttribute('aria-label',t('Rotate Moon texture left'));$('moon-right').setAttribute('aria-label',t('Rotate Moon texture right'));
 document.documentElement.lang=currentLanguage;document.documentElement.dir=['ar','he','fa','ur'].includes(currentLanguage)?'rtl':'ltr';$('language').options[0].textContent=t('Automatic');document.querySelector('.range-labels').children[0].textContent='−24 '+t('hours');document.querySelector('.range-labels').children[2].textContent='+24 '+t('hours');updateShortcutHints(t);if(renderer)schedule();
}
async function setupLanguage(){const select=$('language'),button=$('language-toggle');const auto=document.createElement('option');auto.value='auto';select.append(auto);for(const code of languages){const o=document.createElement('option');o.value=code;try{o.textContent=new Intl.DisplayNames([code],{type:'language'}).of(code)}catch{o.textContent=code}select.append(o)}select.value='auto';button.addEventListener('click',()=>{select.hidden=!select.hidden;button.setAttribute('aria-expanded',String(!select.hidden));if(!select.hidden)select.focus()});select.addEventListener('change',async()=>{await setLanguage(select.value);translateUI();select.hidden=true;button.setAttribute('aria-expanded','false')});await setLanguage('auto');translateUI()}

function setupPanelDrawer(){
 const drawer=document.querySelector('.panel-drawer'),panel=$('control-panel'),pin=$('panel-pin'),handle=$('panel-handle');
 window.addEventListener('pointermove',ev=>{if(ev.pointerType==='mouse')drawer.classList.toggle('handle-near',ev.clientX<window.innerWidth*.2)},{capture:true});
 window.addEventListener('pointerout',ev=>{if(ev.pointerType==='mouse'&&!ev.relatedTarget)drawer.classList.remove('handle-near')});
 let blockedHover=false,keepOpenAfterLeftExit=false;resetDrawerHover=()=>{blockedHover=false;keepOpenAfterLeftExit=false};
 const setOpen=open=>{drawer.dataset.open=String(open);handle.setAttribute('aria-expanded',String(open));panel.inert=!open};setDrawerOpen=setOpen;
 let drag=null,suppressClick=false;handle.addEventListener('pointerdown',ev=>{if(ev.pointerType!=='touch')return;suppressClick=false;drag={id:ev.pointerId,start:ev.clientX,open:drawer.dataset.open==='true',width:drawer.getBoundingClientRect().width,moved:false};handle.setPointerCapture(ev.pointerId)});handle.addEventListener('pointermove',ev=>{if(!drag||ev.pointerId!==drag.id)return;const delta=ev.clientX-drag.start;if(Math.abs(delta)>5)drag.moved=true;if(!drag.moved)return;drawer.classList.add('is-dragging');const fraction=Math.max(0,Math.min(1,(drag.open?1:0)+delta/drag.width));drawer.style.transform=`translateX(${(fraction-1)*100}%)`});const finishDrag=ev=>{if(!drag||ev.pointerId!==drag.id)return;const state=drag,open=ev.type==='pointercancel'?state.open:drawerOpenAfterDrag(state.open,ev.clientX-state.start,state.width);drag=null;if(!state.moved)return;suppressClick=true;drawer.classList.remove('is-dragging');drawer.style.transform='';if(!open)pin.checked=false;blockedHover=true;setOpen(open)};handle.addEventListener('pointerup',finishDrag);handle.addEventListener('pointercancel',finishDrag);
 pin.addEventListener('change',()=>{if(pin.checked){blockedHover=false;keepOpenAfterLeftExit=false;setOpen(true)}else{blockedHover=true;keepOpenAfterLeftExit=false;setOpen(false);handle.focus({preventScroll:true})}});
 handle.addEventListener('click',()=>{if(suppressClick){suppressClick=false;return}const open=drawer.dataset.open!=='true';if(!open){pin.checked=false;blockedHover=true}else blockedHover=false;setOpen(open)});
 drawer.addEventListener('pointerenter',ev=>{if(ev.pointerType==='mouse'){keepOpenAfterLeftExit=false;if(!blockedHover)setOpen(true)}});
 drawer.addEventListener('pointerleave',ev=>{if(ev.pointerType==='mouse'){blockedHover=false;keepOpenAfterLeftExit=!shouldCloseDrawerOnMouseLeave(ev.clientX,drawer.offsetWidth);if(!keepOpenAfterLeftExit&&!pin.checked&&(!drawer.contains(document.activeElement)||document.activeElement===handle))setOpen(false)}});
 window.addEventListener('pointermove',ev=>{if(ev.pointerType==='mouse'&&keepOpenAfterLeftExit&&shouldCloseDrawerOnMouseLeave(ev.clientX,drawer.offsetWidth)&&!drawer.matches(':hover')){keepOpenAfterLeftExit=false;if(!pin.checked&&(!drawer.contains(document.activeElement)||document.activeElement===handle))setOpen(false)}});
 drawer.addEventListener('focusin',ev=>{if(ev.target!==handle)setOpen(true)});
 drawer.addEventListener('focusout',()=>{queueMicrotask(()=>{if(!pin.checked&&!keepOpenAfterLeftExit&&!drawer.matches(':hover')&&!drawer.contains(document.activeElement))setOpen(false)})});
}

async function start(){
 setupPanelDrawer();
 await setupLanguage();
 setupShortcutHelp(t);
 const data=await fetch('./data/cities.json').then(r=>{if(!r.ok)throw Error(t('The application could not start:'));return r.json()});
 cities=data.cities.filter(c=>Number.isFinite(c.lat)&&Number.isFinite(c.lon)&&Math.abs(c.lat)<90&&Math.abs(c.lon)<=180);if(!cities.length)throw Error('A városlista üres vagy hibás.');
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;viewport.append(renderer.domElement);scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(42,1,.01,100);camera.position.set(0,4.0*dollyFlatEarth,6.6*dollyFlatEarth);camera.up.set(0,1,0);controls=new OrbitControls(camera,renderer.domElement);controls.enablePan=false;controls.minDistance=.3;controls.maxDistance=13;controls.minPolarAngle=.08;controls.maxPolarAngle=1.48;controls.addEventListener('change',()=>{schedule();queuePermalink()});controls.addEventListener('start',()=>{targetTransition=null;cameraInteracting=true;freeCity=null;moonViewCity=null;hover=null;hoverIsBody=false;tooltip.hidden=true;schedule()});controls.addEventListener('end',()=>{cameraInteracting=false;queuePermalink()});
 const textureLoader=new THREE.TextureLoader();let texturePanelTimer=null,initialTexturesLoading=true;
 const updateTexturePanel=()=>{const panel=$('texture-loading'),pending=!!panel.querySelector('.texture-row[data-state="loading"]');panel.setAttribute('aria-busy',String(pending));clearTimeout(texturePanelTimer);if(pending)panel.hidden=false;else if(!initialTexturesLoading)texturePanelTimer=setTimeout(()=>{panel.hidden=true},1000)};
 const setTextureState=(id,state)=>{const row=$(id);row.dataset.state=state;row.querySelector('.texture-status-text').textContent=t(state==='done'?'Loaded':state==='error'?'Loading failed':state==='idle'?'Not requested':'Loading');updateTexturePanel()};
 const loadTexture=(id,url)=>{setTextureState(id,'loading');return textureLoader.loadAsync(url).then(texture=>{setTextureState(id,'done');return texture},error=>{setTextureState(id,'error');throw error})};
 const [texture,nightTexture,moonImage,sunImage]=await Promise.all([loadTexture('texture-day','./earth_bluemarble.jpg'),loadTexture('texture-night','./earth-night-texture.jpg'),loadTexture('texture-moon-1k','./moon-texture-1k.jpg'),loadTexture('texture-sun','./sun-texture.jpg')]);moonTexture=moonTextures[1]=moonImage;sunTexture=sunImage;moonTexture.colorSpace=sunTexture.colorSpace=THREE.SRGBColorSpace;
 ensureMoonTexture=level=>{if(level===1||moonTextures[level]||moonTextureRequests.has(level)||moonTextureFailures.has(level))return;moonTextureRequests.add(level);const id=`texture-moon-${level}k`;setTextureState(id,'loading');textureLoader.loadAsync(`./moon-texture-${level}k.jpg`).then(texture=>{texture.colorSpace=THREE.SRGBColorSpace;moonTextures[level]=texture;moonTextureRequests.delete(level);setTextureState(id,'done');schedule()},error=>{moonTextureRequests.delete(level);moonTextureFailures.add(level);setTextureState(id,'error');console.warn(`Moon ${level}k texture could not be loaded`,error);schedule()})};
 for(const imageTexture of [texture,nightTexture]){if(imageTexture.image.width>renderer.capabilities.maxTextureSize){const limit=renderer.capabilities.maxTextureSize,canvas=document.createElement('canvas');canvas.width=limit;canvas.height=Math.round(limit*imageTexture.image.height/imageTexture.image.width);canvas.getContext('2d').drawImage(imageTexture.image,0,0,canvas.width,canvas.height);imageTexture.image=canvas;imageTexture.needsUpdate=true;}imageTexture.colorSpace=THREE.SRGBColorSpace;imageTexture.wrapS=THREE.RepeatWrapping;imageTexture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());}
 earthMaterial=new THREE.ShaderMaterial({uniforms:{map:{value:texture},nightMap:{value:nightTexture},showTerminator:{value:false},morph:{value:0},sunEcef:{value:new THREE.Vector3(1,0,0)}},vertexShader:`uniform float morph;varying vec2 p;void main(){p=position.xy;float r=length(p)/${D.toFixed(1)};float theta=3.14159265359*morph*r;float scale=1.0+(3.14159265359-1.0)*morph;float sinc=abs(theta)<0.001?1.0-theta*theta/6.0:sin(theta)/theta;float cosc=abs(theta)<0.001?theta/2.0-theta*theta*theta/24.0:2.0*sin(theta/2.0)*sin(theta/2.0)/theta;vec3 curved=vec3(position.xy*scale*sinc,${D.toFixed(1)}*(morph-scale*r*cosc));gl_Position=projectionMatrix*modelViewMatrix*vec4(curved,1.);}`,fragmentShader:`uniform sampler2D map;uniform sampler2D nightMap;uniform bool showTerminator;uniform vec3 sunEcef; varying vec2 p; void main(){float r=length(p)/${D.toFixed(1)};float a=atan(-p.x,p.y);float u=fract((a+3.14159265359)/6.28318530718);float v=1.0-r;vec2 px=dFdx(p),py=dFdy(p);float r2=max(dot(p,p),0.00000001);float rr=max(length(p),0.0001);vec2 gx=vec2((-p.y*px.x+p.x*px.y)/(6.28318530718*r2),-dot(p,px)/(${D.toFixed(1)}*rr));vec2 gy=vec2((-p.y*py.x+p.x*py.y)/(6.28318530718*r2),-dot(p,py)/(${D.toFixed(1)}*rr));vec4 tex=textureGrad(map,vec2(u,v),gx,gy);float latitude=1.57079632679-3.14159265359*r;vec3 normal=vec3(cos(latitude)*cos(a),cos(latitude)*sin(a),sin(latitude));float incidence=dot(normal,normalize(sunEcef));vec4 night=textureGrad(nightMap,vec2(u,v),gx,gy);float dayMask=smoothstep(-0.1045284633,0.1045284633,incidence);vec3 shaded=mix(night.rgb,tex.rgb,dayMask);float width=max(fwidth(incidence),0.00001);float middle=1.0-smoothstep(0.35*width,0.9*width,abs(incidence));float edge1=1.0-smoothstep(0.35*width,0.9*width,abs(incidence-0.1045284633));float edge2=1.0-smoothstep(0.35*width,0.9*width,abs(incidence+0.1045284633));shaded=mix(shaded,vec3(0.65,0.82,0.95),(showTerminator?0.30:0.0)*max(edge1,edge2));shaded=mix(shaded,vec3(0.95,0.98,1.0),(showTerminator?0.50:0.0)*middle);gl_FragColor=vec4(shaded,tex.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`});
 $('shape-toggle').addEventListener('click',()=>{
  if(freeCity){freeCity=null;moonViewCity=null;tooltip.hidden=true}
  clearTimeout(modeWhooshTimer);modeWhooshTimer=null;
  const modeSound=pickSound(modeWhooshFiles,Math.random(),lastModeSound),playModeSound=()=>{if(modeSound)lastModeSound=modeSound;playEffect(modeSound,'mode')};
  if(morphTarget===1&&globeToFlatWhooshDelayMs>0)modeWhooshTimer=setTimeout(()=>{modeWhooshTimer=null;playModeSound()},globeToFlatWhooshDelayMs);
  else playModeSound();
  for(const a of [...arrows,freeArrows,gamepadArrows])if(a)a.moon.mesh.material.uniforms.map.value=moonTextures[1];
  if(selectionDrag)finishSelection();selectionArmed=false;syncSelectionButton();targetTransition=null;const fromTarget=controls.target.clone(),fromPosition=camera.position.clone(),oldTarget=morphTarget;
  if(oldTarget===0&&morph===0)savedFlatView={position:fromPosition.clone(),target:fromTarget.clone()};
  morphFrom=morph;sunFrom=sunProgress;gridOpacityFrom=gridOpacity;sunDistanceScale=direction(cities[0],'solar').distanceAU*149597870.7/6378.137;morphTarget=oldTarget===0?1:0;morphStart=performance.now();
  const fromOffset=fromPosition.clone().sub(fromTarget);let toTarget,toOffset;
  if(morphTarget===1){toTarget=new THREE.Vector3();toOffset=fromOffset.clone().setLength(globeEntryDistance(D,camera.fov,camera.aspect,fromOffset.length(),appliedDolly))}
  else{const flat=savedFlatView??{target:new THREE.Vector3(),position:fromOffset.clone().multiplyScalar(dollyFlatEarth)};toTarget=flat.target.clone();toOffset=flat.position.clone().sub(flat.target)}
  cameraTransition={fromTarget,toTarget,fromSphere:new THREE.Spherical().setFromVector3(fromOffset),toSphere:new THREE.Spherical().setFromVector3(toOffset),lastEase:0};
  $('shape-toggle').setAttribute('aria-pressed',String(morphTarget===1));schedule()
 });
 $('terminator-toggle').addEventListener('click',()=>{const enabled=!earthMaterial.uniforms.showTerminator.value;earthMaterial.uniforms.showTerminator.value=enabled;$('terminator-toggle').setAttribute('aria-pressed',String(enabled));schedule()});
 const verts=[],segments=128,rings=64;for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){const point=(r,a)=>[D*r*Math.sin(a),D*r*Math.cos(a),0],a=i*2*Math.PI/segments,b=(i+1)*2*Math.PI/segments,r=j/rings,q=(j+1)/rings;verts.push(...point(r,a),...point(q,a),...point(q,b),...point(r,a),...point(q,b),...point(r,b))}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.computeVertexNormals();earthMaterial.side=THREE.DoubleSide;const disk=new THREE.Mesh(geo,earthMaterial);disk.frustumCulled=false;disk.rotation.x=-Math.PI/2;scene.add(disk);
 const gridExtent=D*gridExtentFactor,gridVertices=[];for(let i=0;i<=gridDivisions;i++){const c=-gridExtent+2*gridExtent*i/gridDivisions;gridVertices.push(-gridExtent,-.003,c,gridExtent,-.003,c,c,-.003,-gridExtent,c,-.003,gridExtent)}
 const gridGeometry=new THREE.BufferGeometry();gridGeometry.setAttribute('position',new THREE.Float32BufferAttribute(gridVertices,3));
 const gridMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{visibility:{value:1},innerRadius:{value:D},outerRadius:{value:gridExtent},maxOpacity:{value:gridMaxOpacity},minOpacity:{value:gridMinOpacity}},vertexShader:'varying vec2 worldXZ;void main(){worldXZ=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float visibility;uniform float innerRadius;uniform float outerRadius;uniform float maxOpacity;uniform float minOpacity;varying vec2 worldXZ;void main(){float r=length(worldXZ);if(r>outerRadius)discard;float fade=smoothstep(innerRadius,max(innerRadius+0.0001,outerRadius),r);gl_FragColor=vec4(0.1,0.95,1.0,mix(maxOpacity,minOpacity,fade)*visibility);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});diskGrid=new THREE.LineSegments(gridGeometry,gridMaterial);scene.add(diskGrid);
 rim=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({length:256},(_,i)=>new THREE.Vector3(D*Math.sin(i*Math.PI/128),.002,-D*Math.cos(i*Math.PI/128)))),new THREE.LineBasicMaterial({color:0x5ca9bb}));scene.add(rim);
 arrows=cities.map(()=>({sun:makeArrow('solar'),moon:makeArrow('moon')}));freeArrows={sun:makeArrow('solar'),moon:makeArrow('moon')};gamepadArrows={sun:makeArrow('solar'),moon:makeArrow('moon')};for(const pair of [freeArrows,gamepadArrows]){pair.sun.group.visible=false;pair.moon.group.visible=false}gamepadTooltip=tooltip.cloneNode(false);gamepadTooltip.id='gamepad-tooltip';gamepadTooltip.hidden=true;tooltip.parentNode.append(gamepadTooltip);const select=$('city');for(const c of cities){const o=document.createElement('option');o.value=c.id;o.textContent=`${c.name} · ${c.country}`;select.append(o)}const option=document.createElement('option');option.id='custom-option';option.value=CUSTOM_ID;option.textContent=t('Custom…');select.append(option);selected=(cities.find(c=>c.name==='Budapest')||cities[0]).id;select.value=selected;$('city-count').textContent=`${cities.length} ${t('places')}`;
 let custom=null;const latInput=$('custom-lat'),lonInput=$('custom-lon');
 const showCustom=()=>{$('custom-coordinates').hidden=selected!==CUSTOM_ID};
 select.addEventListener('change',()=>{selected=select.value;if(selected===CUSTOM_ID&&!custom){const original=cities.find(c=>c.name==='Budapest')||cities[0];custom={id:CUSTOM_ID,name:'',country:'',lat:original.lat,lon:original.lon,heightM:0};cities.push(custom);arrows.push({sun:makeArrow('solar'),moon:makeArrow('moon')});latInput.value=String(custom.lat);lonInput.value=String(custom.lon)}showCustom();schedule()});
 const formatCoordinate=value=>String(Number(value.toFixed(10)));
 const applyCustom=()=>{const lat=parseCoordinate(latInput.value,'lat'),lon=parseCoordinate(lonInput.value,'lon');latInput.setAttribute('aria-invalid',String(lat===null));lonInput.setAttribute('aria-invalid',String(lon===null));if(lat!==null&&lon!==null&&custom){custom.lat=lat;custom.lon=lon;schedule()}};
 const applyPair=text=>{const pair=parseCoordinatePair(text);if(!pair)return false;latInput.value=formatCoordinate(pair.lat);lonInput.value=formatCoordinate(pair.lon);applyCustom();return true};
 for(const field of [latInput,lonInput]){field.addEventListener('input',applyCustom);field.addEventListener('paste',ev=>{const text=ev.clipboardData?.getData('text');if(text&&applyPair(text))ev.preventDefault()});field.addEventListener('blur',()=>{const value=parseCoordinate(field.value,field===latInput?'lat':'lon');if(value!==null)field.value=formatCoordinate(value);else if(applyPair(field.value))return;applyCustom()})}
 if(MOON_CALIBRATION_ENABLED){$('moon-left').addEventListener('click',()=>setMoonOffset(moonOffset-1));$('moon-right').addEventListener('click',()=>setMoonOffset(moonOffset+1));$('moon-reset').addEventListener('click',()=>setMoonOffset(DEFAULT_MOON_OFFSET));}
 $('moon-calibration').hidden=!MOON_CALIBRATION_ENABLED;setMoonOffset(moonOffset);
 window.addEventListener('keydown',ev=>{if(ev.key==='Shift'&&!shiftDown){shiftDown=true;if(hover&&cityBehindGlobe(hover.city))tooltip.hidden=true;schedule()}});window.addEventListener('keyup',ev=>{if(ev.key==='Shift'){shiftDown=false;if(selectionDrag?.shiftMode)finishSelection();if(hover)tooltip.hidden=false;schedule()}});window.addEventListener('blur',()=>{shiftDown=false;if(selectionDrag)finishSelection();schedule()});
 window.addEventListener('keydown',ev=>{if(!MOON_CALIBRATION_ENABLED||!ev.shiftKey||!['ArrowLeft','ArrowRight'].includes(ev.key)||ev.altKey||ev.ctrlKey||ev.metaKey)return;const tag=document.activeElement?.tagName;if(['INPUT','SELECT','TEXTAREA'].includes(tag)||document.activeElement?.isContentEditable)return;ev.preventDefault();setMoonOffset(moonOffset+(ev.key==='ArrowRight'?1:-1))});
 date.addEventListener('focus',()=>setLiveTime(false));date.addEventListener('change',()=>{const t=Date.parse(date.value+'Z');if(Number.isFinite(t))setTime(t);else date.value=format(instant)});
 setLiveTime(true);setInterval(syncLiveTime,1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncLiveTime()});
 function setBodySizeMode(realistic,animate=true){
  const now=performance.now();if(bodySizeTransition){const f=Math.min(1,(now-bodySizeTransition.start)/bodySizeTransitionMs);bodySizeBlend=easeTimeTransition(bodySizeTransition.from,bodySizeTransition.to,f)}
  const changed=realisticBodyAngularSize!==realistic;realisticBodyAngularSize=realistic;
  document.querySelector(`input[name="body-size-mode"][value="${realistic?'realistic':'illustrative'}"]`).checked=true;
  if(animate&&changed){bodySizeTransition={from:bodySizeBlend,to:realistic?1:0,start:now};try{const index=bodySizeSoundIndex;bodySizeSoundIndex=(index+1)%bodySizeSoundTracks.length;const sound=bodySizeSoundTracks[index]??(bodySizeSoundTracks[index]=new Audio('./illustrative-real.mp3'));sound.currentTime=0;sound.play().catch(()=>{})}catch{}}
  else if(!animate){bodySizeTransition=null;bodySizeBlend=realistic?1:0}
  queuePermalink();schedule();
 }
 for(const radio of document.querySelectorAll('input[name="body-size-mode"]'))radio.addEventListener('change',()=>{if(radio.checked)setBodySizeMode(radio.value==='realistic')});
 // A/D controls the existing centred slider with frame-rate-independent inertia.
 let timeKeyFrame=null;
 function advanceKeys(now){
  if(!keyMotion)return;const state=keyMotion,dt=Math.max(0,(now-state.last)/1000);state.last=now;
  const direction=Number(state.keys.has('d'))-Number(state.keys.has('a')),target=direction*timeKeyHoursPerSecond*3600;
  const next=advanceTimeMotion(state.velocity,target,dt,timeKeyAttackSeconds,timeKeyReleaseSeconds);state.velocity=next.velocity;
  const updated=keyboardTimeOffset(state.offset,next.delta,anchor,min,max,state.keys.size>0);state.offset=updated.offset;if((anchor+state.offset*1000>=max&&state.velocity>0)||(anchor+state.offset*1000<=min&&state.velocity<0))state.velocity=0;
  const value=Math.round(state.offset),display=updated.display;slider.value=String(display);setTime(anchor+value*1000);$('offset-label').textContent=`${display>=0?'+':'−'}${(Math.abs(display)/3600).toFixed(2)} ${t('hours')}`;
 }
 function stopKeys(){if(!keyMotion)return;setTimeShiftSound(false);if(timeKeyFrame!==null)cancelAnimationFrame(timeKeyFrame);timeKeyFrame=null;keyMotion=null;commit();queuePermalink()}
 function returnToNow(){cancelNowHold();stopKeys();commit();cancelNowTransition();const now=Date.now(),spatial=Math.abs(instant-now)>48*3600*1000,from=instant,to=clamp(Math.floor(now/1000)*1000);setLiveTime(false);const transition={from,to,spatial,progress:0};if(spatial){transition.snapshot=createSkySnapshot([...cities,freeCity,moonViewCity],from,to,calculateDirection);transition.frames={moon:lunarFrame(to),solar:solarFrame(to),previous:{moon:lunarFrame(from),solar:solarFrame(from)}}}transition.start=performance.now();nowTransition=transition;if(Math.random()<nowWhooshProbability)playEffect(nowWhooshFile,'now');schedule()}
 $('now').addEventListener('click',returnToNow);
 function runKeys(now){timeKeyFrame=null;if(!keyMotion)return;advanceKeys(now);if(!keyMotion.keys.size&&Math.abs(keyMotion.velocity)<30){stopKeys();return}timeKeyFrame=requestAnimationFrame(runKeys)}
 window.addEventListener('keydown',ev=>{
  const key=ev.key.toLowerCase(),el=ev.target;if(!['a','d'].includes(key)||ev.ctrlKey||ev.altKey||ev.metaKey||ev.shiftKey||el?.isContentEditable||(el!==slider&&el?.closest?.('input,textarea,select,[contenteditable="true"]')))return;
  ev.preventDefault();if(el===slider)ev.stopPropagation();if(ev.repeat||keyMotion?.keys.has(key))return;cancelNowHold();cancelNowTransition();if(!keyMotion){if(anchor!==null||permalinkTouching)return;setLiveTime(false);anchor=instant;keyMotion={keys:new Set(),velocity:0,offset:0,last:performance.now()}}else advanceKeys(performance.now());
  keyMotion.keys.add(key);setTimeShiftSound(true);if(timeKeyFrame===null)timeKeyFrame=requestAnimationFrame(runKeys);
 },{capture:true});
 window.addEventListener('keyup',ev=>{const key=ev.key.toLowerCase();if(!keyMotion?.keys.has(key))return;ev.preventDefault();advanceKeys(performance.now());keyMotion.keys.delete(key);if(!keyMotion.keys.size){setTimeShiftSound(false);slider.value='0';$('offset-label').textContent=`0 ${t('hours')}`;schedule()}if(timeKeyFrame===null)timeKeyFrame=requestAnimationFrame(runKeys)});
 // S requires a genuine one-second hold; W triggers the ordinary mode button.
 window.addEventListener('keydown',ev=>{
  const key=ev.key.toLowerCase(),el=ev.target;if(!['s','w','r','q'].includes(key)||ev.ctrlKey||ev.altKey||ev.metaKey||ev.shiftKey||el?.isContentEditable||(el!==slider&&el?.closest?.('input,textarea,select,[contenteditable="true"]')))return;
  ev.preventDefault();if(el===slider)ev.stopPropagation();if(ev.repeat)return;
  if(key==='w'){$('shape-toggle').click();return}
  if(key==='q'){$('panel-handle').click();return}
  if(key==='r'){setBodySizeMode(!realisticBodyAngularSize);return}
  if(nowHold)return;nowHold={timer:setTimeout(()=>{if(!nowHold)return;nowHold.timer=null;if((anchor!==null&&!keyMotion)||permalinkTouching)return;returnToNow()},1000)};
 },{capture:true});
 window.addEventListener('keyup',ev=>{if(ev.key.toLowerCase()==='s')cancelNowHold()});
 window.addEventListener('blur',cancelNowHold);document.addEventListener('focusin',ev=>{const el=ev.target;if(el!==slider&&(el?.isContentEditable||el?.closest?.('input,textarea,select,[contenteditable="true"]')))cancelNowHold()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelNowHold();if(nowTransition){nowTransition=null;setLiveTime(true);syncLiveTime();queuePermalink()}}});

 window.addEventListener('blur',stopKeys);date.addEventListener('focus',()=>{cancelNowHold();cancelNowTransition();stopKeys()});$('now').addEventListener('click',stopKeys,{capture:true});slider.addEventListener('pointerdown',()=>{cancelNowHold();cancelNowTransition();stopKeys()},{capture:true});
 slider.addEventListener('pointerdown',()=>{setLiveTime(false);anchor=instant});slider.addEventListener('keydown',()=>{cancelNowHold();cancelNowTransition();if(keyMotion)stopKeys();setLiveTime(false);if(anchor===null)anchor=instant});slider.addEventListener('input',()=>{if(anchor===null)anchor=instant;const delta=Number(slider.value);setTime(anchor+delta*1000);$('offset-label').textContent=`${delta>=0?'+':'−'}${(Math.abs(delta)/3600).toFixed(2)} ${t('hours')}`});
 slider.addEventListener('change',commit);slider.addEventListener('pointerup',commit);slider.addEventListener('pointercancel',commit);slider.addEventListener('blur',()=>{if(keyMotion)stopKeys();else commit()});
 const ray=new THREE.Raycaster(),pointer=new THREE.Vector2(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0),sphere=new THREE.Sphere(new THREE.Vector3(),D),intersection=new THREE.Vector3();
 // Right-button drag pans only in the disk plane, without changing zoom.
 renderer.domElement.addEventListener('contextmenu',ev=>{if(morphTarget===0)ev.preventDefault()});
 let panDrag=null;const panRay=new THREE.Raycaster(),panPointer=new THREE.Vector2(),panPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
 const panPoint=(x,y)=>{const rect=renderer.domElement.getBoundingClientRect();panPointer.set((x-rect.left)/rect.width*2-1,-((y-rect.top)/rect.height)*2+1);panRay.setFromCamera(panPointer,camera);return panRay.ray.intersectPlane(panPlane,new THREE.Vector3())};
 // Selection is stored in disk coordinates, independently of the current morph.
 let suppressSelectionClick=false;
 selectionPreview=new THREE.Group();selectionPreview.visible=false;selectionPreview.rotation.x=-Math.PI/2;
 for(const [width,opacity] of [[.009,1],[.028,.18]]){const mesh=new THREE.Mesh(new THREE.TorusGeometry(1,width,8,128),new THREE.MeshBasicMaterial({color:0xffffff,transparent:opacity<1,opacity,depthTest:false,depthWrite:false,blending:opacity<1?THREE.AdditiveBlending:THREE.NormalBlending}));mesh.renderOrder=20;mesh.userData.width=width;selectionPreview.add(mesh)}scene.add(selectionPreview);
 function syncSelectionButton(){const pressed=!!selection||selectionArmed||!!selectionDrag;$('selection-toggle').setAttribute('aria-pressed',String(pressed))}
 function hideSelectionHover(){freeCity=null;hover=null;hoverIsBody=false;moonViewCity=null;tooltip.hidden=true}
 function updateSelectionPreview(){if(!selectionDrag||!selection||selection.radius<.00001){selectionPreview.visible=false;return}selectionPreview.position.set(selection.x,.015,selection.z);const depth=(selection.x-camera.position.x)*cameraForward.x-camera.position.y*cameraForward.y+(selection.z-camera.position.z)*cameraForward.z,widthScale=arrowViewScale(depth,Math.hypot(4,6.6)*appliedDolly,camera.near);for(const mesh of selectionPreview.children){mesh.geometry.dispose();mesh.geometry=new THREE.TorusGeometry(selection.radius,mesh.userData.width*widthScale,8,128)}selectionPreview.visible=true}
 function finishSelection(){if(!selectionDrag)return;const drag=selectionDrag;selectionDrag=null;selectionArmed=false;selectionPreview.visible=false;if(renderer.domElement.hasPointerCapture(drag.id))renderer.domElement.releasePointerCapture(drag.id);controls.enabled=true;syncSelectionButton();queuePermalink();schedule()}
 function resetSelection(){if(selectionDrag){const drag=selectionDrag;selectionDrag=null;if(renderer.domElement.hasPointerCapture(drag.id))renderer.domElement.releasePointerCapture(drag.id)}selection=null;selectionArmed=false;selectionPreview.visible=false;controls.enabled=true;hideSelectionHover();syncSelectionButton();queuePermalink();schedule()}
 $('selection-toggle').addEventListener('click',()=>{if(selection||selectionArmed||selectionDrag)resetSelection();else if(morph===0&&morphTarget===0){selectionArmed=true;hideSelectionHover();syncSelectionButton();schedule()}});
 window.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&(selection||selectionArmed||selectionDrag)){ev.preventDefault();resetSelection()}});
 renderer.domElement.addEventListener('pointerdown',ev=>{suppressSelectionClick=false;if(morph!==0||morphTarget!==0||cameraTransition||(!selectionArmed&&!(ev.pointerType==='mouse'&&ev.button===0&&ev.shiftKey))||(ev.pointerType==='mouse'&&ev.button!==0))return;const point=panPoint(ev.clientX,ev.clientY);if(!point||Math.hypot(point.x,point.z)>D)return;ev.preventDefault();ev.stopImmediatePropagation();suppressSelectionClick=true;targetTransition=null;selection={x:point.x,z:point.z,radius:0};selectionDrag={id:ev.pointerId,down:true,shiftMode:!selectionArmed};renderer.domElement.setPointerCapture(ev.pointerId);controls.enabled=false;hideSelectionHover();syncSelectionButton();updateSelectionPreview();schedule()},{capture:true});
 renderer.domElement.addEventListener('pointermove',ev=>{if(!selectionDrag||selectionDrag.id!==ev.pointerId||!selectionDrag.down)return;ev.preventDefault();ev.stopImmediatePropagation();const point=panPoint(ev.clientX,ev.clientY);if(point){selection.radius=Math.min(2*D,Math.hypot(point.x-selection.x,point.z-selection.z));updateSelectionPreview();schedule()}},{capture:true});
 renderer.domElement.addEventListener('click',ev=>{if(suppressSelectionClick){suppressSelectionClick=false;ev.preventDefault();ev.stopImmediatePropagation()}},{capture:true});
 for(const event of ['pointerup','pointercancel'])renderer.domElement.addEventListener(event,ev=>{if(!selectionDrag||selectionDrag.id!==ev.pointerId)return;ev.preventDefault();ev.stopImmediatePropagation();selectionDrag.down=false;if(event==='pointercancel')suppressSelectionClick=false;if(event==='pointercancel'||!selectionDrag.shiftMode||!shiftDown)finishSelection();if(event==='pointerup')updateHover(ev)},{capture:true});

 renderer.domElement.addEventListener('pointerdown',ev=>{if(ev.pointerType!=='mouse'||ev.button!==2||morph!==0||morphTarget!==0)return;ev.preventDefault();ev.stopImmediatePropagation();targetTransition=null;panDrag={id:ev.pointerId,x:ev.clientX,y:ev.clientY};renderer.domElement.setPointerCapture(ev.pointerId);controls.enabled=false;cameraInteracting=true;freeCity=null;hover=null;moonViewCity=null;tooltip.hidden=true;schedule()},{capture:true});
 renderer.domElement.addEventListener('pointermove',ev=>{if(!panDrag||panDrag.id!==ev.pointerId)return;ev.preventDefault();ev.stopImmediatePropagation();const a=panPoint(panDrag.x,panDrag.y),b=panPoint(ev.clientX,ev.clientY);panDrag.x=ev.clientX;panDrag.y=ev.clientY;if(!a||!b)return;const next=controls.target.clone().add(a.sub(b)),clamped=clampDiskTarget(next.x,next.z,D),delta=new THREE.Vector3(clamped.x,0,clamped.z).sub(controls.target);controls.target.add(delta);camera.position.add(delta);controls.update();schedule()},{capture:true});
 const endPan=ev=>{if(!panDrag||panDrag.id!==ev.pointerId)return;ev.stopImmediatePropagation();panDrag=null;cameraInteracting=false;controls.enabled=true;queuePermalink();schedule()};for(const event of ['pointerup','pointercancel','lostpointercapture'])renderer.domElement.addEventListener(event,endPan,{capture:true});
 // Mouse clicks address the disk plane, while a third stationary click resets it.
 let diskClicks=null,mouseDown=null,stationaryClick=false;
 renderer.domElement.addEventListener('pointerdown',ev=>{if(ev.pointerType==='mouse'){if(ev.button===0)mouseDown={x:ev.clientX,y:ev.clientY};else diskClicks=null}},{capture:true});
 renderer.domElement.addEventListener('pointerup',ev=>{if(ev.pointerType==='mouse'&&ev.button===0){stationaryClick=!!mouseDown&&Math.hypot(ev.clientX-mouseDown.x,ev.clientY-mouseDown.y)<=1;mouseDown=null}},{capture:true});
 renderer.domElement.addEventListener('click',ev=>{
  if((ev.pointerType&&ev.pointerType!=='mouse')||ev.detail===0||!stationaryClick||morph!==0||morphTarget!==0||cameraTransition){diskClicks=null;return}
  const click=nextDiskClick(diskClicks,ev.clientX,ev.clientY,performance.now());
  if(click.count===1){const point=panPoint(ev.clientX,ev.clientY);if(!point||Math.hypot(point.x,point.z)>D){diskClicks=null;return}}
  diskClicks=click;if(click.count<2)return;
  const reset=click.count===3,point=reset?new THREE.Vector3():panPoint(ev.clientX,ev.clientY);if(reset)diskClicks=null;
  if(!point||Math.hypot(point.x,point.z)>D)return;
  startTargetTransition(point,reset);
 });

 function startTargetTransition(point,reset){const offset=camera.position.clone().sub(controls.target),distance=morphTarget===0?Math.hypot(4,6.6)*dollyFlatEarth:Math.max(Math.hypot(4,6.6),globeFitDistance(D,camera.fov,camera.aspect)*1.05),end=reset?offset.clone().setLength(distance):offset;targetTransition={from:controls.target.clone(),to:point.clone(),fromSphere:new THREE.Spherical().setFromVector3(offset),toSphere:new THREE.Spherical().setFromVector3(end),start:performance.now()};queuePermalink();schedule()}

 function updateHover(ev,hitPoint=ev){
  if(cameraInteracting||selectionDrag?.down)return;
  const rect=renderer.domElement.getBoundingClientRect();const setRay=point=>{pointer.set((point.clientX-rect.left)/rect.width*2-1,-((point.clientY-rect.top)/rect.height)*2+1);ray.setFromCamera(pointer,camera)};setRay(hitPoint);
  const candidates=arrows.flatMap(a=>a.sun.group.visible?[a.sun.group,a.moon.group,...(a.sun.globe.visible?[a.sun.globe]:[]),...(a.moon.globe.visible?[a.moon.globe]:[])]:[]);
  const surfaceHit=morph===1?ray.ray.intersectSphere(sphere,intersection):null,surfaceDistance=surfaceHit?ray.ray.origin.distanceTo(surfaceHit):null;
  const hits=ray.intersectObjects(candidates,true).filter(hit=>morph!==1||visibleGlobeHover(hit.distance,surfaceDistance,cityBehindGlobe(hit.object.parent.userData.city)));
  if(hits.length){hover=hits[0].object.parent.userData;hoverIsBody=hits[0].object.geometry instanceof THREE.SphereGeometry;freeCity=null;tooltip.hidden=shiftDown&&cityBehindGlobe(hover.city)}
  else{setRay(ev);hover=null;hoverIsBody=false;tooltip.hidden=true;freeCity=null;let point=null;if(morph===0&&ray.ray.intersectPlane(plane,intersection))point=unproject(intersection.x,intersection.z,D);else if(morph===1&&ray.ray.intersectSphere(sphere,intersection))point=unprojectGlobe(intersection.x,intersection.y,intersection.z);if(point)freeCity={id:'pointer',name:'',country:'',lat:point.lat/rad,lon:point.lon/rad,heightM:0}}
  tooltipPosition={x:ev.clientX,y:ev.clientY};if(freeCity)tooltip.hidden=false;
  moonViewCity=hoverIsBody?null:(hover?.city??freeCity);
  if(morph===1){
   const near=ray.ray.intersectSphere(sphere,intersection),surface=near?unprojectGlobe(near.x,near.y,near.z):null;
   const surfaceCity=surface?{id:'pointer',name:'',country:'',lat:surface.lat/rad,lon:surface.lon/rad,heightM:0}:null;
   if(hoverIsBody){if(near&&hits[0].distance>ray.ray.origin.distanceTo(near))moonViewCity=surfaceCity}
   else if(hover?.city){if(cityBehindGlobe(hover.city))moonViewCity=surfaceCity}
   else moonViewCity=surfaceCity;
  }
  schedule();
 }
 renderer.domElement.addEventListener('pointermove',ev=>{if(ev.pointerType!=='touch')updateHover(ev)});
 renderer.domElement.addEventListener('pointerleave',()=>{tooltip.hidden=true;hover=null;hoverIsBody=false;freeCity=null;moonViewCity=null;schedule()});renderer.domElement.addEventListener('click',()=>{if(hover){selected=hover.city.id;select.value=selected;showCustom();schedule()}});
 const touches=new Map();let gesture=null,touchBlockedUntilClear=false;
 const clearTouchHover=()=>{hover=null;freeCity=null;moonViewCity=null;hoverIsBody=false;tooltip.hidden=true;schedule()};
 for(const [id,side] of [['hover-thumb-right','right'],['hover-thumb-left','left']]){
  const thumb=$(id);thumb.addEventListener('pointerdown',ev=>{if(ev.pointerType!=='touch'||activeThumb)return;ev.preventDefault();if(gesture?.mode==='time')commit();gesture=null;activeThumb={id:ev.pointerId,side};document.body.dataset.activeThumb=side;thumb.setPointerCapture(ev.pointerId)});
  const end=ev=>{if(activeThumb?.id!==ev.pointerId)return;activeThumb=null;touchBlockedUntilClear=touches.size>0;delete document.body.dataset.activeThumb;clearTouchHover()};thumb.addEventListener('pointerup',end);thumb.addEventListener('pointercancel',end);thumb.addEventListener('lostpointercapture',end);
 }
 // Touch hover points 5vh above the finger so the selected location stays visible.
 // Named targets are hit-tested under the finger; the offset applies to free points.
 const updateTouchHover=ev=>updateHover({clientX:ev.clientX,clientY:ev.clientY-innerHeight*touchHoverOffset},ev);
 const snapshot=()=>{const a=[...touches.values()];if(a.length!==2)return null;return {centerX:(a[0].x+a[1].x)/2,centerY:(a[0].y+a[1].y)/2,distance:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}};
 const applyOrbit=(dx,dy)=>{const sp=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));sp.theta-=2*Math.PI*dx/viewport.clientHeight;sp.phi=Math.max(controls.minPolarAngle,Math.min(controls.maxPolarAngle,sp.phi-2*Math.PI*dy/viewport.clientHeight));camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sp));controls.update();schedule()};
 const touchDown=ev=>{if(ev.pointerType!=='touch')return;cancelNowHold();cancelNowTransition();stopKeys();targetTransition=null;permalinkTouching=true;ev.stopImmediatePropagation();ev.preventDefault();renderer.domElement.setPointerCapture(ev.pointerId);touches.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});if(activeThumb){if(touches.size===1){cameraInteracting=false;updateTouchHover(ev)}return}if(touchBlockedUntilClear)return;if(touches.size===1)gesture={mode:'orbit'};if(touches.size===2)gesture={mode:null,start:snapshot(),anchor:instant};};
 const touchMove=ev=>{if(ev.pointerType!=='touch'||!touches.has(ev.pointerId))return;ev.stopImmediatePropagation();ev.preventDefault();const previous=touches.get(ev.pointerId);touches.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});if(activeThumb){if(touches.size===1){cameraInteracting=false;updateTouchHover(ev)}return}if(touchBlockedUntilClear)return;if(touches.size===1&&gesture?.mode==='orbit'){clearTouchHover();applyOrbit(ev.clientX-previous.x,ev.clientY-previous.y)}else if(touches.size===2&&gesture){const now=snapshot();if(!gesture.mode){gesture.mode=classifyTwoFinger(gesture.start,now);if(gesture.mode==='time')anchor=gesture.anchor;if(gesture.mode==='camera')gesture.last=gesture.start}if(gesture.mode==='time'){const delta=touchTimeOffset(gesture.start.centerX,now.centerX,innerWidth);slider.value=String(delta);setTime(gesture.anchor+delta*1000);$('offset-label').textContent=`${delta>=0?'+':'−'}${(Math.abs(delta)/3600).toFixed(2)} ${t('hours')}`}else if(gesture.mode==='camera'){const ratio=gesture.last.distance/Math.max(now.distance,1);const offset=camera.position.clone().sub(controls.target),length=Math.max(controls.minDistance,Math.min(controls.maxDistance,offset.length()*ratio));camera.position.copy(controls.target).add(offset.setLength(length));gesture.last=now;controls.update();schedule()}}};
 const touchEnd=ev=>{if(ev.pointerType!=='touch'||!touches.has(ev.pointerId))return;ev.stopImmediatePropagation();touches.delete(ev.pointerId);if(touches.size===0){touchBlockedUntilClear=false;permalinkTouching=false}if(gesture?.mode==='time')commit();gesture=null;if(touches.size===0)queuePermalink();if(activeThumb)clearTouchHover();};
 for(const [type,fn] of [['pointerdown',touchDown],['pointermove',touchMove],['pointerup',touchEnd],['pointercancel',touchEnd]])renderer.domElement.addEventListener(type,fn,{capture:true,passive:false});
 window.addEventListener('blur',()=>{activeThumb=null;delete document.body.dataset.activeThumb;touches.clear();gesture=null;permalinkTouching=false;touchBlockedUntilClear=false;queuePermalink();commit();clearTouchHover()});
 viewport.addEventListener('keydown',ev=>{if(ev.shiftKey)return;const key=ev.key;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','_'].includes(key))return;targetTransition=null;ev.preventDefault();const s=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));if(key==='ArrowLeft')s.theta-=.12;if(key==='ArrowRight')s.theta+=.12;if(key==='ArrowUp')s.phi=Math.max(controls.minPolarAngle,s.phi-.1);if(key==='ArrowDown')s.phi=Math.min(controls.maxPolarAngle,s.phi+.1);if(key==='+'||key==='=')s.radius=Math.max(controls.minDistance,s.radius*.9);if(key==='-'||key==='_')s.radius=Math.min(controls.maxDistance,s.radius/0.9);camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(s));controls.update();schedule()});
 let restoringPermalink=false,permalinkTimer=null,sliderPointerDown=false;
 const permalinkState=()=>({mode:morphTarget===1?'globe':'flat',live:liveTime,time:instant,camera:camera.position.toArray(),target:controls.target.toArray(),flatCamera:(morphTarget===1&&savedFlatView)?savedFlatView.position.toArray():null,flatTarget:(morphTarget===1&&savedFlatView)?savedFlatView.target.toArray():null,city:selected,custom:custom?[custom.lat,custom.lon]:null,lang:$('language').value,terminator:earthMaterial.uniforms.showTerminator.value,pin:$('panel-pin').checked,panel:document.querySelector('.panel-drawer').dataset.open==='true',moonOffset,selection,realisticBodyAngularSize});
 const writePermalink=()=>{clearTimeout(permalinkTimer);permalinkTimer=null;let hash=encodePermalink(permalinkState(),diagnostic);if(diagnostic){const distance=camera.position.distanceTo(controls.target),fit=globeFitDistance(D,camera.fov,camera.aspect);const info=new URLSearchParams({diagDistance:distance.toFixed(7),diagFit:fit.toFixed(7),diagCenteredFit:String(morph===1&&controls.target.length()<1e-7&&distance>=fit)});hash+='&'+info.toString()}history.replaceState(history.state,'',location.pathname+location.search+hash)};
 queuePermalink=()=>{if(restoringPermalink)return;clearTimeout(permalinkTimer);permalinkTimer=null;if(cameraInteracting||permalinkTouching||sliderPointerDown||anchor!==null||selectionDrag||nowTransition)return;permalinkTimer=setTimeout(()=>{permalinkTimer=null;if(cameraInteracting||permalinkTouching||sliderPointerDown||anchor!==null||selectionDrag||nowTransition)return;if(morph!==morphTarget||cameraTransition||targetTransition){queuePermalink();return}writePermalink()},300)};
 async function restorePermalink(state){
  if(!state||(!cities.some(c=>c.id===state.city)&&state.city!==CUSTOM_ID)||!(['auto',...languages].includes(state.lang)))return false;
  cancelNowHold();cancelNowTransition();stopKeys();restoringPermalink=true;try{
   if(state.custom){select.value=CUSTOM_ID;select.dispatchEvent(new Event('change'));custom.lat=state.custom[0];custom.lon=state.custom[1];latInput.value=String(custom.lat);lonInput.value=String(custom.lon);latInput.setAttribute('aria-invalid','false');lonInput.setAttribute('aria-invalid','false')}
   selected=state.city;select.value=selected;showCustom();
   $('language').value=state.lang;await setLanguage(state.lang);translateUI();
   if(selectionDrag)finishSelection();selection=state.selection??null;selectionArmed=false;selectionPreview.visible=false;hideSelectionHover();syncSelectionButton();morph=morphFrom=morphTarget=state.mode==='globe'?1:0;sunProgress=sunFrom=morph;gridOpacity=gridOpacityFrom=1-morph;appliedDolly=dollyFlatEarth+(1-dollyFlatEarth)*morph;$('shape-toggle').setAttribute('aria-pressed',String(morph===1));
   earthMaterial.uniforms.showTerminator.value=state.terminator;$('terminator-toggle').setAttribute('aria-pressed',String(state.terminator));
   controls.maxPolarAngle=cameraConstraints(morph).maxPolarAngle;controls.minDistance=.3+(3-.3)*morph;controls.maxDistance=Math.max(13,globeFitDistance(D,camera.fov,camera.aspect)*1.05);controls.target.fromArray(state.target??[0,0,0]);camera.position.fromArray(state.camera);savedFlatView=state.flatCamera?{position:new THREE.Vector3().fromArray(state.flatCamera),target:new THREE.Vector3().fromArray(state.flatTarget)}:null;cameraTransition=null;targetTransition=null;controls.enabled=true;controls.update();
   setBodySizeMode(state.realisticBodyAngularSize??false,false);setLiveTime(state.live);instant=state.live?clamp(Math.floor(Date.now()/1000)*1000):state.time;
   const pin=$('panel-pin');pin.checked=state.pin;resetDrawerHover();setDrawerOpen(state.panel);setMoonOffset(state.moonOffset);schedule();return true;
  }finally{restoringPermalink=false}
 }
 await restorePermalink(decodePermalink(location.hash));
 window.addEventListener('hashchange',()=>{restorePermalink(decodePermalink(location.hash))});
 for(const el of [date,slider,select,latInput,lonInput,$('language'),$('terminator-toggle'),$('shape-toggle'),$('now'),$('panel-pin'),$('panel-handle')])for(const event of ['change','input','click','paste'])el.addEventListener(event,()=>queuePermalink());
 date.addEventListener('focus',()=>queuePermalink());
 slider.addEventListener('pointerdown',()=>{sliderPointerDown=true;clearTimeout(permalinkTimer)});for(const event of ['pointerup','pointercancel','lostpointercapture'])slider.addEventListener(event,()=>{sliderPointerDown=false;queuePermalink()});
 let copyFeedbackTimer;const showCopyFeedback=ok=>{const button=$('copy-permalink'),message=t(ok?'Link copied':'Could not copy link');button.dataset.copyStatus=ok?'success':'error';button.title=message;$('permalink-status').textContent=message;clearTimeout(copyFeedbackTimer);copyFeedbackTimer=setTimeout(()=>{delete button.dataset.copyStatus;button.title=t('Copy link');$('permalink-status').textContent=''},2500)};
 $('copy-permalink').addEventListener('click',async()=>{if(cameraInteracting||permalinkTouching||sliderPointerDown||anchor!==null||selectionDrag||nowTransition||morph!==morphTarget||cameraTransition||targetTransition){showCopyFeedback(false);return}try{writePermalink();await navigator.clipboard.writeText(location.href);showCopyFeedback(true)}catch{showCopyFeedback(false)}});
 // Poll only while a controller is connected; button edges are independent of frame rate.
 let gamepadFrame=null,gamepadLast=0,gamepadPrevious={},gamepadHover=false,gamepadPointer=null;
 const gamepadPointerSpeed=600; // Képpont/másodperc teljes kitérésnél.
 const clearGamepadHover=()=>{gamepadCity=null;gamepadTooltipPosition=null;gamepadTooltip.hidden=true;schedule()};
 const sendTimeKey=(key,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key,bubbles:true}));
 function gamepadLoop(now){
  gamepadFrame=null;const pad=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected&&p.mapping==='standard');
  if(!pad||document.hidden){for(const [name,key] of [['left','a'],['right','d']])if(gamepadPrevious[name])sendTimeKey(key,false);gamepadPrevious={};gamepadLast=0;gamepadPointer=null;if(gamepadHover){gamepadHover=false;clearGamepadHover()}if(pad)gamepadFrame=requestAnimationFrame(gamepadLoop);return}
  const state=readGamepad(pad),dt=gamepadLast?Math.min((now-gamepadLast)/1000,.05):0;gamepadLast=now;
  for(const [name,key] of [['left','a'],['right','d']])if(state[name]!==!!gamepadPrevious[name])sendTimeKey(key,state[name]);
  if(state.now&&!gamepadPrevious.now)returnToNow();
  if(state.mode&&!gamepadPrevious.mode)$('shape-toggle').click();
  if(state.sizeMode&&!gamepadPrevious.sizeMode)setBodySizeMode(!realisticBodyAngularSize);
  if(state.panel&&!gamepadPrevious.panel){const pin=$('panel-pin');pin.checked=document.querySelector('.panel-drawer').dataset.open!=='true';pin.dispatchEvent(new Event('change',{bubbles:true}))}
  if(state.reset&&!gamepadPrevious.reset)startTargetTransition(new THREE.Vector3(),true);
  if(state.screenshot&&!gamepadPrevious.screenshot){renderer.render(scene,camera);const canvas=document.createElement('canvas');canvas.width=renderer.domElement.width;canvas.height=renderer.domElement.height;const ctx=canvas.getContext('2d');if(ctx){ctx.fillStyle='#000';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(renderer.domElement,0,0);canvas.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='sun-moon-view.png';link.click();setTimeout(()=>URL.revokeObjectURL(url),10000)},'image/png')}}
  const moving=state.orbitX||state.orbitY||state.panX||state.panY||state.zoom;
  if(moving&&dt){targetTransition=null;const offset=camera.position.clone().sub(controls.target),s=new THREE.Spherical().setFromVector3(offset);s.theta-=state.orbitX*dt;s.phi=Math.max(controls.minPolarAngle,Math.min(controls.maxPolarAngle,s.phi+state.orbitY*dt*(invertGamepadRightStickY?-1:1)));s.radius=Math.max(controls.minDistance,Math.min(controls.maxDistance,s.radius*Math.exp(state.zoom*dt)));camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(s));
   if((state.panX||state.panY)&&morph===morphTarget&&!cameraTransition){const right=new THREE.Vector3().setFromMatrixColumn(camera.matrix,0),up=new THREE.Vector3().setFromMatrixColumn(camera.matrix,1),move=right.multiplyScalar(state.panX).addScaledVector(up,-state.panY).multiplyScalar(s.radius*dt);if(morph===0){move.y=0;const next=controls.target.clone().add(move),p=clampDiskTarget(next.x,next.z,D);move.set(p.x-controls.target.x,-controls.target.y,p.z-controls.target.z)}else{const next=controls.target.clone().add(move).clampLength(0,D);move.copy(next).sub(controls.target)}controls.target.add(move);camera.position.add(move)}controls.update();schedule();queuePermalink()}
  if(state.hover&&(morph===0||morph===1)&&morph===morphTarget){const rect=renderer.domElement.getBoundingClientRect();if(!gamepadPointer)gamepadPointer={x:rect.width/2,y:rect.height/2};gamepadPointer=moveGamepadPointer(gamepadPointer,state.hoverX,state.hoverY,dt,rect.width,rect.height,gamepadPointerSpeed);pointer.set(gamepadPointer.x/rect.width*2-1,1-gamepadPointer.y/rect.height*2);ray.setFromCamera(pointer,camera);let point=null;if(morph===0&&ray.ray.intersectPlane(plane,intersection))point=unproject(intersection.x,intersection.z,D);else if(morph===1&&ray.ray.intersectSphere(sphere,intersection))point=unprojectGlobe(intersection.x,intersection.y,intersection.z);gamepadCity=point?{id:'pointer',name:'',country:'',lat:point.lat/rad,lon:point.lon/rad,heightM:0}:null;gamepadTooltipPosition={x:rect.left+gamepadPointer.x,y:rect.top+gamepadPointer.y};gamepadHover=true;schedule()}
  else if(gamepadHover){gamepadHover=false;gamepadPointer=null;clearGamepadHover()}
  gamepadPrevious=state;gamepadFrame=requestAnimationFrame(gamepadLoop);
 }
 function startGamepad(){if(gamepadFrame===null)gamepadFrame=requestAnimationFrame(gamepadLoop)}
 window.addEventListener('gamepadconnected',startGamepad);window.addEventListener('gamepaddisconnected',startGamepad);if(Array.from(navigator.getGamepads?.()??[]).some(Boolean))startGamepad();
 queuePermalink();
 window.addEventListener('resize',resize);resize();initialTexturesLoading=false;updateTexturePanel();
}
start().catch(e=>{$('texture-loading').setAttribute('aria-busy','false');console.error(e);$('error').hidden=false;$('error').textContent=t('The application could not start:')+' '+e.message});
