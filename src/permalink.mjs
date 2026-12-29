// URL hash state contains no transient hover or pointer positions.
export function encodePermalink(state,diagnostic=false){
 const p=new URLSearchParams();p.set('v','1');p.set('mode',state.mode);p.set('time',state.live?'live':new Date(state.time).toISOString());p.set('camera',state.camera.map(v=>Number(v.toFixed(7))).join(','));p.set('city',state.city);if(state.custom)p.set('custom',state.custom.map(v=>Number(v.toFixed(9))).join(','));p.set('lang',state.lang);p.set('terminator',state.terminator?'1':'0');p.set('pin',state.pin?'1':'0');p.set('panel',state.panel?'1':'0');p.set('moon',String(state.moonOffset));return '#'+(diagnostic?'diagnostics&':'')+p.toString();
}
export function decodePermalink(hash){
 const raw=hash.replace(/^#/, '').replace(/^diagnostics&/,'');const p=new URLSearchParams(raw);if(p.get('v')!=='1')return null;
 const mode=p.get('mode'),time=p.get('time'),camera=(p.get('camera')||'').split(',').map(Number),customText=p.get('custom'),custom=customText?customText.split(',').map(Number):null,city=p.get('city'),lang=p.get('lang'),term=p.get('terminator'),pin=p.get('pin'),panel=p.get('panel'),moonOffset=Number(p.get('moon')); 
 const when=time==='live'?null:Date.parse(time);if(!['flat','globe'].includes(mode)||!city||!lang||!['0','1'].includes(term)||!['0','1'].includes(pin)||!['0','1'].includes(panel)||!p.has('moon')||!Number.isFinite(moonOffset)||moonOffset< -180||moonOffset>=180||(!when&&when!==0&&time!=='live')||camera.length!==3||camera.some(x=>!Number.isFinite(x))||Math.hypot(...camera)<.01||Math.hypot(...camera)>1000)return null;
 if(when!==null&&(when<Date.UTC(1900,0,1)||when>Date.UTC(2100,11,31,23,59,59)))return null;
 if(custom&&(custom.length!==2||custom.some(x=>!Number.isFinite(x))||Math.abs(custom[0])>90||Math.abs(custom[1])>180))return null;
 if(city==='custom'&&!custom)return null;
 return {mode,live:time==='live',time:when,camera,city,custom,lang,terminator:term==='1',pin:pin==='1',panel:panel==='1',moonOffset};
}
