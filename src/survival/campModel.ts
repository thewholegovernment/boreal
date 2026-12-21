import * as T from 'three'
import {Joinery,hearth,motes} from '../cabin'
import {foundations,type V} from '../animation/models'
import {props as bedding} from '../animation/rest'
import type {Environment} from '../environment'
import {offset,ringAt,ringDistance,type Camp} from './camp'
import type {Fire} from './sim'
import type {Item} from './supplies'
import {models} from './harvestModels'

const {sin,cos,PI}=Math
const bark=0x60402b,ash=0xc79155,twine=0xd6af74,hide=0x78402a
const sides=[-1,1]

// The high edge stands directly above the open side of the bed. Keep the
// entire front clear from the standing eye line down, even at a high pitch.
// A single length of linen bends over the back rail and hangs to the ground.
function fly(){
  const g=new T.Group(),poles=new Joinery(),cloth=new Joinery()
  const point=(u:number,v:number)=>{
    const margin=1-u*u
    const fold=sin(14*u+.8*v)+.5*cos(32*u-2*v)
    if(v<0){
      const hem=-v
      return new T.Vector3(u*(1.35+.093*hem),
        1.658-1.836*hem-.049*margin,-1.05-.191*hem+.052*fold*hem)
    }
    return new T.Vector3(1.35*u,1.658+.529*v-.049*margin+(.029*fold-.114)*sin(PI*v),
      -1.05+1.211*v+.014*margin*v)
  }
  // Three lengths of canvas sewn selvedge to selvedge. The coarse fold
  // pattern stays registered to the seams and the snow masks in Joinery.
  const canvas=[0xd6b786,0xe1c597,0xd7b889]
  for(let i=0;i<24;i++){
    const u=i/12-1,w=(i+1)/12-1
    for(let j=-6;j<7;j++){
      const v=j<0?j/6:j/7,h=j<0?v+1/6:v+1/7
      const a=point(u,v),b=point(w,v),c=point(w,h),d=point(u,h)
      const tint=new T.Color(canvas[Math.floor(i/8)])
      tint.multiplyScalar((.94+.1*cloth.r())*(j<0?.67+.061*j:1))
      if(j<0)cloth.face(a,b,c,d,tint,true)
      else cloth.face(a,d,c,b,tint,true)
    }
  }
  const tie=(u:number,v:number):V=>point(u,v).toArray()
  for(const s of sides){
    for(const u of [s,s/3]){
      for(let j=-6;j<7;j++){
        const v=j<0?j/6:j/7,h=j<0?v+1/6:v+1/7
        const width=u===s?.043:.019
        poles.beam(tie(u,v),tie(u,h),width,width,u===s?0x9e7040:0xb98954)
      }
    }
    const x=1.312*s
    for(const [z,y] of [[.11,2.148],[-1.012,1.615]]){
      poles.beam([1.375*s,-.31,z],[x,y+.123,z],.096,.105,bark,7,.08,ash,.19)
      poles.beam([x,y-.266,z],[x-.104*s,y+.053,z+.056],.067,.061,bark,6,.2,ash)
      for(let i=0;i<3;i++){
        const h=y-.145+.029*i
        poles.beam([x,h,z],[x,h+.023,z],.135,.145,i===1?0x8c532e:twine,7)
      }
    }
    // Guy lines are tucked close to the ends, clear of the bed and fire.
    for(const [a,z] of [[.52,.11],[-1.26,-1.012]]){
      const peg:V=[s*1.553,.155,a]
      poles.beam([s*1.435,-.28,a-.122],[s*1.582,.216,a+.017],.077,.078,bark,6,.16,ash)
      poles.beam(peg,[x,z>0?2.06:1.545,z],.022,.022,twine,5)
      poles.beam(peg,[s*1.525,.081,a-.023],.097,.096,twine,7)
    }
    poles.beam([x,2.143,.11],[x,1.587,-1.021],.075,.097,bark,6)
    // A rolled edge held by leather ties, with the uneven free ends hanging.
    for(let i=0;i<6;i++){
      const u=s*i/6,v=s*(i+1)/6
      poles.beam(tie(u,1),tie(v,1),.108,.121,0xc49961,7,0,0x9b6437)
    }
    for(const x of [s*.89,s*1.24]){
      poles.beam([x,2.17,.16],[x+.054,2.17,.16],.154,.17,hide,8)
      poles.beam([x,2.185,.24],[x-.014,2.018,.2],.045,.025,hide)
    }
  }
  poles.beam([-1.528,2.115,.084],[1.491,2.12,.084],.111,.112,bark,8,0,ash,.094)
  poles.beam([-1.423,1.585,-1.009],[1.442,1.587,-1.009],.097,.11,bark,7,0,ash)
  cloth.add(g).material.side=T.DoubleSide
  poles.add(g)
  return g
}

function blanket(){
  const g=new T.Group(),pillow=new T.Group()
  foundations.bedroll(g)
  bedding['rest-pillow'](pillow)
  pillow.position.set(0,.019,-.754)
  g.add(pillow)
  g.rotation.y=PI/2
  return g
}

// A low parcel wrapped in oilcloth, lashed crosswise and tucked behind the
// blanket. It stays on the ground if the camper takes down the cover.
function parcel(){
  const g=new T.Group(),m=new Joinery()
  m.beam([-.32,.173,0],[.32,.183,0],.446,.429,0x9a603b,7,.19,0xc5955c,.17)
  for(const s of sides){
    const x=s*.195
    m.beam([x,.173,0],[x+.044,.173,0],.498,.466,0xd4aa6c,7,.19)
  }
  m.beam([-.344,.223,.217],[.34,.224,.217],.041,.038,hide)
  m.beam([-.055,.181,.236],[.044,.181,.236],.034,.079,0xdba557)
  m.add(g)
  return g
}

// The pit counter-rotates with the camp so flames and smoke follow the
// same world wind as the nearby trees. Keep particle coordinates local.
function fireRing(){
  const g=new T.Group(),pit=new T.Group()
  g.add(pit)
  pit.scale.set(.72,.88,.72)
  const burn=hearth(pit,true)
  const light=pit.children.find(o=>o instanceof T.PointLight)!
  const layers=new T.Scene()
  const smoke=motes(layers,7,false),glow=motes(layers,1,true)
  for(const layer of [smoke,glow]){
    layer.mesh.geometry.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),6)
    g.add(layer.mesh)
  }
  return {g,pit,update(t:number,e:Environment,f:Fire){
    const night=T.MathUtils.smoothstep(e.dusk+.16*e.cloud,.07,.96)
    const pulse=burn(t,night,e,f),power=.85*Math.sqrt(f.intensity)+.15*f.embers
    light.visible=power>0
    glow.mesh.visible=power*night>.002
    if(glow.mesh.visible){
      glow.centers.setXYZW(0,.082,.21+.426*power,.191,2.179*power*pulse)
      glow.tints.setXYZW(0,1,.428,.081,.21*night*power*pulse)
      glow.finish()
    }
    smoke.mesh.visible=power>.01
    if(!smoke.mesh.visible)return
    for(let i=0;i<7;i++){
      const h=(t*.355+i/7)%1,drift=1.71*h*(1+h)
      smoke.centers.setXYZW(i,.132*sin(10*h+t)+drift*e.windX,
        .239+.448*power+h*(2.62-e.wind),.157*cos(6*h+t)+drift*e.windZ,.484+h*1.42)
      const tint=.572-.33*night
      smoke.tints.setXYZW(i,tint+night*(1-h)**2,tint+.118*(1-h),tint,.119*sin(PI*h)*(1-h*.67)*power)
    }
    smoke.finish()
  }}
}

const resources={wood:()=>{
  const g=new T.Group(),m=new Joinery()
  for(let i=0;i<3;i++){
    const z=i===2?0:(i-.5)*.171,y=i===2?.206:.065
    m.beam([-.291,y,z],[.287+m.r()*.083,y,z+.011],.166,.154,0x765033,7,.18,0xf5bd72,.156)
    m.beam([-.29,y+.058,z],[.285,y+.058,z],.132,.044,0xdf9a55)
  }
  m.add(g)
  return g
},branches:()=>{
  const g=new T.Group()
  models.sticks(g)
  return g
},log:()=>{
  const g=new T.Group()
  models.log(g)
  g.children[0].position.y=.123
  return g
},fly,blanket,parcel}
const originals=new Map<keyof typeof resources,T.Group>()
function instance(key:keyof typeof resources){
  let g=originals.get(key)
  if(!g){g=resources[key]();originals.set(key,g)}
  return g.clone()
}

export function droppedModel(item:Item):T.Object3D{
  return instance(item==='log'||item==='branches'?item:'wood')
}

export function campModel(){
  const root=new T.Group()
  const ground=new T.Group()
  root.add(ground)
  let cover:T.Group|undefined,bed:T.Group|undefined,store:T.Group|undefined
  let ring:ReturnType<typeof fireRing>|undefined
  let region='',x=Infinity,z=Infinity,yaw=0,onBed=false
  function update(t:number,e:Environment,c:Camp,floor:(x:number,z:number)=>number){
    if(c.cover&&!cover)ground.add(cover=instance('fly'))
    if(c.bed&&!bed)ground.add(bed=instance('blanket'))
    if(cover)cover.visible=c.cover
    if(bed)bed.visible=c.bed
    let stocked=false
    for(const key in c.stock)if(c.stock[key as Item]){stocked=true;break}
    const newParcel=stocked&&!store
    if(newParcel){
      store=instance('parcel')
      store.rotation.y=-.139
      ground.add(store)
    }
    if(store){
      store.visible=stocked
      if(newParcel||onBed!==c.bed||x!==c.x||z!==c.z||region!==c.region||yaw!==c.yaw){
        if(c.bed)store.position.set(.717,.014,-.739)
        else {
          const p=offset(c,.93,1.38)
          store.position.set(.93,floor(p.x,p.z)-floor(c.x,c.z)+.012,1.38)
        }
      }
    }
    if(c.ring&&!ring){
      ring=fireRing()
      root.add(ring.g)
      region=''
    }
    if(region!==c.region||x!==c.x||z!==c.z||yaw!==c.yaw||onBed!==c.bed){
      onBed=c.bed
      region=c.region;x=c.x;z=c.z;yaw=c.yaw
      const y=floor(x,z),s=sin(yaw),k=cos(yaw)
      root.position.set(x,y,z)
      root.rotation.y=yaw
      const height=(u:number,v:number)=>floor(x+u*k+v*s,z-u*s+v*k)
      ground.rotation.set(Math.atan2(height(0,-.46)-height(0,.46),.92),0,
        Math.atan2(height(.86,0)-height(-.86,0),1.72))
      if(!c.bed)ground.rotation.set(0,0,0)
      ground.position.y=c.bed?.024:0
      if(ring){
        const p=ringAt(c)
        ring.g.position.set(0,floor(p.x,p.z)-y,ringDistance)
        ring.g.rotation.y=-yaw
        // Seat the stones on a gentle bank without tilting the smoke.
        ring.pit.rotation.set(Math.atan2(floor(p.x,p.z-.52)-floor(p.x,p.z+.52),1.04),0,
          Math.atan2(floor(p.x+.52,p.z)-floor(p.x-.52,p.z),1.04))
      }
    }
    if(ring){
      ring.g.visible=c.ring
      if(c.ring)ring.update(t,e,c.fire)
    }
  }
  return {root,update}
}
