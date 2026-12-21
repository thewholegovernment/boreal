import * as gun from '../animation/gun'
import * as reload from '../animation/reload'
import * as pelts from '../animation/pelts'
import * as animals from '../animation/animals'
import * as traps from '../animation/traps'
import {sample} from '../animation/director'
import {blend,ease,grips,lerp,point,put} from '../animation/motion'
import type {Clip,Pose,V} from '../animation/types'

export const props={...gun.props,...reload.props,...pelts.props,...animals.props}
const belt:V=[-.284,-.093,.084],sheath:V=[-.13,0,.17],handle:V=[0,.205,0]
const rodRest:V=[0,.014,.48]
const field=(id:string)=>pelts.actions.find(c=>c.id===id)!
const arm=(id:string)=>gun.actions.find(c=>c.id===id)!
const ready=arm('gun-carry'),shot=arm('gun-fire')
const still=sample(ready,0)
const report=shot.events!.find(c=>c.name==='muzzle-flash')!.at
const sight=sample(shot,report)
const mounted=sight.props.find(v=>v.id==='long-gun')!
const centre=point(mounted.pos,[mounted.rot[0],0,mounted.rot[2]],gun.muzzle)
const load=reload.actions.find(c=>c.id==='gun-reload')!
const prints=traps.actions.find(c=>c.id==='track-prints')!
const sneak:Clip={id:'sneak',name:'Move quietly',category:'Locomotion',stance:'sneak',duration:1.61}
export const loads={gun:arm('gun-walk'),stalk:arm('gun-sneak'),sneak}
const ramp=(t:number,a:number,b:number)=>ease((t-a)/(b-a))

// Pull the blade clear of the belt before bringing the hand over the
// animal. Run this transfer in reverse to sheathe it before standing.
function draw(kneeling:Pose,work:Pose,t:number){
  const blade=kneeling.props.find(v=>v.id==='hunting-knife')!
  const end=work.props.find(v=>v.id==='hunting-knife')!
  const reach=ramp(t,0,.29),lift=ramp(t,.29,.57),forward=ramp(t,.47,1)
  const free=kneeling.right
  blend(kneeling,work,1-forward)
  const start=point(kneeling.pelvis,kneeling.body,belt)
  const high=point(start,sheath,[0,.204*lift,0])
  blade.pos=lerp(high,end.pos,forward)
  blade.pos[1]+=.093*Math.sin(Math.PI*forward)
  blade.rot=lerp(sheath,end.rot,forward)
  blade.r=reach===1?handle:undefined
  blade.gripWeight=reach
  blade.hold=end.hold
  kneeling.right=lerp(free,point(blade.pos,blade.rot,handle),reach)
  return kneeling
}

function dressing(size:'deer'|'hare'):Clip{
  const kneel=field('kneel-'+size),open=field('open-'+size)
  const pull=field('pull-'+size),harvest=field('harvest-'+size)
  return {id:'dress-'+size,name:'Dress '+size,category:'Field dressing',stance:'stand',
    duration:size==='deer'?8.6:7,mode:'once',
    events:[{at:.156,name:'kneel'},{at:.30+.19*.277,name:'set blade'},{at:.49+.16*.598,name:'release'},
      {at:.65+.15*.598,name:'portion'},{at:.96,name:'dress'}],
    sample(p,t){
      let frame:Pose
      if(t<.156)frame=sample(kneel,t/.156)
      else if(t<.30)frame=draw(sample(kneel,1),sample(open,0),(t-.156)/.144)
      else if(t<.49)frame=sample(open,(t-.30)/.19)
      else if(t<.65){
        frame=sample(pull,(t-.49)/.16)
        if(t<.514)blend(frame,sample(open,1),ramp(t,.49,.514))
        const fold=frame.props.find(v=>v.id===size+'-fold')!
        fold.scale![1]*=Math.max(.001,ramp(t,.49,.52)-ramp(t,.62,.65))
      }else if(t<.8){
        frame=sample(harvest,(t-.65)/.15)
        if(t<.674)blend(frame,sample(pull,1),ramp(t,.65,.674))
      }else if(t<.896)frame=draw(sample(kneel,1),sample(harvest,1),(.896-t)/.096)
      else frame=sample(kneel,(1-t)/.104)
      const socket=point(frame.pelvis,frame.body,belt)
      const scabbard=frame.props.find(v=>v.id==='knife-sheath')??put(frame,'knife-sheath',socket,sheath)
      scabbard.pos=socket
      Object.assign(p,frame)
    }}
}

export const actions:Clip[]=[
  ...gun.actions,sneak,prints,dressing('deer'),dressing('hare'),
  {...load,sample(p,t,r){
    load.sample!(p,t,r)
    if(t>.976)blend(p,still,1-ramp(t,.976,1))
  }}
]

// Hold a fixed world contact on sloping terrain. Offset only the work
// stroke, leaving the draw pinned to the belt and both knees planted.
export function contact(p:Pose,t:number,id:string,delta:number){
  if(id==='track-prints'){
    const reach=delta*(ramp(t,.15,.34)-ramp(t,.55,.72))
    p.right[1]+=reach
    p.body[0]-=reach*1.6
    return
  }
  const body=p.props.find(v=>v.id==='hare'||v.id==='deer')!
  body.pos[1]=delta
  const lift=delta*(ramp(t,.225,.30)-ramp(t,.8,.851))
  for(const v of p.props)if(v.id==='hunting-knife'||v.id.endsWith('-fold'))v.pos[1]+=lift
  p.left[1]+=lift
  p.body[0]-=lift*1.27
  p.props.find(v=>v.id==='knife-sheath')!.pos=point(p.pelvis,p.body,belt)
  grips(p)
}

// Return both pieces to the same frame after a director transition. The
// ramrod is independent only while the reload actually calls for it.
export function fit(p:Pose){
  const stock=p.props.find(v=>v.id==='long-gun')
  if(!stock)return
  const rod=p.props.find(v=>v.id==='flint-rod')!
  rod.pos=point(stock.pos,stock.rot,rodRest)
  rod.rot=stock.rot
  grips(p)
}

// Pitch the upper body and mounted gun together around the hips. Preserve
// breathing and recoil, correcting the study's small built-in sight offset.
export function aim(p:Pose,id:string,t:number,pitch:number){
  if(id==='gun-reload'&&t>=.411&&t<=.939)return
  const mount=id==='gun-shoulder'?ramp(t,.076,.767):id==='gun-lower'?1-ramp(t,.092,.435):
    id==='gun-breathe'||id==='gun-fire'||id==='gun-recover'?1:0
  if(mount){
    const tilt:V=[-(Math.max(-.5,Math.min(.5,pitch))+.01)*mount,0,0]
    const stock=p.props.find(v=>v.id==='long-gun')!
    const turn=(v:V,hip:V)=>point(hip,tilt,[v[0]-hip[0],v[1]-hip[1],v[2]-hip[2]])
    p.body[0]+=tilt[0]
    stock.pos=turn(stock.pos,p.pelvis)
    stock.rot=[stock.rot[0]+tilt[0],stock.rot[1]-.019*mount,stock.rot[2]]
    if(id==='gun-fire'){
      // Keep smoke independent of recoil, emitted from the barrel at report.
      const origin=turn(centre,sight.pelvis)
      for(const v of p.props){
        if(v.id==='gun-flash'){
          v.pos=point(stock.pos,stock.rot,v.key==='pan'?gun.lock:gun.muzzle)
          if(v.key!=='pan')v.rot=stock.rot
        }
        if(v.id==='gun-smoke'){
          for(let i=0;i<3;i++)v.pos[i]+=origin[i]-sight.target![i]
        }
      }
    }
  }
  fit(p)
}

// Both the planted and moving versions of the low stance use the same
// grips. Blend them in pose space so the two hands never trail the stock.
export function travel(item:keyof typeof loads,stride:number,walk:number,breath:number){
  const clip=loads[item]
  const rest=walk<1?(item==='gun'?sample(ready,breath):
    sample(clip,breath,{action:clip.id,posture:'crouch'})):undefined
  if(!walk&&rest)return rest
  const p=sample(clip,stride)
  if(rest)blend(p,rest,ease(walk))
  return p
}
