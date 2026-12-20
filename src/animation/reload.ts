import {lock,muzzle,support,trigger} from './gun'
import {ball,box,fixed,rod,type Builder} from './models'
import {ease,keys,lerp,mix,point,put} from './motion'
import type {Clip,Pose,V} from './types'

const category='Flintlock'
const {sin,cos,PI}=Math
const tau=2*PI
const zero:V=[0,0,0],rest:V=[0,.014,.48]
const ramp=(t:number,a:number,b:number)=>ease((t-a)/(b-a))
const pulse=(t:number,a:number,b:number,c:number)=>ramp(t,a,b)-ramp(t,b,c)

export const props:Record<string,Builder>={
  'flint-rod':fixed(g=>{
    rod(g,0xc48841,zero,[0,0,.906],.011,.014)
    rod(g,0x734122,[.007,.007,0],[.009,.009,.882],.002)
    rod(g,0xffce79,zero,[0,0,.048],.013)
    rod(g,0xcca15d,[0,0,.835],[0,0,.904],.016,.02)
    for(const z of [.048,.827,.842,.887])rod(g,0x614124,[0,0,z],[0,0,z+.005],.0165)
    ball(g,0xe7bc65,[0,0,.905],[.02,.02,.009])
  }),
  'flint-wrap':fixed(g=>{
    rod(g,0xe8c580,[0,-.046,0],[0,.092,0],.021,.026)
    rod(g,0xf5dea2,[0,.092,0],[.01,.118,0],.025,.008)
    rod(g,0xb99354,[0,.071,0],[0,.078,0],.027)
    rod(g,0xf7deae,[-.011,-.036,.01],[.008,.065,.024],.004)
  }),
  'flint-rag':fixed(g=>{
    // A folded piece of linen, with the last corner hanging over the stock.
    const flax=0xf9edc8
    box(g,flax,[0,.018,0],[.116,.036,.168],[0,.13,0])
    for(let i=0;i<10;i++){
      const z=-.074+i*.016
      const edge=.078+.012*sin(i*1.9)
      const loose=.128+.027*cos(i*.72)
      const color=i===1||i===8?0x47746d:i%2?0xdfd1a9:flax
      rod(g,color,[0,.024,z],[edge,.007,z],.014,.012)
      rod(g,color,[edge,.007,z],[edge+.023,-loose,z+.004],.012,.011)
      rod(g,color,[edge+.023,-loose,z+.004],[edge+.025,-loose-.014,z],.004,.001)
    }
  })
}

function anchor(local:V,world:V,rotation:V):V{
  const v=point(zero,rotation,local)
  return [world[0]-v[0],world[1]-v[1],world[2]-v[2]]
}

// Light plays across the lock as the figure rolls the piece in both palms.
// Lift from the elbows, follow the length with the gaze, then lower it.
function inspect(p:Pose,t:number){
  const lift=pulse(t,.06,.335,.957)
  const gaze=pulse(t,.414,.706,.91)
  const turn=pulse(t,.129,.34,.58)-pulse(t,.452,.725,.928)
  p.pelvis=[-.028*gaze,.956-.023*lift,0]
  p.body=[.072+.084*lift,.076+.215*gaze,-.033*turn]
  p.head=[.463-.235*lift+.072*turn,-.273+.891*gaze,.166*turn]
  const rot:V=[-.8-.58*gaze,1.086+.21*lift,-.138+1.063*turn]
  const hold:V=[-.021-.041*gaze,1.073+.211*lift+.041*gaze,.415+.045*lift]
  const pos=anchor([0,.046,.506],hold,rot)
  const grip=lerp(support,[.019,.023,.828],gaze)
  put(p,'long-gun',pos,rot,trigger,grip)
  put(p,'flint-rod',point(pos,rot,rest),rot)
  p.target=point(pos,rot,lerp(lock,[0,.082,1.116],gaze))
}

function maintain(p:Pose,t:number){
  put(p,'bench',[0,0,-.26])
  const lean=pulse(t,.038,.24,.52)+pulse(t,.534,.716,.961)
  const roll=pulse(t,.427,.563,.885)
  const along=keys(t,[0,[.116,0,0]],[.145,[.137,0,0]],[.244,[.61,0,0]],
    [.332,[.254,0,0]],[.413,[.596,0,0]],[.571,[.129,0,0]],[.682,[.389,0,0]],
    [.756,[.274,0,0]],[.827,[.496,0,0]],[.944,[.12,0,0]],[1,[.116,0,0]])[0]
  const wipe=ramp(t,0,.152)-ramp(t,.86,1)
  p.pelvis[0]=.014*lean
  p.body=[.192+.181*lean,.296*(along-.36),.023*roll]
  p.head=[.476-.128*lean,1.04*(along-.48),.069*roll]
  p.elbowR=[-1,-.16,-.51]
  const rot:V=[-1.199+.14*lean,1.368,-.073+.756*roll]
  const hold:V=[-.004,.786+.03*roll,.136+.023*lean]
  const pos=anchor([0,.034,.508],hold,rot)
  put(p,'long-gun',pos,rot,undefined,[.017,.025,.819])
  put(p,'flint-rod',point(pos,rot,rest),rot)
  const contact=point(pos,rot,[0,.093+.027*ramp(along,.238,.34),along])
  p.target=contact
  const cloth=lerp([-.445,.714,.208],contact,wipe)
  cloth[1]+=.17*sin(PI*wipe)
  put(p,'flint-rag',cloth,lerp([-.74,.18,.134],rot,wipe),[0,.055,0])
}

// A single staged, noninteractive performance. The hand changes purchase
// during the long vertical gesture. Keep the wooden rod in its own frame
// so the wrist can slip along it without moving the whole prop.
const rodBeats:[number,V][]=[
  // Rod origin, hand along rod, lateral arc.
  [.411,[.48,.81,0]],[.467,[1.022,.81,0]],[.493,[1.022,.405,0]],
  [.535,[1.481,.405,0]],[.566,[1.529,.275,1]],[.597,[1.44,.407,0]],
  [.651,[.991,.407,0]],[.671,[.991,.825,0]],[.716,[.542,.825,0]],
  [.735,[.686,.825,0]],[.751,[.543,.825,0]],[.783,[1.014,.825,0]],
  [.808,[1.014,.411,0]],[.839,[1.483,.411,0]],[.854,[1.514,.315,1]],
  [.872,[1.415,.411,0]],[.892,[.93,.411,0]],[.91,[.93,.811,0]],
  [.939,[.48,.811,0]]
]

function reload(p:Pose,t:number){
  const settle=ramp(t,0,.123)-ramp(t,.937,1)
  const high=pulse(t,.408,.526,.64)+pulse(t,.757,.838,.905)
  const dip=pulse(t,.113,.196,.294)+pulse(t,.675,.716,.746)+pulse(t,.728,.753,.785)
  const breath=sin(tau*t*4)
  p.pelvis=[-.017*settle-.025*high,.957-.024*settle-.018*dip+.022*high,0]
  p.body=[.073+.073*settle+.125*dip-.102*high+.01*breath,
    .077+.134*settle-.274*pulse(t,.14,.209,.269),.066*settle-.14*high]
  p.head=[.443-.316*settle+.472*dip-.471*high,-.24-.16*settle+.34*high,.053*breath]
  p.elbowR=lerp([-.78,-.86,-.55],[-1,-.151,.073],ramp(t,.316,.449)-ramp(t,.91,.974))
  const rot=lerp([-.8,1.086,-.138],[-1.504,-.233,.101],settle)
  // Pivot around the support palm, then shift the weight onto the butt.
  const grip=lerp(support,[.017,.031,1.005],settle)
  const upright:V=[.184,.017,.354]
  const palm=lerp([.144,1.136,.469],point(upright,[-1.504,-.233,.101],[.017,.031,1.005]),settle)
  palm[1]+=.124*sin(PI*settle)
  const pos=anchor(grip,palm,rot)
  const handOff:V=[-.024,.035,.868]
  const held=lerp(trigger,handOff,settle)
  const both=t<.123||t>.975
  put(p,'long-gun',pos,rot,both?held:undefined,grip)
  const [along,slide,arc]=keys(t,...rodBeats)
  const across=ramp(t,.535,.597)-ramp(t,.839,.872)
  const where=point(pos,rot,[-.168*arc,mix(rest[1],muzzle[1],across)-.072*arc,along])
  const tilt:V=[rot[0]+.21*arc,rot[1]-.51*arc,rot[2]]
  const grasp:V=[0,0,slide]
  const rodInHand=t>=.411&&t<=.939
  put(p,'flint-rod',where,tilt,rodInHand?grasp:undefined)
  const tip=point(pos,rot,muzzle)
  const hand=point(where,tilt,grasp)
  p.target=rodInHand?hand:tip
  if(both||rodInHand)return
  const stock=point(pos,rot,held)
  if(t<.411){
    const fold:V=[-.195,1.076,.168]
    p.right=keys(t,[.123,stock],[.181,fold],[.218,[-.322,1.196,.209]],
      [.258,[-.213,1.52,.29]],[.299,[-.248,1.629,.387]],
      [.337,[tip[0]-.035,tip[1]+.054,tip[2]]],[.357,[tip[0]-.013,tip[1]+.018,tip[2]]],
      [.383,[-.252,1.364,.488]],[.411,hand])
    p.right[0]-=.048*sin(PI*ramp(t,.123,.181))
    if(t>.176&&t<.373){
      const bundle=put(p,'flint-wrap',p.right,[.37+2.17*ramp(t,.259,.34),.23,-.289],zero)
      const size=ramp(t,.176,.194)-ramp(t,.338,.373)
      bundle.scale=[size,size,size]
    }
  }else{
    const release=ramp(t,.939,.975)
    p.right=lerp(hand,stock,release)
    p.right[0]-=.18*sin(PI*release)
  }
}

export const actions:Clip[]=[
  {id:'gun-reload',category,name:'Reload the long gun',stance:'stand',duration:16.8,mode:'once',
    focus:[0,1.146,.201],sample:reload,breaks:[.128,.394,.941],
    events:[{at:.123,name:'stock rests'},{at:.258,name:'lift hand'},{at:.411,name:'take rod'},
      {at:.566,name:'high arc'},{at:.716,name:'press'},{at:.854,name:'recover'},{at:.939,name:'settle'}]},
  {id:'gun-inspect',category,name:'Inspect the long gun',stance:'stand',duration:4.98,mode:'once',
    breaks:[.402,.855],sample:inspect,
    events:[{at:.34,name:'turn to light'},{at:.706,name:'look along stock'},{at:.957,name:'lower'}]},
  {id:'gun-maintain',category,name:'Polish the long gun',stance:'bench',duration:6.44,
    focus:[0,.77,.155],breaks:[.145,.571,.944],sample:maintain,
    events:[{at:.145,name:'cloth touches'},{at:.244,name:'long stroke'},{at:.571,name:'turn stock'},
      {at:.827,name:'last pass'},{at:.921,name:'lift cloth'}]}
]
