import * as T from 'three'
import {ball,box,fixed,rod,type Builder} from './models'
import {ease,keys,lerp,mix,point,put} from './motion'
import {backHeight,props as animals} from './animals'
import type {Clip,Pose,V} from './types'

const {sin,cos,PI}=Math, tau=PI*2
const zero:V=[0,0,0], knifeGrip:V=[0,.205,0]
const brass=0xcf9250, umber=0x56301c, linen=0xddd1a1

// The blade vertex at the local origin is also the point on the animal's
// coat used to author contact, independently of the angle of the wrist.
const knife=fixed(g=>{
  const profile=new T.Shape()
  profile.moveTo(0,0)
  profile.lineTo(.021,.142)
  profile.lineTo(-.02,.142)
  profile.lineTo(-.023,.066)
  profile.quadraticCurveTo(-.022,.029,0,0)
  const steel=new T.ExtrudeGeometry(profile,{depth:.006,bevelEnabled:false,curveSegments:6})
  steel.translate(0,0,-.003)
  g.add(new T.Mesh(steel,new T.MeshLambertMaterial({color:0xbac4c6})))
  for(const s of [-1,1]){
    rod(g,0x758089,[.004,.033,s*.003],[.011,.136,s*.003],.001,.004)
    for(const y of [.164,.24])ball(g,brass,[0,y,s*.019],[.005,.005,.004])
  }
  box(g,brass,[.006,.141,0],[.074,.011,.036])
  rod(g,umber,[0,.142,0],[0,.26,0],.021,.018)
  rod(g,brass,[0,.258,0],[0,.273,0],.024,.023)
})

const sheath=fixed(g=>{
  rod(g,0x71371f,[0,-.011,0],[0,.138,0],.018,.034)
  rod(g,0x4e2818,[0,.107,0],[0,.139,0],.035)
  box(g,0x823e1a,[.027,.108,-.019],[.058,.081,.023])
  for(let i=0;i<7;i++)ball(g,linen,[0,.014+.014*i,.02+.0016*i],[.002,.005,.003])
})

const parcel=fixed(g=>{
  // Preserve a clean silhouette in the harvesting study with a dressed,
  // wrapped cut and a flax tie rather than an exposed wound.
  ball(g,0x8c4934,[0,0,0],[.119,.055,.082])
  box(g,0xd1b081,[0,0,0],[.161,.103,.146],[.027,.069,.021])
  box(g,0xcba675,[0,.046,.021],[.161,.02,.072],[-.034,.049,.062])
  for(const x of [-.042,.042]){
    box(g,umber,[x,0,0],[.008,.118,.154])
    ball(g,linen,[x,.06,.005],[.014,.009,.012])
  }
})

// A loose fold of fur rooted at the cut. Its long axis follows the
// supporting hand. Staggered guard hair tips break up the top edge.
function flap(color:number){
  return fixed(g=>{
    for(let i=0;i<14;i++){
      const x=(i-6.5)*.011, h=.14+.019*sin(i*7)
      const dye=i%3===1?color:color===0xa56437?0x84502f:0xbbab90
      rod(g,dye,[x,0,.016*cos(i)], [x*.54,h,.011*sin(i*1.6)],.018,.007)
      rod(g,linen,[x,.014,-.008],[x*.53,h-.012,-.017],.013,.006)
    }
  })
}
function half(id:string):Builder{
  return g=>{
    const nested=new T.Group()
    if(id==='dressed-cut')parcel(nested)
    else animals[id](nested)
    nested.scale.setScalar(.48)
    g.add(nested)
  }
}

// Curl the outer edges down over the animal's flank. Retain that curl
// through the lift, with the same arc used to locate the thumbs.
function drape(x:number,z:number){
  return -.275*x*x-2.09*z*z
}
function looseHide(scale:number):Builder{
  return group=>{
    const hide=new T.Group()
    animals.pelt(hide)
    for(const mesh of hide.children){
      if(!(mesh instanceof T.Mesh))continue
      const pos=mesh.geometry.attributes.position
      for(let i=0;i<pos.count;i++){
        pos.setY(i,pos.getY(i)+drape(pos.getX(i),pos.getZ(i)))
      }
      mesh.geometry.computeVertexNormals()
    }
    hide.scale.setScalar(scale)
    group.add(hide)
  }
}
export const props:Record<string,Builder>={
  'hunting-knife':knife,'knife-sheath':sheath,'dressed-cut':parcel,
  'deer-fold':flap(0xa56437),'hare-fold':flap(0xd4c6af),
  'loose-hide':looseHide(1),'small-loose-hide':looseHide(.48),
  'small-hide':half('pelt'),'small-roll':half('pelt-roll'),'small-cut':half('dressed-cut')
}

const pulse=(t:number,a:number,b:number,c:number,d:number)=>ease((t-a)/(b-a))-ease((t-c)/(d-c))
const belt=(p:Pose):V=>point(p.pelvis,p.body,[-.284,-.093,.084])
const beltTurn:V=[-.13,0,.17]
function draw(p:Pose,t:number){
  const reach=pulse(t,0,.237,.48,.932)
  p.body[2]-=.084*reach
  p.body[1]-=.148*reach
  p.head=[-.057+.48*reach,-.58*reach,.14*reach]
  const origin=belt(p)
  put(p,'knife-sheath',origin,beltTurn)
  const tip=keys(t,[0,origin],[.247,origin],
    [.446,point(origin,beltTurn,[0,.19,0])],[.668,[-.299,1.037,.333]],[1,[-.058,1.128,.502]])
  const angle=keys(t,[0,beltTurn],[.446,beltTurn],[.68,[-.26,.13,.58]],[1,[-.44,.06,1.22]])
  p.elbowR=[-.52,.23,-1]
  p.target=origin
  const handle=point(tip,angle,knifeGrip)
  p.right=lerp(p.right,handle,ease(t/.221))
  const blade=put(p,'hunting-knife',tip,angle,t<.221?undefined:knifeGrip)
  blade.hold='draw'
  blade.gripWeight=ease((t-.04)/.181)
}

type Size='deer'|'hare'
function station(p:Pose,size:Size){
  const small=size==='hare', k=small?.48:1, z=small?.431:.562
  put(p,size,[0,0,z])
  return {small,k,z,fur:(x:number,offset=0):V=>[x,backHeight(small,x,offset),z+offset]}
}

// Staggered descent and recovery. The sole rolls over the front of the
// boot before the knee bears weight. The two feet never slide together.
function lower(p:Pose,t:number,size:Size){
  const {small,z}=station(p,size)
  p.target=[0,small?.16:.34,z]
  const drop=ease((t-.09)/.75), bend=pulse(t,0,.485,.633,.949)
  p.pelvis=keys(t,[0,[0,.967,0]],[.19,[.058,.893,-.078]],
    [.51,[.028,.629,-.228]],[.78,[-.032,.516,-.172]],[1,[0,.49,-.145]])
  p.body=[.048+.392*drop+.441*bend,.105*bend,-.087*sin(t*tau)]
  p.head=[-.076+.311*drop+.114*bend,-.076*bend,.015]
  for(const side of [-1,1]){
    const phase=ease((t-(side<0?.05:.35))/.47)
    const pitch=phase*1.38
    const foot:V=[side*mix(.131,.165,phase),
      .1*cos(pitch)+.233*sin(pitch)+.059*sin(PI*phase),mix(side*.052,-.358,phase)]
    const boot:V=[pitch,side*.073*(1-phase),0]
    const knee:V=[side*.06,-.7*phase,1-.3*phase]
    if(side<0){p.footR=foot;p.bootR=boot;p.kneeR=knee}
    else{p.footL=foot;p.bootL=boot;p.kneeL=knee}
  }
  p.right=point(p.pelvis,p.body,[-.32,-.125+.213*drop,.13+.235*bend+.096*drop])
  p.left=point(p.pelvis,p.body,[.307,-.16+.261*drop,.128+.235*bend+.084*drop])
  put(p,'knife-sheath',belt(p),beltTurn)
  put(p,'hunting-knife',belt(p),beltTurn)
}

type Cut='open'|'trim'|'pull'|'harvest'
function work(p:Pose,t:number,size:Size,kind:Cut){
  const {small,k,fur}=station(p,size)
  const open=kind==='open', pull=kind==='pull', harvest=kind==='harvest'
  const stroke=open?ease((t-.277)/.479):ease((t-.159)/.439)
  const recover=open?0:ease((t-.623)/.368)
  const contact=open?pulse(t,0,.277,.756,1):pulse(t,0,.159,.598,.991)
  const tension=pulse(t,.039,.234,.578,.902)
  const shift=stroke-recover
  const reach=small?1.069:.865
  p.body=[reach+.072*contact-.057*shift-.08*tension*(pull?1:0),
    .088-.174*shift,.076*shift-.05]
  p.head=[.31-.094*contact,.122-.263*shift,.036*sin(tau*t)]
  p.elbowR=harvest?[-1,-.21,-.58]:[-.74+.24*shift,-.45-.44*shift,-1]
  p.elbowL=[1,-.28,-.74]

  // Keep the blade at coat height for the working stroke and lift it clear
  // on the return. A longer first opening is followed by short draw cuts.
  const x=k*mix(open?.168:harvest?.038:.053,open?-.243:harvest?-.143:-.17,shift)
  const offset=k*(harvest?mix(.078,-.076,shift):-.058+.042*sin(shift*PI))
  const target=p.target=fur(x,offset)
  const height=open?.172:harvest?.152:.096
  const tip=point(target,zero,[-.035*(1-contact),height*(1-contact),-.015*(1-contact)])
  const angle:V=[-.56+.16*contact-(pull?.19:0),.11-.15*shift,(harvest?.188:.66)+.19*shift]
  put(p,'hunting-knife',tip,angle,knifeGrip).hold=harvest?'portion':pull?'tension':small?'fine':undefined

  const edge=fur((open?.279:.192)*k,.006*k)
  if(pull){
    const rotation:V=[-.132-.438*tension,.21,-.382-.457*tension]
    const length=k*(.75+.83*tension)
    const fold=put(p,size+'-fold',edge,rotation)
    fold.scale=[k,length,k]
    p.left=point(edge,rotation,[0,.132*length,.014])
  }else{
    p.left=point(edge,zero,[.014,.043-.011*tension,-.005])
  }
}

function separate(p:Pose,t:number,size:Size){
  const {small,k,z}=station(p,size)
  const grip=.207*k, lift=ease((t-.25)/.608)
  p.body=[mix(small?1.141:.94,.237,lift)+.062*sin(t*tau),-.055*sin(t*tau),.041*sin(t*tau)]
  p.head=[.211+.089*lift,.089*sin(t*tau),-.027]
  const start:V=[0,small?.168:.345,z]
  const at=keys(t,[0,start],[.25,start],[.454,[.021,start[1]+.163,z-.028]],
    [.539,[.048,start[1]+.216,z+.006]],[.84,[.012,.746,.436]],[1,[0,.681,.379]])
  const turn:V=[.983*lift,.09*sin(t*tau),.12*sin(PI*lift)]
  const hold=.029+k*drape(.207,-.111)
  put(p,small?'small-loose-hide':'loose-hide',at,turn)
  p.target=at
  for(const hand of [-1,1]){
    const target=point(at,turn,[hand*grip,hold,-.111*k])
    const pos=lerp([hand*.298,.544,.237],target,ease(t/.227))
    if(hand<0)p.right=pos
    else p.left=pos
  }
}

function roll(p:Pose,t:number,size:Size){
  const small=size==='hare',k=small?.48:1
  const turn=ease((t-.182)/.559), lift=ease((t-.796)/.197)
  p.body=[mix(1.354-.089*turn,.469,lift),-.036*sin(t*tau),.025]
  p.head=[.053+.145*lift,.056*sin(tau*t),-.038]
  const far=small?.494:.611, front=far-.324*k
  const z=mix(far,front,turn)
  const press=.013*sin(PI*turn*3)
  // Advance the roll over the remaining flat hide; volume grows with the
  // square root of the length rolled. The final grip raises it for packing.
  const radius=.096*Math.sqrt(turn)*k
  const at:V=lerp([0,radius,z],[0,.532,.37],lift)
  const grip=.198*k
  p.target=at
  if(turn<.997)put(p,small?'small-hide':'pelt',[0,.006,(front+z)*.5]).scale=[1,1,1-turn]
  if(turn>.001){
    const bundle=put(p,small?'small-roll':'pelt-roll',at,[tau*(1-turn),0,0])
    bundle.scale=[1,Math.sqrt(turn),Math.sqrt(turn)]
  }
  for(const side of [-1,1]){
    const grasp=point(at,zero,[side*grip,.046+radius*.73+press,.021+.028*sin(3*PI*turn)])
    const palm=lerp([side*.24,.295,.431],grasp,ease(t/.17))
    if(side<0)p.right=palm
    else p.left=palm
  }
}

function gather(p:Pose,t:number,size:Size){
  const {small,k,z}=station(p,size)
  const raise=pulse(t,.167,.455,.55,.8)
  const turn=pulse(t,.423,.77,.793,1)
  p.body=[mix(small?1.06:.891,small?1.404:1.316,turn)-raise*.473,-.621*turn,.134*turn]
  p.head=[.259,.058-.198*turn,-.055]
  const from:V=[-.065,small?.194:.392,z]
  const to:V=[small?-.384:-.454,.06*k,.238]
  const at=keys(t,[0,from],[.179,from],[.404,[-.098,.644,.377]],
    [.517,[-.186,.573,.334]],[.77,to],[1,to])
  p.target=to
  put(p,small?'small-cut':'dressed-cut',at,[.071*raise,-.796*ease((t-.423)/.347),0])
  const well=pulse(t,0,.179,.769,.96)
  p.right=lerp([-.313,.415,.269],point(at,zero,[-.035,.036+.03*k,0]),well)
  p.left=keys(t,[0,[.218,.432,.233]],[.178,[.119,from[1]+.047,z]],
    [.393,[.077,.593,.389]],[.662,[.261,.45,.302]],[1,[.189,.37,.235]])
}

function carry(p:Pose,t:number,size:Size){
  const small=size==='hare',sway=sin(tau*t)
  const pitch:V=[.13+.051*sway,.057*sway,.044*cos(tau*t)]
  const at=point(p.pelvis,p.body,[0,.238,.328+.014*sway])
  p.target=at
  const grip=small?.108:.231
  put(p,small?'small-roll':'pelt-roll',at,pitch,[-grip,-.036,.033],[grip,-.036,.033])
}

export const actions:Clip[]=[{
  id:'draw-knife',name:'Draw the hunting knife',category:'Field dressing',duration:2.1,
  stance:'stand',mode:'once',events:[{at:.221,name:'grasp'},{at:.446,name:'clear sheath'}],sample:draw
}]
for(const size of ['deer','hare'] as const){
  const add=(id:string,name:string,seconds:number,act:(p:Pose,t:number,size:Size)=>void,
    cues:[number,string][],once=true)=>{
    const carryBundle=act===carry, entry=id==='kneel'||id==='rise'
    actions.push({
      id:id+'-'+size,name:name+' · '+(size==='deer'?'Deer':'Hare'),category:'Field dressing',
      duration:seconds*(size==='hare'?.91:1),mode:once?'once':'loop',
      stance:carryBundle?'laden':'knees',breaks:once?[.965]:[.039,.934],
      events:cues.map(([at,name])=>({at,name})),focus:carryBundle?[0,.93,0]:entry?[0,.866,.273]:[0,.519,.345],
      sample(p,t){act(p,t,size)}
    })
  }
  add('kneel','Kneel beside game',2.71,lower,[[.85,'kneel']])
  add('open','Begin skinning',3.26,(p,t,s)=>work(p,t,s,'open'),[[.277,'set blade'],[.756,'draw free']])
  add('skin','Short skinning strokes',1.75,(p,t,s)=>work(p,t,s,'trim'),[[.159,'set blade'],[.598,'cut']],false)
  add('pull','Pull the hide taut',2.36,(p,t,s)=>work(p,t,s,'pull'),[[.234,'tension'],[.598,'release']],false)
  add('lift','Separate and lift pelt',3.9,separate,[[.227,'grasp'],[.539,'separate'],[.84,'lift']])
  add('roll','Roll the pelt',3.81,roll,[[.182,'fold'],[.741,'bundle'],[.94,'pick up']])
  add('harvest','Portion the meat',2.41,(p,t,s)=>work(p,t,s,'harvest'),[[.159,'set blade'],[.598,'portion']],false)
  add('gather','Gather wrapped cuts',3.13,gather,[[.179,'grasp'],[.404,'lift'],[.77,'set down']])
  add('rise','Stand after dressing',2.81,(p,t,s)=>lower(p,1-t,s),[[.175,'push up'],[.939,'stand']])
  add('carry','Carry rolled hide',1.28,carry,[[0,'right-step'],[.5,'left-step']],false)
}
