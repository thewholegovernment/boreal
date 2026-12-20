import type {Pose,V,Clip} from './types'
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
    const item=put(p,id,[hand[0]-d[0],hand[1]-d[1],hand[2]-d[2]],rotation,grip,left)
    item.freeFit=true
  }
  grips(p)
}

// Related clips can use different models for the same equipment, especially
// when a rigid carried prop becomes articulated during use.
export const showcases:Record<string,{name:string,includes:(c:Clip)=>boolean}>={
  'long-gun':{name:'rifle',includes:c=>c.category==='Flintlock'},
  axe:{name:'axe',includes:c=>c.category==='Woodcutting'&&c.id!=='trim'||c.id==='shop-axe'},
  hatchet:{name:'hatchet',includes:c=>c.id==='trim'},
  lantern:{name:'lantern',includes:c=>c.category==='Lantern'},
  'mess-cup':{name:'cup',includes:c=>c.id.startsWith('drink-cup')},
  'farm-pail':{name:'bucket',includes:c=>c.category==='Farm chores'&&c.id!=='scatter-feed'},
  crate:{name:'crate',includes:c=>['laden','set-table','set-ground'].includes(c.id)},
  stick:{name:'stick',includes:c=>['pick-branches','fire-kindling','fire-stir'].includes(c.id)},
  satchel:{name:'satchel',includes:c=>['bag-reach','gesture-equipment'].includes(c.id)},
  'hunting-knife':{name:'knife',includes:c=>/^(kneel|open|skin|pull|harvest|rise)-(deer|hare)$/.test(c.id)||
    ['draw-knife','gear-draw','gear-stow','cook-cut','fish-clean','shop-whittle','shop-carve','shop-knife'].includes(c.id)}
}
