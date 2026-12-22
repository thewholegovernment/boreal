import {rng,smooth} from '../land'
import {shape,type Rock} from '../rocks'
import {path,res,seed,stride} from './land'

type Batch=Parameters<typeof shape>[1]
type Floor=(x:number,z:number)=>number
const {abs,min,max,hypot}=Math

// The slope behind a tall fin can bury most of its base. Flare the skirt
// downhill into the foot of the wall. Keep the tops and the trail clear.
export function buttress(rock:Rock,batch:Batch,floorAt:Floor){
  const start=batch.positions.length
  const {x,z,h,y}=rock,back=z<path(x)
  const toes:{x:number,z:number,r:number}[]=[]
  shape(rock,batch,p=>{
    const weight=1-smooth(.07,.83,p.y/h)
    const front=smooth(-.45,.69,p.z)
    const distance=back?min(1.81,max(0,path(x+p.x)-z-p.z-1.87)):1.31
    p.z+=distance*front*weight
    // The original footprint covers the core. Extend it only where a
    // projecting base actually meets the walker, never under buried rock.
    if(front>0&&weight>0&&p.x**2+p.z**2>(rock.rx*.9+.16)**2){
      const u=x+p.x,v=z+p.z,r=.39
      const above=y+p.y-floorAt(u,v)
      if(above>-.12&&above<2.25&&!toes.some(t=>(t.x-u)**2+(t.z-v)**2<(t.r+.16)**2))
        toes.push({x:u,z:v-r,r})
    }
  })
  for(let k=start;k<batch.positions.length;k+=3){
    const v=(batch.positions[k+1]-y)/h
    batch.weather[k/3*4+3]*=.54+.46*smooth(-.14,.69,v)
  }
  return toes
}

export function ledges(batch:Batch,floorAt:Floor,pos:Float32Array,normal:Float32Array,relief:Int8Array){
  // One owner per lattice point, including along shared tile boundaries.
  for(let j=0;j<res;j++)for(let i=0;i<res;i++){
    const k=j*stride+i,up=normal[k*3+1]
    if(up<.68||up>.975||abs(relief[k])<47)continue
    const x=pos[3*k],z=pos[3*k+2],y=pos[3*k+1]
    if(y<.55||abs(z-path(x))<1.45)continue
    const id=seed(x*2,z*2)^17317
    const rand=rng(id)
    if(relief[k]<-47){
      if(rand()>.105)continue
      // The smallest loose pieces lie at the foot of a bank.
      for(let n=0;n<2;n++){
        const u=x+rand()-.5,v=z+rand()-.5,r=.055+rand()**2*.23
        if(abs(v-path(u))<1.2)continue
        shape({x:u,y:floorAt(u,v)-r*.19,z:v,rx:r,rz:r*.82,h:r*.64,seed:id+n},batch)
      }
    }else if(up>.85&&relief[k]>88&&rand()<.13){
      // Keep the stone on the shoulder. A boulder sticking out halfway
      // down the wall can look like a place to put a foot.
      const dx=normal[k*3],dz=normal[k*3+2],n=hypot(dx,dz)
      const u=x-.19*dx/n,v=z-.19*dz/n
      const r=.19+.31*rand()
      shape({x:u,y:floorAt(u,v)-r*.38,z:v,rx:r,rz:.83*r,h:r*.66,seed:id},batch)
    }
  }
}
