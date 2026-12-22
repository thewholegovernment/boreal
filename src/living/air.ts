import * as T from 'three'
import {bank as home,smooth} from '../land'
import {bank as river,meadow as pasture} from '../crossing/land'
import {meadow,town} from '../high/land'
import {seed} from '../survey/land'
import type {Tree} from '../trees'
import type {Frame,Habitat} from './frame'

const {sin,cos,min,max,abs,floor}=Math
const fair=(f:Frame)=>{
  const e=f.day.air
  return e.daylight>.56&&e.wind<.51&&e.rain<.08&&e.temperature>10&&e.snow<.1
}

// A single dynamic mesh for the few strokes of colour in the air. The
// vertices are world-space, so nothing moves with the inspection camera.
function flecks(parent:T.Group){
  const g=new T.BufferGeometry(),limit=144
  const xyz=new T.BufferAttribute(new Float32Array(12*limit),3)
  const rgb=new T.BufferAttribute(new Float32Array(12*limit),3)
  for(const a of [xyz,rgb])a.setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',xyz)
  g.setAttribute('color',rgb)
  const idx:number[]=[]
  for(let i=0;i<limit*4;i+=4)idx.push(i,i+1,i+2,i,i+2,i+3)
  g.setIndex(idx)
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}))
  mesh.frustumCulled=false
  mesh.name='Canopy drift'
  parent.add(mesh)
  let n=0,light=1
  const c=new T.Color()
  // Fold a lozenge along its length, from hinge to outer edge.
  function wing(x:number,y:number,z:number,a:number,w:number,d:number,lift:number,color:number){
    if(n>=4*limit)return
    const u=sin(a),v=cos(a),dx=d*u,dz=d*v,sx=w*v,sz=-w*u
    xyz.setXYZ(n,x-dx,y,z-dz)
    xyz.setXYZ(n+1,x+.68*sx-dx,y+.66*lift,z+.68*sz-dz)
    xyz.setXYZ(n+2,x+sx+dx,y+lift,z+sz+dz)
    xyz.setXYZ(n+3,x+.18*dx,y,z+.18*dz)
    c.setHex(color).multiplyScalar(light)
    for(let i=0;i<4;i++)rgb.setXYZ(n++,c.r,c.g,c.b)
  }
  function begin(f:Frame){
    n=0
    const e=f.day.air
    light=.05+.042*e.moon+(.78-.36*e.cloud)*e.daylight
  }
  function finish(){
    mesh.visible=n>0
    if(!n)return
    g.setDrawRange(0,n*1.5)
    for(const a of [xyz,rgb]){
      a.clearUpdateRanges();a.addUpdateRange(0,n*3);a.needsUpdate=true
    }
  }
  return {begin,wing,finish}
}
type Paint=ReturnType<typeof flecks>['wing']

function canopy(wing:Paint){
  let last:readonly Tree[]|undefined,sources:Tree[]=[]
  return (f:Frame)=>{
    const {player:p,day:{air:e},t}=f
    // The older fixed stands already include airborne birch leaves.
    const litter=smooth(247,281,e.day)*smooth(311,295,e.day)*e.leaves
    const snow=e.snow>.37,drip=e.wetness>.39&&e.temperature>1&&e.rain<.55
    if(!snow&&!drip&&!litter)return
    if(last!==f.trees){
      last=f.trees
      sources=f.trees.filter(s=>s.kind!=='snag'&&s.height>4.5&&(s.x-p.x)**2+(s.z-p.z)**2<29*29)
    }
    let groups=0
    for(const s of sources){
      if(abs(p.x-s.x)>18||abs(p.z-s.z)>17)continue
      const id=s.seed>>>0,broad=s.kind==='birch'||s.kind==='aspen'
      const a=(id%817)*.23,x=s.x+cos(a)*.79,z=s.z+sin(a)*.86
      const h=2.4+min(4.6,s.height*.18)
      if(snow&&!broad){
        // A small fall starts together, then fragments and drifts apart.
        const period=36+(id%54),age=(t+id%347)%period
        if(age>2.6||id%4>1+e.wind*2)continue
        if(age<f.dt&&!f.reset)f.call('bough',x,z,.68)
        for(let i=0;i<(f.quality==='low'?7:15);i++){
          const k=age/(1.04+i*.106)
          if(k>=1)continue
          const size=(i<3?.105:.052)*min(1,k*12,(1-k)*3)
          const b=a+i*2.4,r=(.17+k*.72)*sin(i*4)
          wing(x+cos(b)*r+e.windX*k*k*2.8,s.y+.13+h*(1-k*k),z+sin(b)*r+e.windZ*k*k*2.8,
            b+t,size,size*.82,size*.66,0xe4f5ff)
        }
      }else if(litter&&broad&&max(abs(x),abs(z))>=120&&id%100<litter*98){
        const k=(t*(.083+id%4*.009)+id%57*.017)%1,b=a+15*k
        const size=.126*min(1,k*10,(1-k)*7)
        wing(x+.57*cos(b)+e.windX*k*5,s.y+.16+h*(1-k)+.13*sin(3*b),z+.63*sin(b*.81)+e.windZ*k*5,
          b,size*cos(1.4*b),size*.8,size*sin(1.4*b),id%3?0xe9a741:0xe07435)
      }else if(drip&&(!broad||e.leaves>.4)){
        const age=(t+id%523*.17)%(9+id%21)
        if(age>1)continue
        if(age<f.dt&&!f.reset)f.call('drip',x,z,.41)
        wing(x+e.windX*age*.37,s.y+.16+h*(1-age*age),z+e.windZ*age*.37,a,.032,.016,.16,0xc5d7db)
      }else continue
      if(++groups>=(f.quality==='low'?4:8))break
    }
  }
}

function insects(wing:Paint){
  type Patch={x:number,y:number,z:number,id:number,bank:boolean}
  const beds:Patch[]=[]
  let last:readonly Tree[]|undefined
  return (f:Frame)=>{
    if(!fair(f))return
    const {day:{air:e,away},player:p,t}=f
    if(last!==f.trees){
      last=f.trees;beds.length=0
      const shore=away?river:home
      // Sparse sunlit patches and sheltered banks, fixed to the land.
      const u=floor(p.x/7),v=floor(p.z/7)
      for(let i=u-3;i<=u+3;i++)for(let j=v-3;j<=v+3;j++){
        const id=seed(i,j),x=i*7+1+id%51*.1,z=j*7+1+(id>>>9)%51*.1
        const edge=shore(x,z)
        if(edge<.7||away&&town(x,z))continue
        const bank=edge<3.9
        if(!bank){
          if(id%17>=(away&&max(meadow(x,z),pasture(x,z))>.45?6:2))continue
          if(f.trees.some(s=>(s.x-x)**2+(s.z-z)**2<9))continue
        }
        if(f.open(x,z))beds.push({x,y:f.height(x,z),z,id,bank})
      }
    }
    for(const {x,y,z,id,bank} of beds){
      if(abs(p.x-x)>13||abs(p.z-z)>12)continue
      const a=id%722*.37+t*.92
      if(bank){
        if(e.sunY>.48||e.wind>.31||f.quality==='low')continue
        for(let i=0;i<7;i++){
          const b=i*7.79+a*2
          wing(x+.42*sin(b*.69),y+.61+.23*sin(b)+.08*sin(4*b),z+.27*cos(b*.97),
            b,.018,.012,.017,0xffedbc)
        }
      }else if(e.sunY>.24&&e.cloud<.58){
        const k=(t+id%349)%(17+id%9)
        if(k>12)continue
        const r=.097*min(1,k,12-k),flap=.76+.68*sin(32*t+id%56)
        const u=x+cos(a)*.87,v=z+.58*sin(a*2)
        const h=y+.51+.22*sin(2.7*a)+.051*cos(9*a)
        for(let i=-1;i<=1;i+=2)wing(u,h,v,a,r*i*cos(flap),r*.61,r*sin(flap),id%3?0xfff3be:0xf1a543)
      }
    }
  }
}

export const airLife:Habitat=parent=>{
  const brush=flecks(parent),branches=canopy(brush.wing),bugs=insects(brush.wing)
  return f=>{
    brush.begin(f)
    branches(f)
    bugs(f)
    brush.finish()
  }
}
