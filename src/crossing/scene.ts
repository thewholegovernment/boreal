import * as T from 'three'
import {air,cutaway} from '../air'
import {weather} from '../weather'
import type {Quality,world} from '../world'
import {campOpen} from '../survival/camp'
import {resources} from '../survival/resources'
import type {Site} from '../survival/sites'
import type {Day} from '../survival/day'
import {crossingProps} from './props'
import {crossingForest} from './forest'
import {crossingWater} from './water'
import {bridgeZ,fordZ,bank,floor,patches,span,floodsAt,waterY,underRoof} from './land'

export const homeTrail={x:23,z:-.82,yaw:Math.PI/2}
export const arrival={x:-25,z:3,yaw:Math.PI/2}
export const shelterBed={x:10.3,z:-13.95,yaw:0}
export const camp:Site={kind:'fire',id:'lee',x:12,z:-11.4,stand:{x:12,z:-10.28,yaw:Math.PI}}
const stop=(id:string,x:number,z:number):Site=>({kind:'chest',id,x,z,stand:{x,z:z+1,yaw:Math.PI}})
const fixtures:Site[]=[
  {kind:'journey',id:'return',x:-26.2,z:2.45,stand:{...arrival,yaw:-Math.PI/2}},
  stop('fork',-12.1,-.45),stop('landing',8,6),camp,
  {kind:'bed',id:'bedroll',...shelterBed,stand:shelterBed}
]
const onBridge=(x:number,z:number)=>Math.abs(z-bridgeZ)<1&&Math.abs(x)<=span/2
const inFord=(x:number,z:number)=>Math.abs(z-fordZ)<=1.16&&Math.abs(x)<4.16

export function crossingScene(day:Day,w:ReturnType<typeof world>){
  const scene=new T.Scene()
  const forest=crossingForest(scene)
  const river=crossingWater(scene)
  const props=crossingProps(scene)
  const reveal=cutaway(props.cutaway)
  const sky=air(scene)
  const rain=weather(scene,{floor,bank,onBridge})
  const player=w.player.root
  const p=player.position
  const solids=forest.circles
  function passable(x:number,z:number,level=day.reach.level,escape=false){
    if(Math.abs(x)>32||z< -26||z>13)return false
    if(onBridge(x,z))return true
    if(Math.abs(x)<=span/2&&Math.abs(z-bridgeZ)<1.44)return false
    if(inFord(x,z)){
      if(!escape&&level>=floodsAt&&Math.abs(x)<3.75)return false
      if(Math.hypot(Math.abs(x)-2.5,z+.38)<.36)return false
    }else if(bank(x,z)<.055)return false
    for(const b of props.boxes)if(Math.abs(x-b.x)<b.w/2+.22&&Math.abs(z-b.z)<b.d/2+.22)return false
    for(const c of solids){
      const r=c.r+.23,dx=x-c.x,dz=z-c.z
      if(Math.abs(dx)<r&&dx*dx+dz*dz<r*r)return false
    }
    return true
  }
  // Individual snags outside the sightlines of the ford, trail and
  // lean-to. Serials share the home harvest ledger across both regions.
  const wild=resources(scene,(x,z)=>passable(x,z)&&campOpen(day.camps,'crossing',x,z),day.stores.records,[
    ...patches.map(([k,x,z,id])=>[k,id,x,z,id*.92] as const),
    ['tree',1100,-21,-.25,.66],['tree',1101,-7.25,-20.25,2.43],
    ['tree',1102,16.5,-2.75,3.87],['tree',1103,19,-13,4.12]
  ],floor,day.env)
  solids.push(...wild.circles)
  const sites=[...fixtures,...wild.sites]
  function water():Site|undefined{
    const a=Math.abs(p.x),s=Math.sign(p.x)||1
    if(Math.abs(p.z-fordZ)>1.7||a>5.85||a<2.5)return
    const x=day.reach.level>=floodsAt?3.86:3.23+.72*day.reach.level
    return {id:'ford',kind:'water',x:s*(x-.48),z:fordZ,stand:{x:s*x,z:fordZ,yaw:-s*Math.PI/2}}
  }
  function move(dx:number,dz:number,clear?:(x:number,z:number)=>boolean){
    if(!dx&&!dz)return
    // A rising river must never trap someone mid-wade. Even after a
    // reload, a step back towards the nearer bank is always permitted.
    const step=(x:number,z:number)=>(!clear||clear(x,z))&&passable(x,z,day.reach.level,
      inFord(p.x,p.z)&&Math.abs(x)>=Math.abs(p.x)&&x*p.x>=0)
    if(step(p.x+dx,p.z+dz)){p.x+=dx;p.z+=dz}
    else if(step(p.x+dx,p.z))p.x+=dx
    else if(step(p.x,p.z+dz))p.z+=dz
    p.y=floor(p.x,p.z)
  }
  function conditions(){
    day.wading=inFord(p.x,p.z)?Math.max(0,waterY(day.reach.level)-p.y):0
    day.sheltered=underRoof(p.x,p.z)
  }
  function render(t:number,camera:T.OrthographicCamera,center:T.Vector3,q:Quality,held?:Site){
    const e=day.air
    w.light.update(t,e,center,scene)
    props.render(t,e,day.reach.fire,p)
    reveal(p,camera)
    forest.render(t,e,camera,p,q)
    river(t,e,day.reach.level,p)
    sky(t,center,e)
    rain(t,e,player,camera,center,q,day.camps,day.nearCamp)
    wild.update(t,e,p,held,camera)
  }
  return {scene,wild,trees:forest.trees,render,move,passable,sites,water,conditions}
}
