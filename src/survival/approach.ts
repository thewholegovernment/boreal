import {bank,floor,onBridge,waterLevel} from '../land'
import type {Position,Site,Stand} from './sites'

type Open=(x:number,z:number)=>boolean
const distance=(a:Position,b:Position)=>Math.hypot(a.x-b.x,a.z-b.z)
const facing=(a:Position,b:Position)=>Math.atan2(b.x-a.x,b.z-a.z)

// Character root to the contact point of the corresponding authored clip.
const reach:Partial<Record<Site['kind'],number>>={
  tree:1.399,branches:.52,trunk:.85,log:.57,fire:1.12,berries:.62,mushrooms:.53,water:.48,pile:.8
}

function clear(a:Position,b:Position,open:Open){
  const steps=Math.max(1,Math.ceil(distance(a,b)/.05))
  let x=a.x,z=a.z
  for(let i=1;i<=steps;i++){
    const t=i/steps
    const u=a.x+(b.x-a.x)*t,v=a.z+(b.z-a.z)*t
    if(!open(u,v))return false
    // Check both corners of the step to avoid grazing thin furniture edges.
    if(x!==u&&z!==v&&(!open(u,z)||!open(x,v)))return false
    x=u;z=v
  }
  return true
}

// Local A* for a short detour around a bench, hearth or trunk. Nodes lie on
// a grid anchored at the fixed destination to keep narrow gaps consistent.
function detour(start:Position,end:Stand,open:Open):Stand[]|undefined{
  interface Node extends Position {parent?:Node; cost:number; score:number; i:number; j:number}
  const queue:Node[]=[{x:end.x,z:end.z,i:0,j:0,cost:0,score:distance(start,end)}]
  const costs=new Map([[0,0]])
  const limit=distance(start,end)+4
  const steps=[[1,0],[0,1],[-1,0],[0,-1]]
  while(queue.length){
    let best=0
    for(let n=1;n<queue.length;n++)if(queue[n].score<queue[best].score)best=n
    const p=queue.splice(best,1)[0]
    if(p.cost>costs.get(128*p.i+p.j)!)continue
    if(distance(p,start)<.32&&clear(start,p,open)){
      // Collapse visible segments so the approach looks like ordinary walking.
      const points:Position[]=[start]
      for(let q:Node|undefined=p;q;q=q.parent)points.push(q)
      points.reverse()
      const route:Stand[]=[end]
      for(let i=1;i<points.length;i++){
        if(!clear(points[i],route[0],open)){
          const q=points[i-1]
          route.unshift({x:q.x,z:q.z,yaw:0})
        }
      }
      route.forEach((q,i)=>{if(q!==end)q.yaw=facing(route[i-1]??start,q)})
      return route
    }
    for(const [u,v] of steps){
      const i=p.i+u,j=p.j+v,key=128*i+j
      const cost=p.cost+.15
      if(cost>=(costs.get(key)??Infinity))continue
      const x=end.x+i*.15,z=end.z+j*.15
      const score=cost+Math.hypot(start.x-x,start.z-z)
      if(score>limit)continue
      if(!open(x,z)){costs.set(key,-1);continue}
      if(!clear(p,{x,z},open))continue
      costs.set(key,cost)
      queue.push({x,z,i,j,cost,score,parent:p})
    }
  }
}

export function approach(start:Position,site:Site,open:Open):Stand[]|undefined{
  if(site.disabled)return
  if(site.stand){
    if(!open(site.stand.x,site.stand.z))return
    return clear(start,site.stand,open)?[site.stand]:detour(start,site.stand,open)
  }
  const radius=reach[site.kind]??.85,forward=facing(start,site)
  const water=site.kind==='water'?waterLevel(site.x,site.z):undefined
  let alternate:Stand|undefined
  // Sweep alternating sides of the nearest stance before routing around cover.
  for(let i=0;i<24;i++){
    const yaw=forward+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/12
    const x=site.x-Math.sin(yaw)*radius,z=site.z-Math.cos(yaw)*radius
    if(!open(x,z))continue
    if(water!==undefined&&(onBridge(x,z)||Math.abs(floor(x,z)-water)>.46))continue
    const stand={x,z,yaw}
    if(clear(start,stand,open))return [stand]
    alternate??=stand
  }
  if(alternate)return detour(start,alternate,open)
}

// bank() is measured across the channel, not perpendicular to its curving
// edge. Sample in world space to find the closest water within reach.
const bearings=Array.from({length:24},(_,n)=>({x:Math.sin(n*Math.PI/12),z:Math.cos(n*Math.PI/12)}))
export function waterSite(pos:Position):Site|undefined{
  const edge=bank(pos.x,pos.z)
  if(onBridge(pos.x,pos.z)||edge>5)return
  // Already wading at a ford? Reach out without backing up first.
  for(let n=edge<0?3:1;n<=10;n++){
    const r=.15*n
    let depth=0,wetX=0,wetZ=0
    for(const dir of bearings){
      const x=pos.x+r*dir.x,z=pos.z+r*dir.z
      const d=-bank(x,z)
      if(d>depth&&!onBridge(x,z)){
        depth=d
        wetX=x;wetZ=z
      }
    }
    if(depth>0)return {x:wetX,z:wetZ,id:'water',kind:'water'}
  }
}

// Set out the cleaning board on firm ground. Its two feet are 64 cm
// apart, 41 cm in front of the kneeling woodsman. Prefer a small turn,
// then a short step inland if the ground falls away under one foot.
export function boardStand(origin:Stand,open:Open,height:(x:number,z:number)=>number){
  let best:Stand|undefined,score=Infinity
  for(const step of [0,.76,1.24]){
    for(let i=0;i<16;i++){
      const yaw=origin.yaw+(i-8)*Math.PI/8
      const si=Math.sin(yaw),co=Math.cos(yaw)
      const x=origin.x+step*si,z=origin.z+step*co
      if(step&&(!open(x,z)||!clear(origin,{x,z},open)))continue
      const foot=height(x,z)
      let error=0
      for(const side of [-.32,.32]){
        const u=x+.411*si+side*co,v=z+.411*co-side*si
        if(!open(u,v)){error=Infinity;break}
        error=Math.max(error,Math.abs(foot-height(u,v)))
      }
      // Prefer level ground and keep the board on the camera side on ties.
      const cost=error+step*.055+Math.abs(i-8)*.003-.017*(.407*si+.914*co)
      if(error<.115&&cost<score){best={x,z,yaw};score=cost}
    }
    if(score<.045)break
  }
  return best
}
