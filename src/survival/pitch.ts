import type {Tree} from '../trees'
import {bank,onBridge,pathDistance,clamp} from '../land'
import {bank as upperBank,bridgeZ,logZ,underRoof,trail} from '../crossing/land'
import {town,crossing} from '../high/land'
import {canvasExposure} from './sim'
import {distance,nextId,offset,ringAt,type Camp} from './camp'
import {emptyStock} from './supplies'
import type {Day} from './day'
import type {Position,Site,Stand} from './sites'

export type Ground={
  open:(x:number,z:number)=>boolean
  height:(x:number,z:number)=>number
  trees:Tree[]
  sites:Site[]
}
export type Style='canvas'|'bedroll'|'fire'
export type Pitch={camp:Camp,wind:number,stand:Stand}
const {sin,cos,hypot,abs,max,min,PI}=Math
const view=24*PI/180

export function dry(away:boolean,x:number,z:number){
  return away?!town(x,z)&&!crossing(x,z)&&upperBank(x,z)>.34&&!(abs(x)<6.1&&abs(z-bridgeZ)<1.6)&&!(abs(x)<5.6&&abs(z-logZ)<1.6)&&!underRoof(x,z)
    :bank(x,z)>.34&&!onBridge(x,z)
}

// Sample three upwind rays. A bluff close by is effective, a distant
// ridge less so. Bearing is the direction of travel of the wind.
export function lee(height:Ground['height'],p:Position,bearing:number){
  const y=height(p.x,p.z)
  let shelter=0
  for(const a of [-.48,0,.48]){
    const dir=bearing*PI/180+a
    let best=0
    for(const d of [2,4,7,10]){
      const rise=height(p.x-d*sin(dir),p.z+d*cos(dir))-y
      best=max(best,clamp((rise-.25)/(.65+d*.32)))
    }
    shelter+=best/3
  }
  return shelter
}

export function pitchWind(height:Ground['height'],air:Day['air'],at:Position&{yaw:number},bed:boolean,cover:boolean){
  const wind=1-.55*lee(height,bed?at:ringAt(at),air.bearing)
  return cover?wind*canvasExposure(at.yaw,air):wind
}

// Estimate which crowns project over a bed or a fire before offering a
// pitch. At the standard camera angle a metre toward the camera adds
// about .84 m of clearance. Never move trees or cut a hole around a camp.
function obstruction(trees:Tree[],p:Position,y:number){
  let score=0
  for(const t of trees){
    const x=t.x-p.x,z=t.z-p.z,d=x*.407+z*.914
    if(d<=0||d>27)continue
    const h=y+.22+d*.8-t.y
    if(h>t.height+.16)continue
    const side=abs(x*.914-z*.407)
    const crown=t.kind==='snag'?0:min(.17*t.height,max(.15,(t.height-h)*.34))
    score+=clamp((crown+1.24-side)/1.24)
  }
  return score
}

export function pitches(day:Day,pos:Position,ground:Ground,style:Style):Pitch[]{
  const {region,away,air}=day,{height,open}=ground
  const bed=style!=='fire',cover=style==='canvas'
  const trees=ground.trees.filter(t=>abs(t.x-pos.x)<21&&abs(t.z-pos.z)<32)
  const sites=ground.sites.filter(s=>!s.disabled&&distance(s,pos)<11)
  const camps=day.camps.filter(c=>c.region===region)
  const drops=day.drops.filter(d=>d.region===region)
  const valid=(x:number,z:number)=>dry(away,x,z)&&open(x,z)
  const candidates:(Pitch&{score:number})[]=[]
  const id=nextId(day.camps)
  // Search a few paces around the traveller, with room for a safe
  // approach to the hearth and work on either side of the bedding.
  function probe(x:number,z:number,yaw:number){
    const at={x,z,yaw},ring=ringAt(at)
    const stand={...offset(at,0,.83),yaw}
    if(!valid(stand.x,stand.z)||!valid(ring.x,ring.z))return
    // Keep both crossings and the travelled line along each route open.
    const onTrail=(p:Position,margin:number)=>away?trail(p.x,p.z)<margin:pathDistance(p.x,p.z)<margin-.95
    if(onTrail(ring,1)||bed&&onTrail(offset(at,0,-.5),1.64))return
    const start=bed?at:ring
    if(bed&&!valid(x,z))return
    const blocked=(p:Position,margin:number)=>distance(p,ring)<margin+1.16||bed&&distance(p,at)<margin+1.92
    for(const s of sites){
      if(blocked(s,s.kind==='fire'?4.4:s.kind==='door'||s.kind==='journey'?3:s.kind==='tree'||s.windfall?1.42:.47))return
    }
    if(camps.some(c=>blocked(ringAt(c),4.4)||blocked(c,3))||drops.some(d=>blocked(d,.66)))return
    if(!away&&blocked({x:-4,z:-3},4.65))return
    const y=height(start.x,start.z),fy=height(ring.x,ring.z)
    if(abs(fy-y)>.54||abs(height(stand.x,stand.z)-fy)>.26)return
    for(let i=0;i<8;i++){
      const u=ring.x+sin(i*PI/4)*.76,v=ring.z+cos(i*PI/4)*.76
      if(!valid(u,v)||abs(height(u,v)-fy)>.206)return
    }
    if(!bed){
      const cache=offset(at,.93,1.38)
      if(!valid(cache.x,cache.z)||abs(height(cache.x,cache.z)-fy)>.24)return
    }
    let slope=0
    if(bed){
      // The wool and canvas follow a mild slope. Check deviation from
      // the plane of the bedding so we reject bumps as well as steep land.
      const atHeight=(u:number,v:number)=>{
        const p=offset(at,u,v)
        return height(p.x,p.z)
      }
      const side=(atHeight(.86,0)-atHeight(-.86,0))/1.72
      const front=(atHeight(0,.46)-atHeight(0,-.46))/.92
      if(hypot(side,front)>.248||abs(front)>.19)return
      for(const dx of [-1.4,-.86,-.39,0,.39,.86,1.4])for(const dz of [-1.03,-.51,0,.5]){
        const p=offset(at,dx,dz)
        if(!valid(p.x,p.z))return
        const diff=abs(height(p.x,p.z)-y-side*dx-front*dz)
        if(diff>(abs(dz)<.51&&abs(dx)<1?.098:.242))return
        slope=max(slope,diff,hypot(side,front))
      }
    }
    // Avoid pitching across a fence or on the opposite shore.
    const n=Math.ceil(distance(pos,stand)/.21)
    for(let i=1;i<n;i++){
      const u=pos.x+(stand.x-pos.x)*i/n,v=pos.z+(stand.z-pos.z)*i/n
      if(!open(u,v))return
    }
    const wind=pitchWind(height,air,at,bed,cover)
    const screenX=(start.x-pos.x)*.914-(start.z-pos.z)*.407
    const viewCost=obstruction(trees,ring,fy)+(bed?1.4*obstruction(trees,at,y):0)
    // A tent hidden behind a stand of trees would depend on a cutaway.
    // Keep partial edge overlap as a fallback, never pitch blind.
    if(viewCost>(bed?2.35:1.1))return
    const standingInRing=distance(pos,ring)<.84?1.8:0
    const score=standingInRing+distance(pos,stand)*.56+max(0,screenX)*.6+viewCost*5+slope*4+wind*air.wind*4
    candidates.push({score,stand,wind,camp:{...at,region,id,bed,cover,ring:true,
      stock:emptyStock(),fire:{fuel:0,intensity:0,embers:0}}})
  }
  for(const r of [0,1.55,2.95,4.2,5.6]){
    if(r>4.2&&candidates.some(c=>c.score<6))break
    for(const yaw of [view,view-.58,view+.58]){
      const n=r?Math.round(r*5):1
      for(let i=0;i<n;i++){
        const a=i*2*PI/n+view
        probe(pos.x+r*cos(a)-.83*sin(yaw),pos.z-r*sin(a)-.83*cos(yaw),yaw)
      }
    }
  }
  const result:Pitch[]=[]
  for(const pitch of candidates.sort((a,b)=>a.score-b.score)){
    if(result.every(other=>distance(pitch.stand,other.stand)>1.85))result.push(pitch)
    if(result.length===5)break
  }
  return result
}
