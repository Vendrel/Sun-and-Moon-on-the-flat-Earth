// Map the initial centroid to zero and the screen's inner 10–90% to ±24 hours.
export function touchTimeOffset(startX,currentX,width){
 if(!Number.isFinite(width)||width<=0||!Number.isFinite(startX)||!Number.isFinite(currentX))throw new RangeError('Invalid touch coordinates');
 const left=width*.1,right=width*.9,start=Math.max(left,Math.min(right,startX)),x=Math.max(left,Math.min(right,currentX)),delta=x-start;
 const span=delta<0?start-left:right-start;
 return span>0?Math.round(Math.max(-1,Math.min(1,delta/span))*86400):0;
}
export function classifyTwoFinger(start,current,threshold=10){
 const movement=Math.abs(current.centerX-start.centerX),vertical=Math.abs(current.centerY-start.centerY),spread=Math.abs(current.distance-start.distance);
 if(Math.max(movement,vertical,spread)<threshold)return null;
 return movement>vertical*1.3&&movement>spread*1.25?'time':'camera';
}
export function drawerOpenAfterDrag(startOpen,delta,width){
 if(!(width>0))throw new RangeError('Invalid drawer width');
 return Math.max(0,Math.min(1,(startOpen?1:0)+delta/width))>=.5;
}

// The panel-side thumb belongs to the right-handed layout, so its tooltip is
// placed left of the other hand; the screen-edge thumb uses the opposite side.
export function tooltipHorizontalPosition(x,tooltipWidth,viewportWidth,activeSide,touchOffset=15){
 const gap=activeSide?touchOffset:15,margin=4;
 const desired=activeSide==='right'?x-tooltipWidth-gap:x+gap;
 return Math.max(margin,Math.min(desired,viewportWidth-tooltipWidth-margin));
}

// A horizontal exit on the panel side or through the browser edge is not
// permission to close a hover-open drawer.
export function shouldCloseDrawerOnMouseLeave(clientX,panelWidth){
 if(!Number.isFinite(clientX)||!Number.isFinite(panelWidth)||panelWidth<=0)throw new RangeError('Invalid drawer coordinates');
 return clientX>panelWidth;
}
