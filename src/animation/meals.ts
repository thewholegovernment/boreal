import * as T from 'three'
import {ball,box,fixed,rod,type Builder} from './models'
import {ease,keys,mouth,point,put} from './motion'
import type {Clip,Pose,V} from './types'

const {sin,cos,PI}=Math, tau=2*PI
const honey=0xd5914f, walnut=0x64371d, brass=0xc58d49, tin=0xb5bec3
const berry=0xb92f33, aqua=0x78d7d8
const zero:V=[0,0,0]

// In section, [radius,y] follows the outside from base to lip, then the
// inside back down. The eating edge or spout of every item is its pivot.
function turned(g:T.Group,color:number,rings:[number,number][],center:V=zero,tilt=0){
  const body=new T.LatheGeometry(rings.map(r=>new T.Vector2(...r)),24)
  const mesh=new T.Mesh(body,new T.MeshLambertMaterial({color}))
  mesh.position.set(...center)
  mesh.rotation.x=tilt
  g.add(mesh)
}
const cup=fixed(g=>{
  const at:V=[0,0,.064]
  turned(g,tin,[[0,-.137],[.055,-.137],[.064,-.004],[.058,-.004],[.05,-.128],[0,-.128]],at)
  for(const y of [0,-.122]){
    const r=.065+.068*y
    turned(g,0x566069,[[r-.009,y-.007],[r,y-.007],[r+.002,y],[r-.003,y+.003],[r-.009,y-.007]],at)
  }
  for(let i=0;i<2;i++){
    const y=i?-.116:-.019
    rod(g,0x8b9290,[-.06,y,.064],[-.121,y,.064],.009)
    ball(g,brass,[-.063,y,.06],[.009,.009,.015])
  }
  rod(g,0x889797,[-.121,-.116,.064],[-.121,-.019,.064],.011)
})
const canteen=fixed(g=>{
  // Lathe the flattened wooden drum around Z and bind both faces with hoops.
  const at:V=[0,-.192,0]
  turned(g,0xb57139,[[0,-.061],[.118,-.061],[.134,-.049],[.134,.049],[.118,.061],[0,.061]],at,PI/2)
  for(const side of [-1,1]){
    const z=side*.041
    turned(g,0x49443f,[[.13,z-.013],[.138,z-.01],[.138,z+.01],[.13,z+.013]],at,PI/2)
    for(let i=-2;i<=2;i++){
      const x=i*.044, h=Math.sqrt(.117**2-x*x)
      box(g,0x774225,[x,-.192,side*.061],[.003,h*2,.002])
    }
    ball(g,brass,[side*.125,-.192,.031],[.014,.01,.012])
  }
  rod(g,walnut,[0,-.084,0],[0,-.007,0],.036,.022)
  turned(g,brass,[[.028,-.026],[.032,-.005],[.026,0],[.016,0],[.016,-.013]])
  rod(g,0x382417,[0,-.008,0],[0,-.006,0],.019)
  for(const s of [-1,1]){
    rod(g,0x744423,[s*.11,-.126,.012],[s*.085,-.04,0],.011)
    rod(g,0x744423,[s*.085,-.04,0],[s*.028,-.041,0],.011)
  }
})
const bread=fixed(g=>{
  // A broken heel with a lighter crumb face and slashed crust.
  ball(g,0x9e4920,[0,-.042,.115],[.078,.074,.132],[-.26,.02,.13])
  ball(g,0xffca79,[0,-.016,.02],[.059,.053,.024],[-.21,.05,0])
  for(let i=0;i<4;i++){
    ball(g,0xed9d48,[.005,.036-.009*i,.06+.04*i],[.063,.014,.016],[.21,.49,.03])
  }
  for(let i=0;i<8;i++){
    ball(g,honey,[.045*sin(9*i),-.017+.039*cos(i),.004],[.005,.007,.004])
  }
})
const berries=fixed(g=>{
  for(let i=0;i<9;i++){
    const a=i*2.4, r=.013*Math.sqrt(i)
    ball(g,i%3?berry:0xda6047,[r*cos(a),.01-.003*i,r*sin(a)],[.019,.019,.019])
  }
  ball(g,0x72953d,[.034,.009,0],[.026,.007,.013],[.15,0,.41])
})
const bowl=fixed(g=>{
  turned(g,0x964c23,[[0,-.083],[.072,-.083],[.115,-.056],[.146,-.004],
    [.149,.021],[.135,.021],[.132,.002],[.101,-.05],[0,-.062]])
  turned(g,honey,[[.142,.011],[.15,.011],[.15,.023],[.136,.023],[.135,.015]])
  turned(g,walnut,[[.134,-.023],[.143,-.013]])
  rod(g,0xcb7331,[0,-.017,0],[0,.002,0],.116,.13)
  for(let i=0;i<17;i++){
    const a=2.4*i,r=Math.sqrt(i)*.028
    box(g,[0x7e9329,0xffb23f,0x884522][i%3],[r*cos(a),.006,r*sin(a)],[.022,.01,.013],[.13,a,.25])
  }
})
const spoon=fixed(g=>{
  ball(g,0xd9a566,[-.025,-.008,.021],[.043,.014,.025],[0,.54,.05])
  rod(g,honey,[-.048,-.009,.035],[-.229,.019,.146],.009,.014)
  ball(g,walnut,[-.226,.019,.145],[.018,.014,.015])
})
export const props:Record<string,Builder>={
  'mess-cup':cup,'travel-flask':canteen,'bread-heel':bread,'handful':berries,
  'stew-bowl':bowl,'stew-spoon':spoon,
  'single-berry':fixed(g=>ball(g,berry,[0,0,.015],[.022,.022,.022])),
  'spoonful':fixed(g=>ball(g,0xf6a54b,[-.022,.005,.022],[.028,.012,.017])),
  'sip':fixed(g=>ball(g,aqua,[0,-.012,.044],[.06,.024,.045])),
  'drip':fixed(g=>ball(g,0x90e4e7,zero,[.007,.016,.007])),
  'wake':fixed(g=>turned(g,0xa6e3d8,[[.148,0],[.145,.004],[.14,0]]))
}

const pulse=(t:number,a:number,b:number,c:number,d:number)=>ease((t-a)/(b-a))-ease((t-c)/(d-c))
function companion(p:Pose,key:string,pos:V,rot:V,k:number,name=key){
  if(k>.001)put(p,key,pos,rot,undefined,undefined,name).scale=[k,k,k]
}
const neck:V=[-.069,-.092,0], base:V=[.101,-.226,.022]

// Level the vessel before lowering it. During contact the spout stays on
// the mouth while the head extends and the vessel turns around that point.
function beverage(p:Pose,t:number,flask:boolean){
  const lift=pulse(t,.108,.405,.65,.91)
  const tilt=pulse(t,.375,.53,.561,.695)
  const swallow=pulse(t,.521,.59,.62,.69)
  p.body[0]+=.059*sin(t*tau)-.087*tilt
  p.body[1]-=.049*lift
  p.head=[.095-.17*lift-.363*tilt+.068*swallow,-.16+.126*lift,.044*lift]
  const lips=p.target=mouth(p)
  const ready=point(p.pelvis,p.body,flask?[-.01,p.pelvis[1]<.7?.465:.399,.41]:[-.207,.294,.369])
  const mid=point(p.pelvis,p.body,flask?[-.057,.523,.443]:[-.141,.441,.435])
  const pos=keys(t,[0,ready],[.103,point(ready,zero,[0,-.026,.013])],
    [.28,mid],[.405,lips],[.65,lips],[.78,mid],[.945,ready],[1,ready])
  const rot:V=[-.05-.33*lift-(flask?1.66:.82)*tilt,.12*(1-lift),-.045*lift]
  if(flask)put(p,'travel-flask',pos,rot,neck,base)
  else put(p,'mess-cup',pos,rot,[-.121,-.068,.064])
}

function food(p:Pose,t:number,kind:'berries'|'bread'|'stew'){
  const stew=kind==='stew', loaf=kind==='bread'
  const bite=pulse(t,.292,.454,.53,.687)
  const chew=pulse(t,.49,.59,.83,.982)*sin(9*tau*t)
  const scoop=pulse(t,0,.165,.202,.307)
  p.body[0]+=.066*scoop+.074*bite-.019*chew
  p.body[1]+=.062*scoop-.084*bite
  p.head=[.39-.314*bite-.255*pulse(t,.54,.688,.834,1)+.035*chew,
    .153-.246*bite-.184*pulse(t,.58,.746,.81,1),-.047*bite+.013*chew]
  const lips=p.target=mouth(p)
  const place=(v:V)=>point(p.pelvis,p.body,v)
  const pause=place([-.205,.325,.411])
  const lift=place([-.124,.503,.41])
  p.elbowR=[-1,-.85,-.22]
  if(loaf){
    const rest=place([-.084,.304,.294])
    const pos=keys(t,[0,rest],[.13,place([-.107,.252,.321])],[.31,lift],
      [.443,lips],[.512,lips],[.636,place([-.148,.44,.398])],[.86,rest],[1,rest])
    put(p,'bread-heel',pos,[-.55*(1-bite),-.52+.28*bite,.068],[-.06,-.052,.127],[.062,-.053,.132])
    return
  }
  // Keep the support hand below the spoon and let the bowl meet it slightly.
  const hold=place([.119,.225+.038*scoop+.036*bite,.374+.029*bite])
  if(stew)put(p,'stew-bowl',hold,[0,-.097,0],undefined,[.09,-.074,0])
  else put(p,'handful',hold,zero,undefined,[.007,-.056,0])
  const dip=point(hold,zero,[0,stew?.014:.029,.013])
  const tip=keys(t,[0,pause],[.09,point(dip,zero,[-.042,.095,0])],
    [.161,dip],[.218,point(dip,zero,[-.042,.006,0])],[.337,lift],
    [.444,lips],[.504,lips],[.651,pause],[1,pause])
  const rot:V=[-.039,.028*bite,-.392*scoop+.113*bite]
  const full=pulse(t,.159,.206,.446,.498)
  if(stew){
    put(p,'stew-spoon',tip,rot,[-.168,.01,.109])
    companion(p,'spoonful',tip,rot,full)
  }else{
    p.right=point(tip,zero,[-.028,-.027,.054])
    companion(p,'single-berry',tip,zero,full)
  }
}

// A shallow bend in the brook. Small rings expand around each disturbance,
// with drops detaching from the hands or the wooden flask on the way up.
function stream(p:Pose,t:number,fill:boolean){
  put(p,'shallows',[0,0,1.413]).scale=[1,1,.837]
  const dip=pulse(t,.018,.245,fill?.516:.331,fill?.893:.617)
  const drink=fill?0:pulse(t,.538,.672,.735,.928)
  // Pivot over the planted knees. Moving forward requires raising the hips.
  p.pelvis=[-.012*dip,.49+.031*dip,-.145+.074*dip]
  p.body=[.39+.812*dip+.123*drink,.048*sin(t*tau),-.032*dip]
  p.head=[.36-.172*dip-.335*drink,.031*sin(t*tau),.028*dip]
  const spot:V=[0,.171,.583]
  p.target=spot
  const rest=point(p.pelvis,p.body,[0,.204,.364])
  const lift:V=[-.022,.551,.497]
  const exit=fill?.536:.338
  if(fill){
    const pos=keys(t,[0,rest],[.14,lift],[.246,spot],[.401,[.028,.134,.639]],
      [exit,spot],[.692,lift],[.913,rest],[1,rest])
    const rot:V=[-.068+1.72*dip+.213*pulse(t,.28,.39,.437,.55),-.115*dip,.021-.48*dip]
    put(p,'travel-flask',pos,rot,neck,base)
  }else{
    const lips=mouth(p)
    const pos=keys(t,[0,rest],[.129,lift],[.223,spot],[.337,spot],[.49,lift],
      [.639,lips],[.719,lips],[.839,lift],[1,rest])
    p.right=point(pos,zero,[-.051,-.05,.056])
    p.left=point(pos,zero,[.051,-.05,.056])
    companion(p,'sip',pos,zero,pulse(t,.23,.298,.672,.721))
    if(t>.56&&t<.792)p.target=lips
  }
  for(let i=0;i<3;i++){
    const a=(t-.214-i*.046)/.227
    if(a>0 && a<1){
      const ring=put(p,'wake',[.028*sin(i*3),.19,.599+i*.019],zero,undefined,undefined,'wake'+i)
      ring.scale=[a*1.14,sin(a*PI),a*1.14]
    }
    const f=(t-exit-.046-i*.023)/.114
    if(f>0 && f<1){
      const drop:V=[.049*cos(5*i),.176+(.091+.068*i)*(1-f*f),.612-.069*f]
      companion(p,'drip',drop,zero,sin(f*PI),'drip'+i)
    }
  }
}

export const actions:Clip[]=[]
function meal(id:string,label:string,duration:number,events:[number,string][],perform:(p:Pose,t:number)=>void){
  for(const seated of [false,true]){
    actions.push({
      id:id+(seated?'-seated':''),name:label+(seated?' · Seated':' · Standing'),
      category:'Meals',stance:seated?'bench':'stand',duration:duration*(seated?1.09:1),
      events:events.map(([at,name])=>({at,name})), breaks:[.034,.951],
      focus:seated?[0,.684,-.01]:[0,.98,.046],
      sample(p,t){
        if(seated)put(p,'bench',[0,0,-.26])
        perform(p,t)
      }
    })
  }
}
meal('eat-berries','Eat berries',3.65,[[.161,'pinch'],[.444,'bite'],[.822,'swallow']],(p,t)=>food(p,t,'berries'))
meal('eat-bread','Bite into bread',4.35,[[.443,'bite'],[.825,'swallow']],(p,t)=>food(p,t,'bread'))
meal('eat-stew','Eat with a spoon',4.9,[[.161,'scoop'],[.444,'taste'],[.842,'swallow']],(p,t)=>food(p,t,'stew'))
meal('drink-cup','Drink from a cup',4.41,[[.405,'sip'],[.59,'swallow']],(p,t)=>beverage(p,t,false))
meal('drink-canteen','Drink from a canteen',5.19,[[.405,'sip'],[.59,'swallow']],(p,t)=>beverage(p,t,true))
actions.push({
  id:'drink-stream',name:'Drink from cupped hands',category:'Meals',stance:'knees',
  duration:5.38,events:[{at:.223,name:'cup water'},{at:.669,name:'sip'}],breaks:[.031,.957],
  focus:[0,.63,.213],sample(p,t){stream(p,t,false)}
},{
  id:'fill-canteen',name:'Fill a canteen',category:'Meals',stance:'knees',mode:'once',
  duration:4.12,events:[{at:.246,name:'submerge'},{at:.536,name:'lift'}],breaks:[.022,.948],
  focus:[0,.63,.213],sample(p,t){stream(p,t,true)}
})
