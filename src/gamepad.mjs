// Standard Gamepad mapping: DualSense face buttons, shoulders and D-pad.
export function readGamepad(pad){
 const axis=i=>{const v=Math.max(-1,Math.min(1,pad?.axes?.[i]??0)),dead=.15;return Math.abs(v)<=dead?0:Math.sign(v)*(Math.abs(v)-dead)/(1-dead)};
 const button=i=>!!pad?.buttons?.[i]?.pressed,trigger=i=>Math.max(0,Math.min(1,pad?.buttons?.[i]?.value??0));
 const hover=button(4);
 const hx=axis(0)+axis(2),hy=axis(1)+axis(3),length=Math.max(1,Math.hypot(hx,hy));
 return {orbitX:hover?0:axis(2),orbitY:hover?0:axis(3),panX:hover?0:axis(0),panY:hover?0:axis(1),hoverX:hover?hx/length:0,hoverY:hover?hy/length:0,zoom:trigger(7)-trigger(6),left:button(14),right:button(15),now:button(12),reset:button(10),mode:button(1),hover,panel:button(3),sizeMode:button(0),screenshot:button(2)};
}
export function moveGamepadPointer(point,x,y,dt,width,height,speed){
 return {x:Math.max(0,Math.min(width,point.x+x*dt*speed)),y:Math.max(0,Math.min(height,point.y+y*dt*speed))};
}
