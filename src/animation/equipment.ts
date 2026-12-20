import type {Pose,V} from './types'
import {grips,point,put} from './motion'

// Generic fit tests preserve the authored wrist path. Specialised clips
// still own the pose, supporting hand and all transfers in Auto mode.
type Fit={grip:V,rotation:V,left?:V,anchor?:(pose:Pose)=>V}
const fit:Record<string,Fit>={
  lantern:{grip:[0,0,0],rotation:[0,0,0]},
  'farm-pail':{grip:[0,.452,0],rotation:[0,1.571,0],anchor:p=>point(p.pelvis,p.body,[-.45,-.059,.142])},
  axe:{grip:[0,-.396,-.164],rotation:[.5,0,.11]},
  hatchet:{grip:[0,-.26,-.164],rotation:[.5,0,.11]},
  'mess-cup':{grip:[-.121,-.068,.064],rotation:[0,-1.6,0]},
  'hunting-knife':{grip:[0,.205,0],rotation:[-1.08,.11,.054]},
  'long-gun':{
    grip:[-.018,.017,.317],left:[.017,.025,.679],rotation:[-.46,1.15,.16],
    anchor:p=>point(p.pelvis,p.body,[-.215,.121,.342])
  }
}
const paired=new Set(['candle-light','wick-smoke','pail-water','taper-tip','flint-rod','gun-flash','gun-smoke'])
export const gear=['Auto','None','stick','satchel','crate',...Object.keys(fit)]

export function equip(p:Pose,id:string){
  if(p.props.some(item=>item.id===id))return
  p.props=p.props.filter(x=>!x.r&&!x.l&&!paired.has(x.id))
  if(id==='None')return
  const [x,y,z]=p.pelvis
  if(id==='satchel')put(p,id,[x-.24,y+.11,z],[0,-1.4,0])
  else if(id==='crate')put(p,id,[x,y+.12,z+.42],[0,0,0],[-.28,0,0],[.28,0,0])
  else if(id==='stick'){
    const hand=p.right
    const height=Math.max(.933,hand[1])
    put(p,id,[hand[0],height,hand[2]],[0,0,0],[0,hand[1]-height,0])
  }else {
    const {grip,rotation,left,anchor}=fit[id]??{grip:[0,0,0],rotation:[0,0,0]}
    const d=point([0,0,0],rotation,grip)
    const hand=anchor?.(p)??p.right
    put(p,id,[hand[0]-d[0],hand[1]-d[1],hand[2]-d[2]],rotation,grip,left)
  }
  grips(p)
}
