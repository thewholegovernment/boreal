import * as T from 'three'
import {air,cutaway} from '../air'
import {weather} from '../weather'
import type {Quality,world} from '../world'
import {campOpen} from '../survival/camp'
import {resources} from '../survival/resources'
import type {Site} from '../survival/sites'
import type {Day} from '../survival/day'
import {crossingProps} from './props'
import {stage} from './build'
import {crossingForest} from './forest'
import {crossingWater} from './water'
import {basin,distant,slopeSpeed} from '../high/basin'
import {radius,crossing} from '../high/land'
import {bridgeZ,fordZ,fordDistance,narrowsZ,logZ,onLogs,riverX,halfWidth,bank,floor,patches,snags,span,floodsAt,waterY,underRoof} from './land'

export const homeTrail={x:23,z:-.82,yaw:Math.PI/2}
export const arrival={x:-25,z:3,yaw:Math.PI/2}
export const shelterBed={x:10.3,z:-13.95,yaw:0}
export const camp:Site={kind:'fire',id:'lee',x:12,z:-11.4,stand:{x:12,z:-10.28,yaw:Math.PI}}
const stop=(id:string,x:number,z:number):Site=>({kind:'chest',id,x,z,stand:{x,z:z+1,yaw:Math.PI}})
const fixtures:Site[]=[
  {kind:'journey',id:'return',x:-26.2,z:2.45,stand:{...arrival,yaw:-Math.PI/2}},
  stop('fork',-12.1,-.45),stop('landing',8,6),stop('winterPost',76,-38),camp,
  {kind:'bed',id:'bedroll',...shelterBed,stand:shelterBed}
]
const onBridge=(x:number,z:number)=>crossing(x,z)||onLogs(x,z)||Math.abs(z-bridgeZ)<1&&Math.abs(x)<=span/2
const inFord=(x:number,z:number)=>fordDistance(z)<=1.16&&Math.abs(x)<4.16

export function* crossingScene(day:Day,w:ReturnType<typeof world>){
  const scene=new T.Scene()
  const forest=yield* stage(0,.865,crossingForest(scene))
  const river=yield* stage(.865,.95,crossingWater(scene))
  yield .95
  const props=crossingProps(scene)
  yield .98
  const reveal=cutaway(props.cutaway)
  const oldGround=new T.Group()
  oldGround.add(...scene.children)
  scene.add(oldGround)
  const sky=air(scene)
  const rain=weather(scene,{floor,bank,onBridge})
  const player=w.player.root
  const p=player.position
  // Index the trunks and ledges once. Records retain their original
  // references, so chopping a snag updates its collision radius in place.
  const solids=new Map<number,typeof forest.circles>()
  function include(list:typeof forest.circles){
    for(const c of list){
      const r=c.r+.24
      for(let i=Math.floor((c.x-r)/6);i<=Math.floor((c.x+r)/6);i++)
      for(let j=Math.floor((c.z-r)/6);j<=Math.floor((c.z+r)/6);j++){
        const k=i+64*j
        if(!solids.has(k))solids.set(k,[])
        solids.get(k)!.push(c)
      }
    }
  }
  include(forest.circles)
  function passable(x:number,z:number,level=day.reach.level,escape=false){
    if(radius(x,z)>=120)return outer?.passable(x,z,level)??false
    if(Math.max(Math.abs(x),Math.abs(z))>95){
      const slope=Math.hypot(floor(x+.15,z)-floor(x-.15,z),floor(x,z+.15)-floor(x,z-.15))
      if(slope>.32)return false
    }
    if(onBridge(x,z))return true
    if(Math.abs(x)<4.7&&Math.abs(z-logZ)<1.42)return false
    if(Math.abs(x)<=span/2&&Math.abs(z-bridgeZ)<1.44)return false
    if(inFord(x,z)){
      if(!escape&&level>=floodsAt&&Math.abs(x)<3.75)return false
      if(Math.hypot(Math.abs(x)-2.5,z-(z< -50?narrowsZ:fordZ)+1.38)<.36)return false
    }else if(bank(x,z)<.055)return false
    for(const b of props.boxes)if(Math.abs(x-b.x)<b.w/2+.22&&Math.abs(z-b.z)<b.d/2+.22)return false
    const nearby=solids.get(Math.floor(x/6)+64*Math.floor(z/6))
    if(nearby)for(const c of nearby){
      const r=c.r+.23,dx=x-c.x,dz=z-c.z
      if(Math.abs(dx)<r&&dx*dx+dz*dz<r*r)return false
    }
    return true
  }
  // Individual snags outside the sightlines of the ford, trail and
  // lean-to. Serials share the home harvest ledger across both regions.
  const wild=resources(scene,(x,z)=>passable(x,z)&&campOpen(day.camps,'crossing',x,z),day.stores.records,[
    ...patches.map(([k,x,z,id])=>[k,id,x,z,id*.92] as const),
    ...snags
  ],floor,day.env,{day,region:'crossing'})
  include(wild.circles)
  let outer:ReturnType<typeof basin>|undefined
  const sites=[...fixtures,...wild.sites]
  function ready(reset=false,working=false){
    if(!distant(p))return true
    outer??=basin(scene,day,p,(x,z)=>passable(x,z)&&campOpen(day.camps,'crossing',x,z))
    outer.focus(reset,working)
    return radius(p.x,p.z)<109||outer.stream.ready(p.x,p.z)
  }
  function water():Site|undefined{
    if(radius(p.x,p.z)>=120)return outer?.water()
    const a=Math.abs(p.x),s=Math.sign(p.x)||1
    if(fordDistance(p.z)>1.7){
      // Long walks must not depend on the central gravel bar for water.
      // Reach from the dry lip on either shore, away from bridge decks.
      if(Math.abs(p.z)<23||p.x<0&&Math.abs(p.z-44)<1.7||Math.abs(p.z-logZ)<2.4||bank(p.x,p.z)>1.51)return
      const z=p.z,mid=riverX(z),side=p.x<mid?-1:1
      const x=mid+side*(halfWidth(z)+.19)
      if(!passable(x,z))return
      return {id:'shore',kind:'water',x:x-.48*side,z,stand:{x,z,yaw:-side*Math.PI/2}}
    }
    if(a>5.85||a<2.5)return
    const z=p.z< -50?narrowsZ:fordZ
    const x=day.reach.level>=floodsAt?3.86:3.23+.72*day.reach.level
    return {id:z===fordZ?'ford':'narrows',kind:'water',x:s*(x-.48),z,stand:{x:s*x,z,yaw:-s*Math.PI/2}}
  }
  function move(dx:number,dz:number,clear?:(x:number,z:number)=>boolean){
    if(!dx&&!dz)return
    if(radius(p.x,p.z)>120){const scale=slopeSpeed(p.x,p.z,dx,dz,day.reach.level);dx*=scale;dz*=scale}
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
    day.wading=radius(p.x,p.z)>=120?Math.max(0,day.reach.level*.48-p.y)
      :inFord(p.x,p.z)?Math.max(0,waterY(day.reach.level)-p.y):0
    day.sheltered=underRoof(p.x,p.z)||!!outer?.roof(p.x,p.z)
  }
  function render(t:number,camera:T.OrthographicCamera,center:T.Vector3,q:Quality,held?:Site){
    const e=day.air
    w.light.update(t,e,center,scene)
    oldGround.visible=radius(p.x,p.z)<182
    if(oldGround.visible){
      props.render(t,e,day.reach.fire,p)
      reveal(p,camera)
      forest.render(t,e,camera,p,q)
      river(t,e,day.reach.level,p)
    }
    outer?.render(t,camera,q,held)
    sky(t,center,e)
    rain(t,e,player,camera,center,q,day.camps,day.nearCamp)
    wild.update(t,e,p,held,camera)
  }
  return {scene,wild,render,move,passable,sites,water,conditions,ready,
    get trees(){return outer?[...forest.trees,...outer.trees()]:forest.trees},
    get outer(){return outer}}
}
