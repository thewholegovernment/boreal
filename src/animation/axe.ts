import * as T from 'three'
import type {Clip,Pose,V} from './types'
import {type Builder,fixed,rod,box,ball} from './models'
import {point,put,keys,mix,lerp,ease} from './motion'

const {sin,cos,PI}=Math
// Tool origin at the middle of the bit. Local Y runs up the haft. Z is
// the edge-normal, orthogonal to the haft even in an oblique felling cut.
const bit=.164
const haft=(distance:number):V=>[0,-distance,-bit]
function head(short=false):Builder{
  return fixed(g=>{
    const length=short?.445:.83
    rod(g,0x86512c,haft(length),haft(-.061),.028,.023)
    rod(g,0xc18545,haft(length-.115),haft(.165),.023,.027)
    rod(g,0x664027,haft(length),haft(length-.042),.034,.028)
    box(g,0x36353a,[0,.006,-.175],[.086,.119,.114])
    // The poll, socket and forged wedge taper into a pale honed edge.
    for(let i=0;i<9;i++){
      const u=i/8
      box(g,i===8?0xc3c7c3:i>5?0x656569:0x46464c,[0,.018-u*.019,-.122+u*.116],
        [.079-.061*u,.098+.093*u*u,.022])
    }
    box(g,0xbf894f,[0,.069,-bit],[.047,.015,.057])
    for(let i=0;i<6;i++)rod(g,i%2?0x73442a:0x573426,haft(.052+i*.014),haft(.065+i*.014),.03)
  })
}
function bark(radius:number,height:number,seed:number):Builder{
  return fixed(g=>{
    rod(g,0x67422c,[0,0,0],[0,height,0],radius*1.04,radius*.96)
    for(let i=0;i<27;i++){
      const a=i*2.4+seed,x=radius*cos(a),z=radius*sin(a)
      const c=[0x66412b,0x533423,0x876248,0x77503a][i%4]
      rod(g,c,[x,.02,z],[x*.93,height*(.85+.14*sin(i*7)),z*.93],radius*.072,radius*.051)
      if(height>2&&i%4===0){
        rod(g,c,[x*.6,.39,z*.6],[x*2.24,0,z*2.24],.102,.024)
        rod(g,c,[0,2.35+i*.058,0],[x*2,2.52+i*.057,z*2],.06,.021)
      }
    }
    for(let i=0;i<6;i++)
      rod(g,i%2?0xc58446:0xdbaa6e,[0,height-.013,0],[0,height+.001*i,0],radius*(.89-.15*i))
  })
}
export const props:Record<string,Builder>={
 axe:head(),hatchet:head(true),felledBlock:bark(.264,.433,4),roundWood:bark(.123,.295,2),
 hemlock:bark(.236,4.7,1),
 notch:fixed(g=>{
   for(const sign of [-1,1])box(g,sign>0?0xe8ac6c:0xb2733d,[0,.025*sign,0],[.19,.06,.021],[sign*.47,0,0])
 }),
 brushLimb:fixed(g=>{
   rod(g,0x663c23,[-.51,0,0],[.49,0,.084],.066,.042)
   rod(g,0xd9a660,[-.519,0,0],[-.51,0,0],.053)
   rod(g,0x81563c,[.12,0,.06],[.34,.12,.26],.037,.012)
 }),
 chip:fixed(g=>box(g,0xedbc7f,[0,0,0],[.058,.017,.028]))
}
const matrix=new T.Matrix4(),a=new T.Vector3(),b=a.clone(),c=a.clone(),angles=new T.Euler()
function orient(up:V,edge:V){
  a.fromArray(up).normalize()
  b.crossVectors(a,c.fromArray(edge)).normalize()
  c.crossVectors(b,a)
  return new T.Quaternion().setFromRotationMatrix(matrix.makeBasis(b,a,c))
}
const rot=(q:T.Quaternion):V=>{angles.setFromQuaternion(q);return [angles.x,angles.y,angles.z]}
const offset=(pos:V,q:T.Quaternion,grip:V):V=>{
  a.fromArray(grip).applyQuaternion(q)
  return [pos[0]-a.x,pos[1]-a.y,pos[2]-a.z]
}
const rest=orient([-.04,-.38,.92],[0,-.92,-.38])
function carry(p:Pose,walk=false){
  const hand:V=[-.346,p.pelvis[1]-.126,walk?.21+.36*(p.right[2]-.1):.19]
  put(p,'axe',offset(hand,rest,haft(.396)),rot(rest),haft(.396))
}
function equip(p:Pose,t:number){
  const stored=orient([-.12,-.61,.78],[0,-.78,-.61])
  const hand=keys(t,[0,p.right],[.27,[-.336,.924,-.06]],[.49,[-.456,1.035,.103]],[.71,[-.462,1.003,.343]],[1,[-.346,.841,.19]])
  const r=haft(.396)
  const q=stored.slerp(orient([-.13,.59,.81],[0,-.81,.59]),ease((t-.27)/.42))
    .slerp(rest,ease((t-.69)/.31))
  const held=t>.27
  p.body=[.05+.12*sin(PI*t),-.299*sin(PI*t),.03]
  p.head=[.36*sin(PI*t),-.48*sin(PI*t),0]
  p.right=hand
  put(p,'axe',offset(held?hand:[-.336,.924,-.06],q,r),rot(q),held?r:undefined).gripWeight=ease((t-.08)/.19)
}
type Stroke='down'|'up'|'split'|'trim'
const hit=.578
// A short one-handed chop. Keep the leading shoulder back far enough
// for the arm to open at impact. The head lags the hand on the descent.
function trimBranch(p:Pose,t:number,h:number){
  p.target=[-.23,h,.854]
  const r=haft(.36)
  const impact=orient([0,-.10,1],[0,-1,0])
  const at=point(p.target,rot(impact),r)
  const guard=orient([0,.96,.54],[0,-.54,.96])
  const lift=orient([-.04,.933,-.36],[0,.36,.933])
  const ready=ease(t/.33),s=Math.min(1,Math.max(0,(t-.33)/(hit-.33)))
  const strike=s*s*(1.35-.35*s)
  const bounce=ease((t-.6)/.11),reset=ease((t-.71)/.29)
  const q=guard.clone().slerp(lift,ready).slerp(impact,strike)
    .slerp(lift,.095*bounce).slerp(guard,reset)
  const start:V=[-.29,1.036,.47]
  const hand=lerp(lerp(start,[-.332,1.507,.342],ready),at,strike)
  hand[2]+=.095*sin(PI*strike)-.021*bounce
  hand[1]+=.052*bounce
  p.pelvis=keys(t,[0,[0,.89,0]],[.33,[-.031,.876,-.041]],[.58,[.016,.839,.036]],[.72,[.014,.847,.03]],[1,[0,.89,0]])
  p.body=keys(t,[0,[.12,0,0]],[.33,[-.087,-.16,-.06]],[.58,[.295,.14,.04]],[.72,[.253,.12,.028]],[1,[.12,0,0]])
  p.head=[.34-p.body[0]*.64,-.12-p.body[1],-p.body[2]]
  p.elbowR=[-.38,-.87,-.64]
  p.left=[.34,1.01-.14*strike*(1-reset),.20]
  put(p,'hatchet',offset(lerp(hand,start,reset),q,r),rot(q),r)
  put(p,'felledBlock',[-.16,h-.56,.884]);put(p,'brushLimb',[-.16,h-.065,.827])
}
function hew(p:Pose,t:number,kind:Stroke,h:number){
  const split=kind==='split',low=kind==='up'
  const target:V=split?[0,h,1.195]:[-.158,h,1.216]
  p.target=target
  const impact=split?orient([0,.06,1],[0,-1,0]):
    orient([-.36,low?-.117:.027,.94],[.88,low?.197:-.36,.46])
  const lower=haft(.742)
  const at=point(target,rot(impact),lower)
  const lift=split?orient([.13,.811,-.585],[0,.585,.811]):
    orient([-.78,low?.45:.76,-.26],[.15,low?.17:.05,1])
  const guard=split?orient([-.1,.74,1],[0,-1,.74]):orient([-.32,.38,.91],[.45,-.79,.55])
  const start:V=split?[.063,1.08,.367]:[.063,1.09,.406]
  const draw:V=split?[-.03,1.705,.294]:[-.165,low?1.21:1.323,.31]
  const ready=ease((t-.033)/.303)
  const strike=Math.max(0,Math.min(1,(t-.336)/(hit-.336)))**1.75
  const rebound=ease((t-.602)/.082)
  const reset=ease((t-.70)/.30)
  const q=guard.clone().slerp(lift,ready).slerp(impact,strike).slerp(lift,rebound*.076).slerp(guard,reset)
  let hand=lerp(lerp(start,draw,ready),at,strike)
  // Lead with the hands so the descending haft clears the forehead.
  hand[2]+=(split?.17:.083)*sin(PI*strike)-.024*rebound
  hand[1]+=.036*rebound
  hand=lerp(hand,start,reset)
  p.pelvis=keys(t,[0,[0,.9,-.03]],[.307,[-.054,.858,-.077]],[.44,[.01,.9,.008]],
    [.58,[.024,split?.86:.874,.04]],[.70,[.026,.865,.04]],[1,[0,.9,-.03]])
  p.body=keys(t,[0,[.135,-.07,0]],[.322,[split?-.085:.053,split?-.157:-.66,-.16]],
    [.492,[split?.075:.153,split?0:-.189,-.05]],[.58,[split?.251:.198,split?-.03:.19,.025]],[.7,[.208,.11,.015]],[1,[.135,-.07,0]])
  p.head=[(split?.24:.07)-p.body[0]*.58,-p.body[1]*.78,-p.body[2]*.73]
  if(!split){
    const cut=strike*(1-reset)
    p.elbowL=lerp(lerp([.85,-.69,-.55],[1,-.18,.56],ready*(1-strike)),[1,low?.59:.28,low?-.44:-.12],cut)
    p.elbowR=lerp([-.78,-.86,-.55],[-.75,low?-.89:-.27,-.58],cut)
  }
  const r=haft(mix(.594,split?.488:.408,ready*(1-strike)))
  put(p,'axe',offset(hand,q,lower),rot(q),r,lower).hold=split?'split':'fell'
  if(split){
    put(p,'felledBlock',[0,h-.728,target[2]]);put(p,'roundWood',[0,h-.295,target[2]])
  }else{
    put(p,'hemlock',[0,0,1.399])
    put(p,'notch',[-.158,h+(low?.042:-.041),1.216],[0,.722,0])
  }
}
function swing(p:Pose,t:number,kind:Stroke,height?:number){
  const h=height??(kind==='split'?.728:kind==='trim'?.56:kind==='up'?.999:1.082)
  p.footR=[-.206,.1,-.16];p.footL=[.212,.1,.17]
  if(kind==='trim')trimBranch(p,t,h)
  else hew(p,t,kind,h)
  const target=p.target!
  const age=(t-hit)/.267
  if(age>0&&age<1)for(let i=0;i<5;i++){
    const side=i%2?1:-1
    const chip=put(p,'chip',[target[0]+age*side*(.2+i*.12),h+age*(1.3+.15*i-2.2*age),target[2]-age*(.61-.09*i)],[4*age,i,age*6],undefined,undefined,'chip'+i)
    const k=Math.min(1,(1-age)*6)
    chip.scale=[k,k,k]
  }
}
const category='Woodcutting'
const stroke=(id:string,name:string,kind:Stroke,duration:number):Clip=>({
  id,name,category,duration,stance:'stand',breaks:[.055,.884],events:[{at:hit,name:'wood-impact'},{at:.607,name:'chips'},{at:.884,name:'recover'}],
  sample:(p,t,req)=>swing(p,t,kind,req.workingHeight)
})
export const actions:Clip[]=[
 {id:'draw-axe',name:'Unsling axe',category,duration:1.6,stance:'stand',mode:'once',events:[{at:.27,name:'grasp'}],sample:equip},
 {id:'axe-rest',name:'Axe at rest',category,duration:3.2,stance:'stand',sample:p=>carry(p)},
 {id:'axe-walk',name:'Walk with axe',category,duration:.76,stance:'walk',sample:p=>carry(p,true)},
 stroke('chop','Felling cut','down',1.65),
 {id:'alternate',name:'Open a felling notch',category,duration:3.18,stance:'stand',breaks:[.453,.956],
  events:[{at:hit/2,name:'top-cut'},{at:.5+hit/2,name:'under-cut'}],
  sample(p,t){swing(p,t<.5?2*t:2*t-1,t<.5?'down':'up')}},
 stroke('split','Split firewood','split',1.92),
 stroke('trim','Trim branches','trim',1.05),
 {id:'stow-axe',name:'Stow axe',category,duration:1.6,stance:'stand',mode:'once',events:[{at:.73,name:'release'}],sample:(p,t)=>equip(p,1-t)}
]
