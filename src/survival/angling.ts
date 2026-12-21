import * as fish from '../animation/fish'
import * as cooking from '../animation/cooking'
import {sample} from '../animation/director'
import {fixed,rod} from '../animation/models'
import {blend,ease,keys,lerp,mix,point,put} from '../animation/motion'
import type {Clip,Pose,Prop,V} from '../animation/types'

const {sin,PI,atan2,hypot}=Math
const zero:V=[0,0,0]
const roast=cooking.actions.find(c=>c.id==='cook-roast')!
export const props={
  ...fish.props,
  'trout-spit':fixed(g=>{
    rod(g,0x302d2a,[0,0,-.438],[0,0,.38],.011,.008)
    rod(g,0x302d2a,[0,0,-.438],[.084,0,-.438],.011)
    rod(g,0xc18e53,[.084,0,-.434],[.084,0,-.544],.022)
    fish.props['fish-trout'](g)
    const trout=g.children.at(-1)!
    trout.rotation.x=PI/2
    trout.position.z=.27
  }),
  // The travelling pole has no independent bend or trailing line. Bake the
  // entire rig with its float tied down against the shaft in one draw.
  'stowed-rod':fixed(g=>{
    fish.props['fish-shaft'](g)
    rod(g,0xbd844b,[0,0,.31],[0,0,1.2],.017,.008)
    rod(g,0xe9ce97,[0,0,1.2],[.044,0,.18],.004)
    fish.props['fish-cork'](g)
    const cork=g.children.at(-1)!
    cork.rotation.x=PI/2
    cork.position.set(.044,0,.18)
  })
}
export const carry:Clip={
  id:'carry-rod',name:'Carry willow rod',category:'Fishing',stance:'walk',duration:1,
  sample(p,t){
    const sway=sin(2*PI*t)
    const hand=point(p.pelvis,p.body,[-.348,.046,.176+.063*sway])
    put(p,'stowed-rod',hand,[-.78+.06*sway,-.1,0],zero)
  }
}

const bite=fish.actions.find(c=>c.id==='fish-bite')!
const haul=fish.actions.find(c=>c.id==='fish-haul')!
const catchLine=sample(haul,0)
const duration=bite.duration+.8
const transfer=(t:number)=>Math.max(0,(t*duration-bite.duration)/.8)
const tuck=(p:Pose)=>point(p.pelvis,p.body,[-.212,.187,.125])
const tuckedAngle:V=[-2.11,-.195,0]

// The lab studies are self-contained. In play the pole must still be
// accounted for as the player reaches for the line. Keep the hook/set
// timings, then tuck the butt against the right side to free that hand.
export const actions:Clip[]=[
  ...fish.actions.filter(c=>['fish-cast','fish-watch','fish-haul','fish-land','fish-clean'].includes(c.id)),
  {...bite,duration,
    events:bite.events!.map(c=>({...c,at:c.at*bite.duration/duration})),
    breaks:bite.breaks!.map(at=>at*bite.duration/duration),
    sample(p,t,r){
      bite.sample!(p,Math.min(1,t*duration/bite.duration),r)
      const u=transfer(t)
      if(!u)return
      const shaft=p.props.find(v=>v.id==='fish-shaft')!
      const support=point(shaft.pos,shaft.rot,shaft.l!)
      blend(p,catchLine,1-ease(u))
      shaft.pos=lerp(shaft.pos,tuck(p),ease(u/.63))
      const pitch=shaft.rot[0]
      shaft.rot=lerp(shaft.rot,tuckedAngle,ease(u/.68))
      for(const v of p.props)if(v.id==='fish-tip')v.rot[0]+=shaft.rot[0]-pitch
      shaft.l=undefined
      p.left=keys(u,[0,support],[.24,[.089,1.314,.429]],[.66,[-.129,1.315,.504]],[1,catchLine.left])
      if(u>.63){
        shaft.r=undefined
        p.right=lerp(shaft.pos,catchLine.right,ease((u-.63)/.37))
      }
    }},
  {...roast,id:'roast-trout',name:'Roast brook trout',sample(p,t,r){
    roast.sample!(p,t,r)
    p.props.find(v=>v.id==='cookSpit')!.id='trout-spit'
  }}
]

// Rejoin every willow segment after hand blending, bending the last few
// joints most under load. The tip is also the beginning of the flax line.
function willow(p:Pose,pull:number,tucked:number){
  const shaft=p.props.find(v=>v.id==='fish-shaft')??put(p,'fish-shaft',tuck(p),tuckedAngle)
  let tip=point(shaft.pos,shaft.rot,[0,0,.31])
  for(let i=0;i<5;i++){
    const key='willow'+i
    const segment=p.props.find(v=>v.key===key)??put(p,'fish-tip',tip,tuckedAngle,undefined,undefined,key)
    const a=shaft.rot[0]
    const bend=(segment.rot[0]-a)*(1-tucked)+(.34*tucked+.49*pull)*(i+1)**1.56/12
    segment.rot=[a+bend,shaft.rot[1],0]
    segment.pos=tip
    segment.scale=[1.22-i*.14,1.22-i*.14,.178]
    tip=point(tip,segment.rot,[0,0,.178])
  }
  return tip
}

function stretch(segment:Prop,a:V,b:V){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2]
  segment.pos=a
  segment.rot=[atan2(-y,z),atan2(x,hypot(y,z)),0]
  segment.scale=[1.13,1.13,hypot(x,y,z)]
}

// Refit the original line to the water surface *after* the director has
// blended adjacent actions. The lab's fixed pool and loose winder stay out
// of the world. Only the active fishing pose needs these corrections.
export function onBank(p:Pose,t:number,id:string,water:number,tug:number){
  const landing=id==='fish-land',hauling=id==='fish-haul'
  const u=id==='fish-bite'?transfer(t):hauling||landing?1:0
  const pull=ease(tug/.15)*(.62+.38*sin(tug*13))*(id==='fish-bite'?1-ease(t/.085):1)
  const tip=willow(p,pull,ease(u/.68))
  const cork=p.props.find(v=>v.id==='fish-cork')??put(p,'fish-cork')
  const q:V=[...cork.pos]
  if(landing){
    // Lift well clear of the lip of a steep bank before swinging the fish in.
    const lift=ease((t-.27)/.24)
    q[0]=mix(-.09,p.target![0],ease(t/.11))
    q[1]=p.target![1]+(water-.014)*(1-lift)+.024*(1-ease(t/.11))
    q[2]=mix(1.76-.39*ease(t/.27),p.target![2],ease((t-.393)/.137))
    const trout=p.props.find(v=>v.id==='fish-trout')
    if(trout)trout.pos=q
  }else{
    q[0]+=.105*pull*sin(8*tug)
    q[1]+=(water-.014)*(id==='fish-cast'?ease((t-.64)/.155):1)-.135*pull
    q[2]+=.16*pull
  }
  p.target=q
  cork.rot=[-.57*pull,.1,.23*pull]
  cork.scale=[1.45,1.45,1.45]

  const line:Prop[]=[]
  let upper:V|undefined,lower:V|undefined
  let n=0
  for(const v of p.props){
    if(v.id==='fish-pool'||v.id==='fish-winder')continue
    if(v.id==='fish-cord'){
      if(v.key==='fall1')upper=v.pos
      if(!v.key.startsWith('line'))continue
      line.push(v)
    }
    if(v.id==='fish-ring'){
      const pulse=tug>0&&id==='fish-watch'
      const phase=pulse?(tug*1.83+(v.key==='wake1'?.5:0))%1:(v.scale![0]-.06)/.32
      const radius=.07+phase*(pulse?.78:.39)
      v.pos=[q[0],water+.029-.05*(1-Math.max(0,sin(PI*phase))**.35),q[2]]
      v.scale=[radius,radius,radius]
    }
    p.props[n++]=v
  }
  p.props.length=n

  if(landing)upper=lower=p.right
  else if(hauling)lower=line[0].pos
  else if(u>.44){
    upper=lerp(lerp(tip,q,.41),p.left,ease((u-.44)/.22))
    lower=lerp(upper,p.right,ease((u-.69)/.31))
  }
  if(upper&&lower){
    if(hypot(upper[0]-lower[0],upper[1]-lower[1],upper[2]-lower[2])<.0001)upper=lower
    stretch(put(p,'fish-cord',tip,zero,undefined,undefined,'return'),tip,upper)
    if(upper!==lower){
      stretch(put(p,'fish-cord',upper,zero,undefined,undefined,'handoff'),upper,lower)
    }
  }
  const start=lower??tip
  const slack=id==='fish-cast'||id==='fish-watch'?.094*(1-pull):.009
  let last=start
  for(let i=0;i<line.length;i++){
    const f=(i+1)/line.length,b=lerp(start,q,f)
    b[1]-=slack*4*f*(1-f)
    stretch(line[i],last,b)
    last=b
  }
  cork.pos=landing?lerp(q,start,.42*ease((t-.27)/.2)):q
}
