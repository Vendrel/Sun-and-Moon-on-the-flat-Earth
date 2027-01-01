const controls=[
 ['#shape-toggle','Disk / globe',['W'],['B / ○']],
 ['#now','Now',['S · 1s'],['✚ ↑']],
 ['#offset','Time offset in seconds',['A','D'],['✚ ← →']],
 ['#selection-toggle','Select region',['Shift + 🖱','Esc'],[]],
 ['#panel-handle','Toggle control panel',['Q'],['Y / △']],
 ['#panel-pin','Toggle control panel',[],['Y / △']],
 ['input[name="body-size-mode"]','Sun / Moon size',['R'],['A / ×']]
];

const iconPaths={
 '🧭':'<circle cx="12" cy="12" r="9"/><path d="m15.8 8.2-2 5.6-5.6 2 2-5.6z"/>',
 '🔍':'<circle cx="10" cy="10" r="6"/><path d="m14.5 14.5 6 6M10 7v6M7 10h6"/>',
 '🎯':'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/>',
 '👆':'<path d="M9 11V4a2 2 0 0 1 4 0v5h3a4 4 0 0 1 4 4v3l-2 5H8l-4-7a2 2 0 0 1 3-2l2 2z"/>',
 '📷':'<path d="M4 7h4l2-3h4l2 3h4v12H4z"/><circle cx="12" cy="13" r="3"/>',
 '🖱':'<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 2v7M6 10h12"/>',
 '✚':'<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
 '↑':'<path d="M12 20V4m-6 6 6-6 6 6"/>','↓':'<path d="M12 4v16m-6-6 6 6 6-6"/>',
 '←':'<path d="M20 12H4m6-6-6 6 6 6"/>','→':'<path d="M4 12h16m-6-6 6 6-6 6"/>',
 '○':'<circle cx="12" cy="12" r="8"/>','×':'<path d="m6 6 12 12M18 6 6 18"/>',
 '△':'<path d="M12 4 21 20H3z"/>','□':'<rect x="5" y="5" width="14" height="14" rx="1"/>',
 '⦿':'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/>',
 '+':'<path d="M12 5v14M5 12h14"/>','−':'<path d="M5 12h14"/>','·':'<circle cx="12" cy="12" r="2"/>'
};
function svgIcon(key){const holder=document.createElement('span');holder.className='shortcut-icon';holder.setAttribute('aria-hidden','true');holder.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${iconPaths[key]}</svg>`;return holder}
function iconText(root,text){const pattern=/🧭|🔍|🎯|👆|📷|🖱|✚|↑|↓|←|→|○|×|△|□|⦿|\+|−|·/gu;let last=0,m;while((m=pattern.exec(text))){root.append(document.createTextNode(text.slice(last,m.index)),svgIcon(m[0]));last=pattern.lastIndex}root.append(document.createTextNode(text.slice(last)))}
function badges(root,keys,pads){
 for(const key of keys){const k=document.createElement('kbd');k.setAttribute('aria-label',key);iconText(k,key);root.append(k)}
 for(const pad of pads){const b=document.createElement('span');b.className='controller-key';b.setAttribute('aria-label',pad);iconText(b,pad);b.setAttribute('dir','ltr');root.append(b)}
}
function decorateText(root){
 const text=root.textContent,pattern=root.matches('.shortcut-hint')?/W|(?<![\p{L}\p{N}])(Shift|Esc|[ADSR])(?![\p{L}\p{N}])/gu:/(?<![\p{L}\p{N}])(Shift|Esc|[ADSR])(?![\p{L}\p{N}])/gu;let last=0,match;root.replaceChildren();
 while((match=pattern.exec(text))){root.append(document.createTextNode(text.slice(last,match.index)));const k=document.createElement('kbd');k.textContent=match[0];root.append(k);last=pattern.lastIndex}root.append(document.createTextNode(text.slice(last)));
}
export function updateShortcutHints(t){
 for(const [selector,pads] of [['.moon-view-hint',[]],['.time-control-hint',['✚ ← →']],['.shortcut-hint',['✚ ↑','B / ○']]]){const el=document.querySelector(selector);if(el){decorateText(el);if(pads.length){el.append(' ');badges(el,[],pads)}}}
 const footer=document.querySelector('footer');if(!footer)return;let guide=document.getElementById('controller-shortcuts');if(!guide){guide=document.createElement('div');guide.id='controller-shortcuts';footer.append(guide)}
 guide.replaceChildren();for(const [title,keys,pads] of [['Sun / Moon size',['R'],['A / ×']],['Toggle control panel',[],['Y / △']],['Select region',['Shift + 🖱','Esc'],[]]]){const row=document.createElement('div');const name=document.createElement('span');name.textContent=t(title);row.append(name);const symbols=document.createElement('span');symbols.className='shortcut-symbols';badges(symbols,keys,pads);row.append(symbols);guide.append(row)}
 for(const [icon,keys,pads] of [['🧭',['↑','↓','←','→'],['RS / R']],['🔍',['+','−'],['LT RT / L2 R2']],['🎯',[],['LS / L','LS ⦿ / L3']],['👆',[],['LB / L1 + LS RS / L R']],['📷',[],['X / □']]]){const row=document.createElement('div'),name=svgIcon(icon);const symbols=document.createElement('span');symbols.className='shortcut-symbols';badges(symbols,keys,pads);row.append(name,symbols);guide.append(row)}
}
export function setupShortcutHelp(t){
 const tip=document.createElement('div');tip.id='shortcut-tooltip';tip.setAttribute('role','tooltip');tip.hidden=true;document.body.append(tip);
 let showTimer=null;
 const hide=()=>{clearTimeout(showTimer);showTimer=null;tip.hidden=true};
 for(const [selector,title,keys,pads] of controls)for(const el of document.querySelectorAll(selector)){
  el.removeAttribute('title');el.setAttribute('aria-describedby',tip.id);
  const show=()=>{tip.replaceChildren();const heading=document.createElement('strong');heading.textContent=t(title);tip.append(heading);const symbols=document.createElement('span');symbols.className='shortcut-symbols';badges(symbols,keys,pads);tip.append(symbols);tip.hidden=false;const r=el.getBoundingClientRect(),width=tip.offsetWidth,height=tip.offsetHeight;tip.style.left=Math.max(4,Math.min(innerWidth-width-4,r.left+(r.width-width)/2))+'px';tip.style.top=(r.bottom+height+8<=innerHeight?r.bottom+6:Math.max(4,r.top-height-6))+'px'};
  const delayedShow=()=>{hide();showTimer=setTimeout(()=>{showTimer=null;show()},1000)};
  const hoverTarget=el.matches('input[type="radio"],input[type="checkbox"]')?el.closest('label'):el;hoverTarget.addEventListener('mouseenter',delayedShow);hoverTarget.addEventListener('mouseleave',hide);el.addEventListener('focus',delayedShow);el.addEventListener('blur',hide);
 }
 window.addEventListener('scroll',hide,true);window.addEventListener('blur',hide);window.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
}
