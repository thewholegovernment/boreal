import {Color,Euler,Quaternion,type Mesh} from 'three'
import * as traps from '../animation/traps'
import {actions as pelts} from '../animation/pelts'
import {props as game} from '../animation/animals'
import {props as provisions} from '../animation/cooking'
import {sample} from '../animation/director'
import {box,fixed,rod,type Builder} from '../animation/models'
import {blend,clamp,ease,grips,keys,lerp,point,put} from '../animation/motion'
import type {Clip,Pose,Prop,V} from '../animation/types'

const {PI,sin,cos}=Math
const zero:V=[0,0,0]
export const hinge:V=[0,.244,.215],ajar=.29
export const boxAt:V=[0,0,.645],brushAt:V=[0,0,.584],loopAt:V=[0,.237,.616]
export const loose:V=[0,.032,.621],flat:V=[-PI/2,0,0]
export const inBox:V=[0,.041,.617],onTrail:V=[0,.015,.408]
export const baitAt:V=[-.03,.067,.62]

// A small strip of faded madder marks the actual gear in the brush.
const ash=0xc79559,dye=0x9e3d26
export const props:Record<string,Builder>={
  ...traps.props,
  trapBait:provisions.forageBerries,
  trapBox:fixed(g=>{
    traps.props.trapBox(g)
    box(g,dye,[.285,.214,-.209],[.043,.033,.049])
    box(g,dye,[.288,.161,-.238],[.033,.102,.007],[.119,0,.084])
    box(g,ash,[.284,.145,-.24],[.034,.011,.008],[.119,0,.084])
  }),
  trapBrush:fixed(g=>{
    traps.props.trapBrush(g)
    rod(g,dye,[.176,.393,.028],[.171,.441,.022],.024)
    rod(g,ash,[.174,.415,.025],[.173,.42,.024],.025)
    box(g,dye,[.217,.393,.022],[.115,.044,.008],[0,.07,-.417])
    box(g,dye,[.192,.35,.009],[.121,.034,.008],[0,.07,-1.233])
  }),
  hare:game.hare,
  'snow-hare':g=>{
    game.hare(g)
    const coat=(g.children[0] as Mesh).geometry.attributes.color
    const color=new Color(),pale=new Color(0xf4efe6)
    for(let i=0;i<coat.count;i++){
      color.fromBufferAttribute(coat,i)
      color.lerp(pale,.87*ease((color.r-.09)/.27))
      coat.setXYZ(i,color.r,color.g,color.b)
    }
  }
}

const find=(id:string)=>traps.actions.find(c=>c.id==='trap-'+id)!
const setBox=find('set'),setCord=find('snare'),lift=find('retrieve'),place=find('bait')
const check=find('check'),reset=find('reset')
const knees=pelts.find(c=>c.id==='kneel-hare')!
const ramp=(t:number,a:number,b:number)=>ease((t-a)/(b-a))
const piece=(p:Pose,id:string)=>p.props.find(v=>v.id===id)!
function brush(p:Pose){
  put(p,'trapBrush',[...brushAt])
  put(p,'trapCord',[...loose],[...flat])
}

// The lid goes up first. Let go of the rail at the high point before
// reaching inside. Resetting uses both hands to reseat it instead.
function open(t:number,study:Clip){
  const pivot=.29
  if(t<pivot){
    const p=sample(check,.43*t/pivot)
    if(study===lift)put(p,'hare',[...inBox])
    return p
  }
  const u=(t-pivot)/(1-pivot)
  if(study===reset){
    const p=sample(reset,.166+.834*u)
    if(u<.18){
      const old=sample(check,.43)
      const reach=ramp(u,0,.18)
      const lid=piece(p,'trapCover')
      lid.l=undefined
      blend(p,old,reach)
    }
    return p
  }
  const transfer=study===place?.253:.181
  const f=clamp((u-transfer)/(1-transfer))
  const p=sample(study,f)
  const cover=piece(p,'trapCover')
  cover.rot[0]=.982+.616*ramp(u,0,.15)
  if(u<transfer){
    const old=sample(check,.43)
    const reach=ramp(u,.014,transfer)
    // Hold the bait at the hip until the right hand reaches for it.
    const food=piece(p,'trapBait')
    if(food){
      food.r=undefined
      const size=ramp(reach,.738,1)
      food.scale=[size,size,size]
    }
    const free=p.right
    blend(p,old,ramp(u,0,transfer))
    const grip=point(cover.pos,cover.rot,[-.142,.073,-.435])
    p.right=lerp(grip,free,reach)
    p.right[0]-=.147*sin(PI*reach)
  }
  // A free cover settles once the load is clear.
  const late=study===place?.79:.68
  if(f>late)cover.rot[0]*=1-ramp(f,late,.993)
  return p
}

function inspect(t:number){
  const p=sample(setCord,1)
  p.props.length=0 // look over the actual standing or fallen loop
  const bend=ramp(t,.035,.39)-ramp(t,.67,.984)
  const focus=ramp(t,.337,.49)-ramp(t,.611,.724)
  p.body=[.4+.691*bend+.186*focus,-.176*bend,.076*bend]
  p.head=[.21-.251*bend,-.14+.466*ramp(t,.23,.729),.045*focus]
  p.left=lerp(p.left,[.309,.345,.219],bend)
  p.right=keys(t,[0,p.right],[.23,[-.297,.439,.359]],[.409,[-.205,.294,.564]],
    [.645,[-.193,.314,.58]],[.792,[-.283,.366,.445]],[1,p.right])
  return p
}

function rehang(t:number){
  const p=sample(setCord,clamp((t-.34)/.66))
  if(t>=.34)return p
  const cord=piece(p,'trapCord')
  const lift=ramp(t,.158,.34)
  const down=ramp(t,.01,.156)-lift
  p.body[0]+=.91*down
  p.pelvis[2]+=.089*down
  p.head[0]-=.213*down
  cord.pos=lerp(loose,cord.pos,lift)
  cord.rot=lerp(flat,cord.rot,lift)
  if(t<.158){
    const reach=ramp(t,0,.158)
    p.right=lerp([-.261,.417,.16],point(cord.pos,cord.rot,cord.r!),reach)
    p.left=lerp([.261,.417,.16],point(cord.pos,cord.rot,cord.l!),reach)
    cord.r=cord.l=undefined
  }
  return p
}

function gather(t:number){
  const p=sample(lift,t)
  const hare=piece(p,'hare')
  p.props=[hare]
  brush(p)
  const rise=ramp(t,.399,.58)
  const old=hare.pos
  hare.pos=lerp(onTrail,old,rise)
  const reach=ramp(t,.07,.337)
  for(const hand of [p.right,p.left]){
    hand[1]-=(old[1]-hare.pos[1])*reach
    hand[2]-=(old[2]-hare.pos[2])*reach
  }
  return p
}

// Wrap the kneeling studies in the field-dressing descent. During the
// transfer of weight the gear in hand travels with the hips. Stationary
// scenery keeps its world position through the final step back.
function carry(v:Prop,hip:V,t:number){
  const offset:V=v.id==='trapBox'?[0,-.206,.449]:v.id==='trapCord'?[-.021,.06,.353]:
    v.id==='trapBait'?[-.296,-.074,.134]:[.03,.131,.344]
  v.pos=lerp(v.pos,point(hip,zero,offset),t)
}
function transfer(p:Pose,k:number){
  const step=sample(knees,1-k)
  const shift=ramp(k,0,.57)
  blend(p,step,1-shift)
  for(const v of p.props)if(v.r||v.l)carry(v,p.pelvis,shift)
  const tray=piece(p,'trapBox')
  if(tray?.r)piece(p,'trapCover').pos=point(tray.pos,tray.rot,hinge)
}
function clip(id:string,name:string,seconds:number,study:(t:number)=>Pose):Clip{
  const duration=seconds+2.3
  return {id:'line-'+id,name,category:'Trapping',stance:'stand',mode:'once',duration,
    sample(p,t){
      const u=(t*duration-1.15)/seconds
      const pose=study(clamp(u))
      if(u<0||u>1)transfer(pose,1-Math.min(t,1-t)*duration/1.15)
      Object.assign(p,pose)
    }}
}
export const actions:Clip[]=[
  traps.actions.find(c=>c.id==='track-horizon')!,
  clip('snare','Set a cord snare',3.56,t=>sample(setCord,t)),
  clip('box','Set a box trap',2.94,t=>sample(setBox,t)),
  clip('check-snare','Read a snare',2.54,inspect),
  clip('check-box','Inspect a box',3.78,t=>sample(check,t)),
  clip('reset-snare','Reset the cord',3.89,rehang),
  clip('reset-box','Reset the box',4.18,t=>open(t,reset)),
  clip('bait-box','Bait the box',4.34,t=>open(t,place)),
  clip('take-snare','Gather a hare',3.63,gather),
  clip('take-box','Lift a hare',4.68,t=>open(t,lift)),
  clip('pack-snare','Recover the cord',2.98,t=>sample(setCord,1-t)),
  clip('pack-box','Recover the box',2.93,t=>sample(setBox,1-t))
]

// Roll in player space, before the part's local rotation. Lids and
// snare loops are often pitched nearly horizontal during a transfer.
const euler=new Euler(),q=new Quaternion(),rollQ=new Quaternion()
function conform(v:V,shift:number,roll:number){
  const [x,y]=v,c=cos(roll),s=sin(roll)
  v[0]=c*x-s*y
  v[1]=s*x+c*y+shift
}
function ground(v:Prop,shift:number,roll:number){
  conform(v.pos,shift,roll)
  if(!roll)return
  q.setFromEuler(euler.set(...v.rot))
  rollQ.setFromEuler(euler.set(0,0,roll))
  euler.setFromQuaternion(q.premultiply(rollQ))
  v.rot=[euler.x,euler.y,euler.z]
}

// The registration point is 62 cm ahead of the knees. Tilt each part of
// the loaded trap to the same crossfall and recalculate grips afterwards.
export function contact(p:Pose,id:string,t:number,delta:number,winter=0,roll=0){
  const tray=piece(p,'trapBox')
  const shift=delta+.012
  const active=ramp(t,.145,.224)-ramp(t,.774,.855)
  p.body[0]-=active*shift*1.38
  p.body[2]+=active*roll*.67
  if(tray)p.pelvis[2]+=active*Math.abs(roll)*.19
  for(const hand of [p.right,p.left]){
    const near=id==='line-check-snare'?1:Math.max(tray?ramp(hand[2],.125,.548):0,1-ramp(hand[1],.375,.655))
    conform(hand,shift*active*near,roll*active*near)
  }
  if(tray){
    // The study shares the resting floor coordinates between poses.
    tray.pos=[...tray.pos]
    const tilt=1-ramp(tray.pos[1],0,.318)
    const cover=piece(p,'trapCover')
    const open=id==='line-box'?ramp(t,.587,.765):
      id==='line-reset-box'?ramp(t,.776,.878):
      id==='line-pack-box'?1-ramp(t,.164,.30):
      id==='line-bait-box'?1-ramp(t,.148,.245)+ramp(t,.792,.887):
      id==='line-check-box'?1-ramp(t,.146,.271)+ramp(t,.749,.856):0
    cover.rot[0]+=open*ajar
    if(tray.r)cover.pos=point(tray.pos,tray.rot,hinge)
    ground(tray,shift*tilt,roll*tilt)
    ground(cover,shift*tilt,roll*tilt)
  }
  for(const v of p.props){
    if(v.id==='trapBrush')ground(v,shift,roll)
    else if(v.id==='trapCord'){
      const tilt=ramp(v.pos[2],.38,.594)
      ground(v,shift*tilt,roll*tilt)
    }else if(v.id==='hare'||v.id==='trapBait'){
      if(v.id==='hare'&&winter>.45)v.id='snow-hare'
      const tilt=1-ramp(v.pos[1],.116,.428)
      ground(v,shift*tilt,roll*tilt)
    }
  }
  grips(p)
}
