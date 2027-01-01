// three.js with fewer corners on round shapes for Low and Medium (isLean), the same
// shapes otherwise. For files that build many small dishes and toys by hand.
import * as THREE from './node_modules/three/build/three.module.js'
import {isLean} from './pictures.js'
const k=.6,round=(n,low)=>!isLean()||n==null||n<=low?n:Math.max(low,Math.round(n*k))
const make=(Type,change)=>function(...a){return new Type(...change(a))}
export const lighter={...THREE,
 SphereGeometry:make(THREE.SphereGeometry,([r,w=32,h=16,...o])=>[r,round(w,8),round(h,6),...o]),
 CylinderGeometry:make(THREE.CylinderGeometry,([a=1,b=1,h=1,n=32,...o])=>[a,b,h,n<12?n:round(n,8),...o]),
 CircleGeometry:make(THREE.CircleGeometry,([r,n=32,...o])=>[r,round(n,8),...o]),
 TorusGeometry:make(THREE.TorusGeometry,([r,t,n=12,m=48,...o])=>[r,t,round(n,5),round(m,10),...o]),
 TubeGeometry:make(THREE.TubeGeometry,([c,n=64,r,m=8,...o])=>[c,round(n,4),r,round(m,6),...o]),
 CapsuleGeometry:make(THREE.CapsuleGeometry,([r,l,c=4,n=8,...o])=>[r,l,round(c,2),round(n,6),...o]),
 LatheGeometry:make(THREE.LatheGeometry,([p,n=12,...o])=>[p,round(n,12),...o])}
