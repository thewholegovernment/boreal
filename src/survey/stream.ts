import {build,sample,type Tile} from './tile'
import {east,height,key,side,south,tile,type Point} from './land'

export const radius=3,limit=(radius*2)**2
export type Address={i:number,j:number}
type Load=(address:Address)=>Promise<Tile>
type Entry={data:Tile,release:()=>void}

// Six by six resident squares. Advance the window half a tile before the
// player's tile changes. The 2 m dead band prevents thrashing on a turn.
export class Stream {
  private cx=Infinity
  private cz=Infinity
  private wanted=new Set<number>()
  private queue:Address[]=[]
  private active=new Map<number,Entry>()
  private loading=false
  error?:unknown
  built=0
  evicted=0
  discarded=0
  maxUpload=0
  constructor(private load:Load,private attach:(t:Tile)=>()=>void,
    private skip=(_i:number,_j:number)=>false){}
  get count(){return this.active.size}
  get full(){return this.wanted.size>0&&this.count===this.wanted.size}
  focus(x:number,z:number){
    if(Math.abs(x-this.cx*side)<=side*.5+2&&Math.abs(z-this.cz*side)<=side*.5+2)return
    this.cx=Math.round(x/side);this.cz=Math.round(z/side)
    this.wanted.clear();this.queue.length=0
    for(let i=this.cx-radius;i<this.cx+radius;i++)for(let j=this.cz-radius;j<this.cz+radius;j++){
      if(this.skip(i,j))continue
      const k=key(i,j)
      this.wanted.add(k)
      if(!this.active.has(k))this.queue.push({i,j})
    }
    for(const [k,entry] of this.active)if(!this.wanted.has(k)){
      entry.release()
      this.active.delete(k)
      this.evicted++
    }
    const dist=({i,j}:Address)=>((i+.5)*side-x)**2+((j+.5)*side-z)**2
    this.queue.sort((a,b)=>dist(a)-dist(b))
    if(!this.loading)void this.fill()
  }
  private async fill(){
    this.loading=true
    try{
      while(this.queue.length){
        const next=this.queue.shift()!,k=key(next.i,next.j)
        if(this.active.has(k))continue
        const data=await this.load(next)
        // A teleport or rapid reversal can make the worker's answer stale.
        if(!this.wanted.has(k)){this.discarded++;continue}
        const start=performance.now()
        this.active.set(k,{data,release:this.attach(data)})
        this.maxUpload=Math.max(this.maxUpload,performance.now()-start)
        this.built++
      }
    }catch(err){this.error=err;console.error(err)}
    finally{this.loading=false}
  }
  // If streaming ever falls behind, pause at the safety margin. Never walk
  // on substitute geometry, even during a landmark jump.
  ready(x:number,z:number){
    if(this.full)return true
    for(let i=tile(x-44);i<=tile(x+44);i++)for(let j=tile(z-44);j<=tile(z+44);j++)
      if(!this.skip(i,j)&&!this.active.has(key(i,j)))return false
    return true
  }
  floor=(x:number,z:number)=>{
    const t=this.active.get(key(tile(x),tile(z)))
    return t?sample(t.data.pos,x,z):height(x,z)
  }
  blocked?:(x:number,z:number)=>boolean
  open(x:number,z:number){
    if(this.blocked?.(x,z))return false
    if(Math.abs(x)>east||Math.abs(z)>south||this.floor(x,z)<-.41)return false
    const dx=this.floor(x+.27,z)-this.floor(x-.27,z)
    const dz=this.floor(x,z+.27)-this.floor(x,z-.27)
    if(dx*dx+dz*dz>(.54*.705)**2)return false
    return this.clear(x,z)
  }
  clear(x:number,z:number){
    // Adjacent owners may have roots, slabs or talus across this edge.
    for(let i=tile(x-4);i<=tile(x+4);i++)for(let j=tile(z-4);j<=tile(z+4);j++){
      if(this.skip(i,j))continue
      const t=this.active.get(key(i,j))
      if(!t)return false
      for(const c of t.data.solids)if((x-c.x)**2+(z-c.z)**2<(c.r+.23)**2)return false
    }
    return true
  }
  move(p:Point,dx:number,dz:number){
    const n=Math.ceil(Math.hypot(dx,dz)/.1)
    for(let i=0;i<n;i++){
      const x=p.x+dx/n,z=p.z+dz/n
      if(this.open(x,z)){p.x=x;p.z=z}
      else if(this.open(x,p.z))p.x=x
      else if(this.open(p.x,z))p.z=z
    }
  }
}

export function tileSource(makeWorker=()=>new Worker(new URL('./worker.ts',import.meta.url),{type:'module'}),generate=build){
  let worker:Worker|undefined
  try{worker=makeWorker()}catch{}
  async function fallback({i,j}:Address){
    await new Promise(requestAnimationFrame)
    return generate(i,j)
  }
  // Only one outstanding job, including during jumps. Older browsers and
  // WebViews that reject module workers build one tile per animation frame.
  const load:Load=address=>{
    const w=worker
    if(!w)return fallback(address)
    return new Promise(resolve=>{
      w.onmessage=({data})=>resolve(data)
      w.onerror=e=>{
        e.preventDefault()
        w.terminate();worker=undefined
        resolve(fallback(address))
      }
      w.postMessage(address)
    })
  }
  return {load,get mode(){return worker?'worker':'local'}}
}
