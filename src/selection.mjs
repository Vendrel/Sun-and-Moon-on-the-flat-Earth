// The region is defined in the original disk plane and remains stable through morphing.
export function selectionContains(selection,x,z){
 return !selection||Math.hypot(x-selection.x,z-selection.z)<=selection.radius+1e-10;
}
export function validSelection(selection,diskRadius=2){
 return !!selection&&[selection.x,selection.z,selection.radius].every(Number.isFinite)&&Math.hypot(selection.x,selection.z)<=diskRadius+1e-7&&selection.radius>=0&&selection.radius<=2*diskRadius+1e-7;
}
