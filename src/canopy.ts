import {Vector4,type Vector3,type OrthographicCamera} from 'three'
import {smooth} from './land'
import type {Tree} from './trees'
import type {Day} from './survival/day'
import {recoverable,routes} from './survival/hunt'

// All batches in one view share a single window. xy is a look-ahead in
// view metres, z is radius, w is the vertical projection of the ground.
export const clearing=new Vector4(0,0,0,.64)
export const recovery=new Vector4()
const samples=new Uint8Array(63)
let last=-1,checked=-1,goal=0,px=Infinity,pz=Infinity,region=''
let focus=''
export const canopy={enabled:true,coverage:0,layers:0,clearing,recovery}

// Project a coarse crown envelope across a patch of the player's floor.
// Count the union, so a stack of trees on just one edge won't open a glade.
export function density(trees:readonly Tree[],p:Vector3,m:number[],leaves:number){
  samples.fill(0)
  let covered=0,overlap=0,count=0
  for(const t of trees){
    const x=t.x-p.x,z=t.z-p.z
    if(Math.abs(x)>24||Math.abs(z)>24||t.kind==='snag'||t.height<3.3)continue
    const u=x*m[0]+z*m[8]
    if(Math.abs(u)>7)continue
    const needles=t.kind==='pine'||t.kind==='fir',h=t.height
    const width=h*(needles?.15:.192)*(needles?1:smooth(.15,.68,leaves))
    if(width<.32)continue
    const y=t.y-p.y+h*(needles?.54:.63)
    const v=x*m[1]+z*m[9]+y*m[5]-.55
    const depth=x*m[2]+z*m[10]+y*m[6]
    const height=h*(needles?.39:.335)*m[5]+.48*width
    if(depth<.8||Math.abs(v)>height+2.4)continue
    let hit=false
    for(let j=0;j<7;j++){
      const fy=(j-3)*.76
      if(depth+fy<.5)continue
      const dy=(fy-v)/height
      if(Math.abs(dy)>1)continue
      const span=width*(needles?1-.49*dy:1)
      for(let i=0;i<9;i++){
        if((((i-4)*.88-u)/span)**2+dy*dy>1)continue
        const n=samples[j*9+i]++
        if(n===0)covered++
        if(n===1)overlap++
        hit=true
      }
    }
    if(hit)count++
  }
  canopy.coverage=covered/63;canopy.layers=overlap/63
  return count>=3?smooth(.41,.76,canopy.coverage+.15*canopy.layers):0
}

export function sightlines(time:number,d:Day,p:Vector3,camera:OrthographicCamera,trees:readonly Tree[],
  yaw:number,stalk:boolean,floor:(x:number,z:number)=>number){
  const m=camera.matrixWorldInverse.elements
  const reset=d.region!==region||Math.hypot(px-p.x,pz-p.z)>3||time<last
  const dt=time-last
  last=time;region=d.region
  if(!canopy.enabled||d.inside){
    checked=-1;goal=clearing.z=recovery.w=0;focus=''
    return
  }
  if(reset||checked<0||time-checked>.19||Math.abs(px-p.x)+Math.abs(pz-p.z)>.5){
    goal=density(trees,p,m,Math.min(d.air.leaves,1-d.air.leafFall))
    checked=time;px=p.x;pz=p.z
  }
  const ease=reset?1:1-Math.exp(-dt*5)
  const x=Math.sin(yaw),z=Math.cos(yaw)
  clearing.x+=((stalk?1.12*(x*m[0]+z*m[8]):0)-clearing.x)*ease
  clearing.y+=((stalk?1.12*(x*m[1]+z*m[9]):0)-clearing.y)*ease
  clearing.z+=((stalk?5.55:4.65)*goal-clearing.z)*ease
  clearing.w=Math.max(.62,m[6])
  let closest=8.4,id=''
  for(const r of routes){
    if(r.range.region!==d.region)continue
    const a=d.wildlife[r.range.id]
    if(!a||!recoverable(a,d.body.minutes))continue
    const distance=Math.hypot(a.x-p.x,a.z-p.z)
    if(distance<closest){closest=distance;id=r.range.id}
  }
  if(id){
    const a=d.wildlife[id],dx=a.x-p.x,dz=a.z-p.z,dy=floor(a.x,a.z)-p.y+.26
    if(id!==focus)recovery.w=0
    focus=id
    recovery.x=dx*m[0]+dz*m[8]
    recovery.y=dx*m[1]+dy*m[5]+dz*m[9]
    recovery.z=dx*m[2]+dy*m[6]+dz*m[10]
  }else if(reset)recovery.w=0
  recovery.w+=(1-smooth(6.4,8.4,closest)-recovery.w)*ease
}
