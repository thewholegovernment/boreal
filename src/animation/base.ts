import type {Pose,Stance,V} from './types'
import {pose} from './types'
import {clamp,ease,keys,lerp,point} from './motion'

const {cos,sin,PI,sqrt}=Math
const tau=2*PI
const hipWidth=.108, legReach=.883
// Ankle height above a planted toe or heel. The sole runs 11 cm behind
// the ankle and 23 cm in front, 10 cm below the joint.
function ankle(pitch:number){
  return .10*cos(pitch)+(pitch>0?.233:-.112)*sin(pitch)
}

// Values describe one full stride. Support is the fraction of the cycle
// occupied by a planted foot. Swing angles are in radians.
type Gait='walk'|'run'|'sneak'|'stalk'|'wade'|'snow'|'laden'|'tired'|'limp'
type Cycle={
  stride:number, support:number, hip:number, lift:number, bob:number, lean:number, swing:number
}
const cycles:Record<Gait,Cycle>={
  walk: {stride:1.52,support:.54, hip:.917,lift:.18, bob:.028,lean:.074,swing:.49},
  run:  {stride:2.78,support:.305,hip:.933,lift:.357,bob:-.066,lean:.244,swing:.764},
  sneak:{stride:1.08,support:.64, hip:.791,lift:.092,bob:.013,lean:.31, swing:.26},
  stalk:{stride:.86, support:.72, hip:.684,lift:.152,bob:.016,lean:.48, swing:.14},
  wade: {stride:1.18,support:.63, hip:.913,lift:.355,bob:.037,lean:.104,swing:.235},
  snow: {stride:1.1, support:.64, hip:.888,lift:.307,bob:.044,lean:.27, swing:.41},
  laden:{stride:1.16,support:.61, hip:.879,lift:.122,bob:.025,lean:.315,swing:.08},
  tired:{stride:1.1, support:.65, hip:.872,lift:.086,bob:.033,lean:.337,swing:.19},
  limp: {stride:1.03,support:.60, hip:.888,lift:.138,bob:.021,lean:.211,swing:.255}
}

// Match the travelling rig's distance-driven arc, sampled here in place.
// As the foot swings through, its fore-aft velocity matches the moving
// ground at both ends. Stance overlaps vary independently for each leg.
function gait(p:Pose,kind:Gait,t:number){
  const c=cycles[kind], running=kind==='run', limping=kind==='limp'
  const cycle=tau*(t-c.support*.5)
  const weight=cos(cycle), rhythm=sin(cycle), bounce=cos(2*cycle)
  const offset=limping?.042-.034*cos(tau*(t-.2)):-.034*weight
  p.pelvis=[offset,c.hip+c.bob*bounce-(limping?.084*ease(.5+.5*cos(tau*(t-.19))):0),0]
  p.body=[c.lean+.016*bounce, (.062+.129*c.swing)*rhythm,
    -.8*offset+(limping?.099*sin(tau*t):0)]
  p.head=[-.064-c.lean*.55+(kind==='tired'?.28:kind==='snow'?.146:0),
    -.082*rhythm,.017*weight]
  for(const side of [-1,1]){
    const right=side<0
    const support=limping?(right?.398:.703):c.support
    const phase=(t+(right?0:limping?.628:.5))%1
    const arc=clamp((phase-support)/(1-support))
    const lift=sin(arc*PI)
    const swing=-.5*cos(arc*PI)-sin(arc*tau)*(1-support)/(tau*support*(1+2.65*lift))
    const z=c.stride*support*(phase<support?.5-phase/support:swing)
    const pitch=lift*(kind==='snow'?(.41-.87*arc):
      (.77-1.2*arc)*(running?1.83:kind==='tired'||kind==='sneak'?.43:1))
    const y=Math.max(ankle(pitch),.1+c.lift*lift*(1.25-.56*arc)*(limping&&right?.49:1))
    const x=side*(hipWidth+(kind==='wade'?.072:kind==='stalk'?.041:0))
    const foot:V=[x,y,z], boot:V=[pitch,0,0]
    if(right){p.footR=foot;p.bootR=boot}
    else{p.footL=foot;p.bootL=boot}
    const dx=x-side*hipWidth-offset
    p.pelvis[1]=Math.min(p.pelvis[1],y+sqrt(legReach**2-z*z-dx*dx))
  }
  // Swing the opposite shoulder ahead of the planted foot. Use a bent
  // forearm at speed and open arms to balance when fording.
  for(const side of [-1,1]){
    const shoulder=point(p.pelvis,p.body,[side*.23,.432,-.012])
    const sweep=side*rhythm
    const pose=kind==='stalk'||kind==='sneak'
    const upper=.134+c.swing*sweep+(running?.255:0)
    const lower=upper-(running?1.373:pose?.87:kind==='wade'?.65:.49)+.11*sweep
    const reach=kind==='wade'?.385:pose?.178:.095
    const scale=sqrt(.645**2-reach**2)/.649
    let hand:V=[shoulder[0]+side*reach,
      shoulder[1]-scale*(.313*cos(upper)+.336*cos(lower)),
      shoulder[2]-scale*(.313*sin(upper)+.336*sin(lower))]
    if(kind==='laden')hand=point(p.pelvis,p.body,[side*.155,.312+.012*sweep,.193])
    if(limping&&side<0)hand=point(p.pelvis,p.body,[-.261,.013,.08+.032*sweep])
    if(side<0)p.right=hand
    else p.left=hand
  }
}

/** Sample one breathing or movement cycle. All positions are root-local.
 * The traveller faces +Z, with the anatomical right hand on the -X side. */
export function base(p:Pose,stance:Stance,t:number){
  const breath=sin(t*tau),shift=sin(t*tau+.64)-sin(.64)
  p.bootR=[0,-.077,0]
  p.bootL=[0,.072,0]
  p.kneeR=[-.05,0,1]
  p.kneeL=[.05,0,1]
  p.elbowR=p.elbowL=undefined
  switch(stance){
    case 'stand':
      p.pelvis=[.012*shift,.967+.003*breath,0]
      p.footR=[-.135,.10,-.061]
      p.footL=[.125,.10,.056]
      p.body=[.043+.014*breath,-.023*shift,-.012*shift]
      p.head=[-.095-.011*breath,.12*shift,-.017*breath]
      p.right=point(p.pelvis,p.body,[-.327,-.185,.076+.016*shift])
      p.left=point(p.pelvis,p.body,[.325,-.179,.09-.018*shift])
      return
    case 'crouch':
      p.pelvis=[.012*shift,.5+.006*breath,-.23]
      p.footR=[-.193,.1,-.024]
      p.footL=[.181,.1,.116]
      p.kneeR=[-.44,0,1]
      p.kneeL=[.43,0,1]
      p.body=[.66+.012*breath,.047,-.013]
      p.head=[-.43,.057*shift,0]
      p.right=[-.331,.472,.353]
      p.left=[.245,.681,.207]
      return
    case 'kneel':
    case 'knees':{
      // Right knee on the ground, toes folded under. Splay the raised
      // left knee to leave room to work between the legs.
      const both=stance==='knees'
      p.pelvis=[.007*shift,both?.49:.525,both?-.145:-.07]
      p.body=[(both?.39:.37)+.015*breath,both?0:.063,-.016*shift]
      p.head=[.092,.06*shift,.016*breath]
      const pitch=1.38, height=ankle(pitch)
      p.footR=[-.165,height,both?-.358:-.375]
      p.footL=both?[.165,height,-.358]:[.235,.1,.367]
      p.bootR=[pitch,0,0]
      p.bootL=both?[pitch,0,0]:[0,.25,0]
      p.kneeR=[-.06,-.7,.7]
      p.kneeL=both?[.06,-.7,.7]:[.57,.25,1]
      p.right=[-.192,both?.452:.49,both?.225:.25]
      p.left=both?[.192,.452,.225]:[.305,.686,.258]
      return
    }
    case 'sit':
      p.pelvis=[0,.125,-.085]
      p.body=[-.12+.013*breath,.045,.07]
      p.head=[.24,.073*shift,-.05]
      p.footR=[-.206,ankle(-1.064),.718]
      p.bootR=[-1.064,-.14,0]
      p.footL=[.32,.1,.374]
      p.kneeR=[-.22,1,.16]
      p.kneeL=[.28,1,.31]
      p.right=[-.404,.068,-.289]
      p.left=[.267,.613,.2]
      p.elbowR=[-1,.15,-.53]
      return
    case 'bench':
    case 'edge':{
      const bracing=stance==='edge'
      p.pelvis=[.006*shift,.55,-.24]
      p.body=[(bracing?.235:.114)+.015*breath,.027*shift,0]
      p.head=[(bracing?.071:-.091)-.01*breath,.094*shift,0]
      p.footR=[-.174,.1,bracing?.115:.195]
      p.footL=[.161,.1,bracing?.18:.284]
      p.right=bracing?[-.343,.519,-.18]:[-.188,.689,.091]
      p.left=bracing?[.343,.519,-.18]:[.174,.687,.096]
      return
    }
    case 'lie':
    case 'sleep':{
      const asleep=stance==='sleep'
      const blanket=asleep?.026:0
      p.pelvis=[0,.181+blanket,0]
      p.body=[-1.551+.008*breath,0,0]
      p.head=[.117-.006*breath,asleep?-.71:.09*shift,.018]
      p.footR=[-.197,ankle(-1.301)+blanket,.864]
      p.footL=[.193,ankle(-1.267)+blanket,asleep?.787:.853]
      p.bootR=[-1.301,-.107,-.24]
      p.bootL=[-1.267,.093,.23]
      p.kneeR=[-.25,1,.04]
      p.kneeL=[asleep?.57:.25,1,.04]
      p.elbowR=[-1,.05,0]
      p.elbowL=[1,.05,0]
      p.right=asleep?[-.034,.418+.006*breath,-.157]:[-.423,.062,.041]
      p.left=asleep?[.079,.434+.006*breath,-.272]:[.383,.062,.068]
      return
    }
    default:gait(p,stance,t)
  }
}

// Move the feet underneath the centre of mass before straightening the knees.
// Keep the last placement planted for the push up. The same samples in
// reverse can be used for lowering the body onto a seat or the ground.
function plant(p:Pose,from:Pose,to:Pose,r:number,l:number,height:number){
  p.bootR=lerp(from.bootR,to.bootR,r)
  p.bootL=lerp(from.bootL,to.bootL,l)
  p.footR=lerp(from.footR,to.footR,r)
  p.footL=lerp(from.footL,to.footL,l)
  p.footR[1]=ankle(p.bootR[0])+height*sin(PI*r)
  p.footL[1]=ankle(p.bootL[0])+height*sin(PI*l)
}

function reference(stance:Stance){
  const p=pose()
  base(p,stance,0)
  return p
}
const standing=reference('stand'), seated=reference('sit'), supine=reference('lie')
const bench=reference('bench'), edge=reference('edge')
// Leave a boot's length between the shins and the seat on standing.
const clearSeat=reference('stand')
for(const v of [clearSeat.pelvis,clearSeat.footR,clearSeat.footL,clearSeat.right,clearSeat.left])v[2]+=.105
const relaxedR:V=[-.78,-.86,-.55],relaxedL:V=[.78,-.86,-.55]

function sitUp(p:Pose,t:number){
  p.pelvis=lerp(supine.pelvis,seated.pelvis,ease(t))
  p.body=keys(t,[0,supine.body],[.32,[-1.19,-.068,.031]],[1,seated.body])
  p.head=keys(t,[0,supine.head],[.29,[.51,.065,.038]],[1,seated.head])
  p.kneeR=lerp(supine.kneeR,seated.kneeR,ease(t))
  p.kneeL=lerp(supine.kneeL,seated.kneeL,ease(t))
  plant(p,supine,seated,ease((t-.11)/.56),ease((t-.31)/.57),.048)
  p.right=keys(t,[0,supine.right],[.34,[-.421,.067,-.219]],[.71,seated.right])
  p.left=keys(t,[0,supine.left],[.32,[.441,.226,.014]],[.68,[.425,.575,.112]],[1,seated.left])
  p.elbowR=lerp(supine.elbowR!,seated.elbowR!,ease(t))
  p.elbowL=lerp(supine.elbowL!,relaxedL,ease((t-.41)/.59))
}

function groundRise(p:Pose,t:number){
  // Brace with the right palm and tuck the feet. Release the palm as the
  // chest travels forward over the knees, using the arms for balance.
  p.pelvis=keys(t,[0,seated.pelvis],[.24,[-.065,.164,-.224]],[.45,[-.044,.329,-.279]],
    [.69,[.014,.625,-.154]],[1,standing.pelvis])
  p.body=keys(t,[0,seated.body],[.28,[.35,-.113,.13]],[.58,[.739,.027,.03]],[1,standing.body])
  p.head=keys(t,[0,seated.head],[.35,[-.036,.091,0]],[.65,[-.35,0,0]],[1,standing.head])
  plant(p,seated,standing,ease(t/.4),ease((t-.14)/.32),.078)
  p.kneeR=keys(t,[0,seated.kneeR],[.4,[-.51,.58,.65]],[.85,standing.kneeR])
  p.kneeL=keys(t,[0,seated.kneeL],[.4,[.5,.58,.65]],[.85,standing.kneeL])
  p.right=keys(t,[0,seated.right],[.24,[-.443,.076,-.267]],[.47,[-.49,.183,.003]],
    [.72,[-.412,.809,.438]],[1,standing.right])
  p.left=keys(t,[0,seated.left],[.36,[.399,.675,.304]],[.61,[.324,.819,.493]],[1,standing.left])
  p.elbowR=lerp(seated.elbowR!,relaxedR,ease((t-.24)/.36))
  p.elbowL=keys(t,[0,relaxedL],[.31,[1,.19,-.38]],[.73,relaxedL])
}

function seatRise(p:Pose,from:Pose,t:number){
  p.pelvis=keys(t,[0,from.pelvis],[.24,[-.008,.551,-.193]],[.54,[.019,.661,.026]],[1,clearSeat.pelvis])
  p.body=keys(t,[0,from.body],[.39,[.742,0,-.024]],[1,standing.body])
  p.head=keys(t,[0,from.head],[.46,[-.394,0,0]],[1,standing.head])
  p.kneeR=lerp(from.kneeR,standing.kneeR,ease(t))
  p.kneeL=lerp(from.kneeL,standing.kneeL,ease(t))
  plant(p,from,clearSeat,ease(t/.21),ease((t-.17)/.19),.016)
  if(from===edge){
    p.right=keys(t,[0,edge.right],[.33,[-.348,.52,-.15]],[.61,[-.41,.661,.177]],[1,clearSeat.right])
    p.left=keys(t,[0,edge.left],[.33,[.348,.52,-.15]],[.61,[.41,.661,.177]],[1,clearSeat.left])
  }else{
    p.right=keys(t,[0,bench.right],[.32,[-.231,.685,.189]],[.61,[-.383,.824,.432]],[1,clearSeat.right])
    p.left=keys(t,[0,bench.left],[.32,[.231,.69,.203]],[.61,[.387,.813,.429]],[1,clearSeat.left])
  }
  p.elbowR=p.elbowL=undefined
}

export function rise(p:Pose,from:'sit'|'lie'|'bench'|'edge',t:number){
  if(from==='lie'){
    if(t<.42)sitUp(p,t/.42)
    else groundRise(p,(t-.42)/.58)
  }else if(from==='sit')groundRise(p,t)
  else seatRise(p,from==='bench'?bench:edge,t)
}
