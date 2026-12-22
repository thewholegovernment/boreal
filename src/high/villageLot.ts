import * as T from 'three'
import {Joinery} from '../cabin'
import type {Site} from '../survival/sites'

export const wood=0x885539, bark=0x573929, ash=0x40332e, sawn=0xc48b54, slate=0x80756a
export const iron=0x3e4040, flax=0xe1c698, rust=0xa4492c, pine=0x426460
export const sides=[-1,1]
export const groundY=1.15
export type Point=[number,number,number]
export type Box=[number,number,number,number]

export interface Porch {
  x:number
  z:number
  door:T.Mesh
  glass:T.MeshBasicMaterial
  active:{value:boolean}
}

export interface Estate {
  boxes:Box[]
  sites:Site[]
  lamps:[number,number,number,{value:boolean}][]
  chimneys:[number,number,number,{value:boolean}][]
  glass:T.MeshBasicMaterial[]
  rooms:((x:number,z:number)=>boolean)[]
}

// Work in the carpenter's local frame, then bake the entire lot at once.
// All dimensions and collision footprints are in metres.
export class Lot extends Joinery {
  constructor(readonly estate:Estate,readonly x:number,readonly z:number){
    super()
    this.seed=(Math.floor(90013*x+2317*z)|1)>>>0
  }
  block(x:number,z:number,w:number,d:number,pad=.19){
    this.estate.boxes.push([x+this.x,z+this.z,w*.5+pad,d*.5+pad])
  }
  active={value:true}
  light(x:number,y:number,z:number){
    this.estate.lamps.push([x+this.x,y+groundY,z+this.z,this.active])
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,c=wood){
    this.beam([x-w/2,y,z],[x+w/2,y,z],d,h,c,4,0,c,0)
  }
  barrel(x:number,z:number,y=0,s=1){
    if(!y)this.block(x,z,.6*s,.6*s)
    for(let i=0;i<4;i++){
      const d=(i===1||i===2?.71:.65)*s
      this.beam([x,y+i*.24*s,z],[x,y+(i+1)*.24*s,z],d,d,0x9e653b,10,0,sawn)
    }
    for(const h of [.11,.31,.66,.85]){
      const d=(h<.2||h>.8?.685:.74)*s
      this.beam([x,y+h*s,z],[x,y+(h+.049)*s,z],d,d,iron,10)
    }
  }
  crate(x:number,z:number,y=0,w=.94){
    if(!y)this.block(x,z,w,.79)
    this.box(x,y+.37,z,w,.74,.79,0x9c6945)
    for(const s of sides){
      for(const h of [.07,.69])this.box(x,y+h,z+s*.412,w,.1,.05,sawn)
      this.box(x+s*(w/2-.07),y+.38,z,.12,.8,.86,bark)
    }
    this.beam([x-w*.39,y+.12,z+.429],[x+w*.39,y+.66,z+.429],.062,.119,sawn)
  }
  stack(x:number,z:number,n=7,l=1.23){
    this.block(x,z,n*.218,l)
    for(let i=0;i<5;i++){
      for(let j=0;j<n-(i%2);j++){
        const u=x+.215*(j-(n-1-i%2)/2),h=.112+i*.19
        this.beam([u,h,z-l*.5],[u,h,z+l*.47+.12*this.r()],.218,.213,bark,6,this.r(),sawn,.1)
      }
    }
  }
  bench(x:number,z:number,id:string){
    this.block(x,z,1.35,.37,.045)
    for(const s of sides){
      this.box(x,.411,z+.11*s,1.44,.077,.21,sawn)
      this.box(x+.53*s,.2,z,.113,.39,.373,wood)
    }
    this.estate.sites.push({x:this.x+x,z:this.z+z,id,kind:'bench',stand:{x:this.x+x,z:this.z+z+.31,yaw:0}})
  }
  window(pane:Lot,x:number,y:number,z:number,inside=false){
    const face=inside?-1:1
    this.box(x,y,z,1.27,1.33,.143,ash)
    pane.box(x,y,z+face*.086,1.04,1.064,.042,0xffb453)
    for(const s of sides){
      this.box(x+s*.578,y,z+.11*face,.109,1.28,.123,sawn)
      this.box(x,y+s*.575,z+.123*face,1.39,.113,.209,wood)
    }
    this.box(x,y,z+face*.125,.046,1.12,.047,bark)
    this.box(x,y,z+face*.125,1.11,.056,.047,bark)
    this.light(x,y,z+face*.37)
  }
  lamp(pane:Lot,x:number,y:number,z:number){
    this.box(x,y+.46,z-.14,.088,.087,.465,bark)
    this.box(x,y+.352,z,.034,.234,.035,iron)
    pane.box(x,y,z,.272,.344,.257,0xffec9c)
    for(const s of sides){
      this.box(x,y+s*.203,z,.369,.08,.353,iron)
      for(const k of sides)this.box(x+.136*s,y,z+.126*k,.028,.36,.026,iron)
    }
    this.light(x,y,z)
  }
}

export function parcel(scene:T.Scene,estate:Estate,x:number,z:number){
  const group=new T.Group()
  group.position.set(x,groundY,z)
  group.updateMatrix()
  group.matrixAutoUpdate=false
  scene.add(group)
  const m=new Lot(estate,x,z),pane=new Lot(estate,x,z)
  function finish(){
    if(m.p.length)m.add(group)
    if(pane.p.length)estate.glass.push(pane.add(group,true).material as T.MeshBasicMaterial)
  }
  return {group,m,pane,finish}
}
