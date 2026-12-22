import * as T from 'three'
import {motes} from '../cabin'
import {groundY,parcel,bark,sawn,iron,wood,flax,sides,type Estate,type Lot,type Point} from '../high/villageLot'

// Feet in the village frame. Put the work under the tool's stroke rather
// than moving the actor into a collision box to make contact.
export const workSpots={
  smith:{x:338.327,z:983.627,yaw:0},
  sawyer:{x:377.6,z:967.25,yaw:0},
  carpenter:{x:372,z:1002.35,yaw:0},
  woodcutter:{x:355.35,z:979.25,yaw:-Math.PI/2},
  farmer:{x:325,z:920,yaw:Math.PI/2},
  fisher:{x:393.55,z:990,yaw:Math.PI/2}
}

function anvil(m:Lot){
  // Shorter, iron-bound stump at the old forge. The bar's top is .85 m.
  m.block(0,0,.71,.67)
  m.beam([0,0,0],[0,.4,0],.682,.668,bark,9,0,sawn)
  for(const y of [.08,.31])m.beam([0,y,0],[0,y+.055,0],.694,.682,iron,9)
  m.box(0,.446,0,.514,.092,.36,iron)
  m.box(0,.582,0,.242,.18,.283,iron)
  m.box(0,.74,0,.753,.136,.339,iron)
  m.beam([-.37,.713,0],[-.53,.747,0],.193,.136,iron,7)
  m.beam([-.53,.747,0],[-.681,.779,0],.097,.068,iron,7)
  m.box(.128,.829,0,.582,.042,.091,0x98432a)
}

function chips(m:Lot){
  for(let i=0;i<19;i++){
    const a=m.r()*Math.PI*2,r=.31+.44*m.r(),x=Math.sin(a)*r,z=Math.cos(a)*r
    m.beam([x,.016,z],[x-.064,z*.031+.017,z+.053*m.r()],.043,.018,i%3?sawn:flax)
  }
}

function timber(m:Lot,saw:boolean){
  // Two braced trestles. Leave a kerf over the unsupported span at the
  // mill. At the landing a half-built gate lies across the same stands.
  const h=saw?.59:.696
  m.block(0,0,saw?2.72:2.24,.759)
  for(const s of sides){
    const x=.798*s
    for(const t of sides)m.beam([x,.006,t*.326],[x,h,t*.136],.115,.09,bark)
    m.box(x,.188,0,.106,.079,.645,wood)
    m.box(x,h,0,.159,.106,.762,sawn)
    m.beam([x,h-.069,0],[x*.54,.221,0],.092,.08,wood)
  }
  m.box(0,.215,0,1.822,.086,.09,bark)
  if(saw){
    for(const [a,b] of [[-1.331,-.196],[-.164,1.386]]){
      m.beam([a,.746,0],[b,.746,0],.251,.208,sawn,4,0,flax,0)
    }
    m.box(-.18,.693,0,.04,.1,.246,wood)
  }else{
    for(let i=-1;i<=1;i++)m.box(0,.775,.22*i,2.215,.052,.211,i===1?wood:sawn)
    for(const x of [-.938,0,.938]){
      m.box(x,.826,0,.133,.048,.688,bark)
      for(const z of [-.22,.22])m.box(x,.856,z,.037,.016,.037,iron)
    }
    m.beam([.078,.828,-.267],[.871,.828,.25],.105,.044,wood)
    m.beam([-.871,.828,.25],[-.078,.828,-.267],.105,.044,wood)
  }
  chips(m)
}

function splitting(m:Lot){
  m.block(0,0,.574,.574,.161)
  m.beam([0,0,0],[0,.302,0],.587,.576,bark,9,0,sawn,.13)
  m.beam([0,.302,0],[0,.53,0],.272,.285,wood,8,.34,flax)
  m.box(.027,.531,0,.208,.005,.014,bark)
  m.stack(-1.053,-.44,5,.63)
  for(let i=0;i<3;i++){
    const z=.237+i*.181
    m.beam([-.571,.083,z],[-1.064,.083,z+.043*m.r()],.157,.161,i===1?sawn:bark,5,.6,flax)
  }
  chips(m)
}

function basket(m:Lot,x:number,z:number,catchFish:boolean){
  // Willow hoops, arched handle and either a pair of trout or turnips.
  m.block(x,z,.507,.378)
  for(let i=0;i<5;i++){
    const w=.445+.018*i
    m.beam([x,i*.064,z],[x,(i+1)*.064,z],w,w*.786,i%2?sawn:0x956339,10,0,bark)
  }
  const arc=(i:number):Point=>[x+.242*Math.cos(i*Math.PI/8),.314+.231*Math.sin(i*Math.PI/8),z]
  for(let i=0;i<8;i++)m.beam(arc(i),arc(i+1),.033,.03,bark,5)
  for(const s of sides){
    if(catchFish){
      m.beam([x-.168,.333,z+.074*s],[x+.168,.343,z+.068*s],.083,.09,0x8eaa9e,7)
      m.beam([x+.156,.344,z+.068*s],[x+.274,.373,z+.072*s],.04,.083,0x5e7873)
    }else for(const c of sides){
      const a=x+.092*c,b=z+.062*s
      m.rock(a,.34,b,.16,.147,.145,flax)
      m.beam([a,.37,b],[a+.078*c,.478,b+.032*s],.082,.042,0x6c802f)
    }
  }
}

export function worksites(scene:T.Scene,estate:Estate){
  function place(role:keyof typeof workSpots,reach:number,build:(m:Lot)=>void){
    const {x,z,yaw}=workSpots[role]
    const lot=parcel(scene,estate,x+reach*Math.sin(yaw),z+reach*Math.cos(yaw))
    build(lot.m)
    lot.finish()
  }
  place('smith',.65,anvil)
  place('sawyer',.65,m=>timber(m,true))
  place('carpenter',.65,m=>timber(m,false))
  place('woodcutter',.71,splitting)
  place('farmer',1,m=>{
    basket(m,-.66,-1.536,false)
    // Freshly turned strip along the western edge of the grain.
    for(let i=0;i<17;i++)m.rock(-.192+m.r()*.18,.041,i*.167-1.18,.442,.104,.245,0x593c27)
  })
  place('fisher',0,m=>basket(m,-.773,.901,true))
}

// A few flecks of hot scale over the bar. Sample the same paused stroke
// clock as the hammer so a held pose never emits sparks on its own.
export function smithy(scene:T.Scene){
  const {x,z}=workSpots.smith
  const layer=motes(scene,7,true),y=groundY+.87
  layer.mesh.geometry.boundingSphere=new T.Sphere(new T.Vector3(x,y,z+.65),1.65)
  return (t?:number)=>{
    layer.mesh.visible=t!==undefined
    if(t===undefined)return
    const dt=(t/1.42+.43)%1*1.42
    layer.centers.setXYZW(0,x,y,z+.65,.33+Math.exp(-18*dt)*.37)
    layer.tints.setXYZW(0,1,.28,.045,.48)
    for(let i=1;i<7;i++){
      const a=i*2.49,u=dt*(1+.14*i)
      layer.centers.setXYZW(i,x+u*Math.sin(a)*1.6,y+u*(2.21-5*u),z+.65+u*Math.cos(a),.123)
      layer.tints.setXYZW(i,1,.55,.07,Math.max(0,1-2.4*u))
    }
    layer.finish()
  }
}
