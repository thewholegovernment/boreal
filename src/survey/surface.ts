import type {Brush} from '../flora'
import type {shape} from '../rocks'
import type {Tree} from '../trees'
import {res,side,stride} from './land'

const {floor,max,min,hypot}=Math
export const spacing=side/res
// Two metres of surrounding ground supply the same light and shade to
// adjoining tiles, even when the other tile has yet to be requested.
const border=4,pitch=stride+2*border
const vertices=stride**2
export type Solid={x:number,z:number,r:number}
type Field=(x:number,z:number)=>number
export type Habitat={
  height:Field,track:Field,bank:Field,channel:(z:number)=>number,
  // Signed pairs share a channel. Positive values are burn or fen.
  // Negative values are pale meadow or birch woodland.
  scar:Field,fen:Field
}
// Match the mesh diagonal exactly, even at negative coordinates. Both the
// worker (roots, ledges) and simulation (soles, collisions) use this surface.
export const sampler=(height:Field)=>function sample(pos:Float32Array,x:number,z:number){
  const u=(x-pos[0])/spacing,v=(z-pos[2])/spacing,i=floor(u),j=floor(v)
  if(i<0||j<0||i>=res||j>=res)return height(x,z)
  const a=u-i,b=v-j,k=3*(i+stride*j)+1
  const ne=pos[k+3],sw=pos[k+stride*3]
  return a+b<=1?(1-a-b)*pos[k]+a*ne+b*sw:
    (a+b-1)*pos[k+stride*3+3]+(1-b)*ne+(1-a)*sw
}

// Compute extents off the render thread. The plants alone can have
// tens of thousands of vertices in one stand.
function bounds(pos:Float32Array){
  let l=Infinity,r=-Infinity,a=Infinity,b=-Infinity,u=Infinity,v=-Infinity
  for(let k=0;k<pos.length;k+=3){
    l=min(l,pos[k]);r=max(r,pos[k])
    a=min(a,pos[k+1]);b=max(b,pos[k+1])
    u=min(u,pos[k+2]);v=max(v,pos[k+2])
  }
  return [l,a,u,r,b,v] as const
}
export function contactShade(x0:number,z0:number,shade:Float32Array){
  return function contact(x:number,z:number,r:number,amount:number){
    const u=(x-x0)/spacing,v=(z-z0)/spacing,w=r/spacing
    for(let j=max(0,Math.ceil(v-w));j<=min(res,v+w);j++){
      for(let i=max(0,Math.ceil(u-w));i<=min(res,u+w);i++){
        const d=((i-u)**2+(j-v)**2)/(w*w)
        if(d<1)shade[i+stride*j]+=amount*(1-d)**2
      }
    }
  }
}

export function surface(i:number,j:number,{height,track,bank,channel,scar,fen}:Habitat){
  const x0=i*side,z0=j*side
  const heights=new Float32Array(pitch*pitch),pos=new Float32Array(vertices*3)
  const relief=new Int8Array(vertices)
  const normal=new Float32Array(pos.length),cover=new Float32Array(vertices*4)
  const field=new Float32Array(vertices*4),shade=new Float32Array(vertices)
  let wet=false
  // Border normals use the same central difference on both sides.
  for(let v=-border;v<stride+border;v++)for(let u=-border;u<stride+border;u++){
    heights[(v+border)*pitch+u+border]=height(x0+u*spacing,z0+v*spacing)
  }
  // A plane has zero relief whatever its inclination. Positive curvature
  // catches skylight at a crest. Negative curvature marks a sheltered foot.
  const convexity=(m:number,r:number)=>4*heights[m]-heights[m-r]-heights[m+r]-heights[m-pitch*r]-heights[m+pitch*r]
  for(let v=0;v<stride;v++)for(let u=0;u<stride;u++){
    const k=v*stride+u,m=(v+border)*pitch+u+border,x=x0+u*spacing,z=z0+v*spacing,y=heights[m]
    const dx=heights[m-1]-heights[m+1],dz=heights[m-pitch]-heights[m+pitch]
    const n=1/hypot(dx,2*spacing,dz)
    const bend=(.69*convexity(m,2)+.47*convexity(m,4))*n
    relief[k]=Math.round(127*max(-1,min(1,bend)))
    pos[3*k]=x;pos[3*k+1]=y;pos[3*k+2]=z
    normal[3*k]=dx*n;normal[3*k+1]=2*spacing*n;normal[3*k+2]=dz*n
    const d=bank(x,z)
    cover[4*k]=track(x,z)
    cover[4*k+2]=scar(x,z)
    cover[4*k+3]=fen(x,z)
    if(y<.1)wet=true
    field[4*k]=-y;field[4*k+1]=-d;field[4*k+2]=max(.08,-d)
    field[4*k+3]=x-channel(z)
  }
  return {i,j,pos,normal,relief,cover,field:wet?field:undefined,shade}
}

export function stoneBatch(){
  return {positions:[] as number[],normals:[] as number[],colors:[] as number[],weather:[] as number[],blocker:[] as number[]}
}

export function packTile(grid:ReturnType<typeof surface>,trees:Tree[],solids:Solid[],batch:Parameters<typeof shape>[1],b:Brush){
  const {shade,...ground}=grid
  for(let k=0;k<vertices;k++)ground.cover[k*4+1]=min(1,shade[k])
  const stone={pos:new Float32Array(batch.positions),normal:new Float32Array(batch.normals),
    color:new Float32Array(batch.colors),weather:new Float32Array(batch.weather),blocker:new Uint8Array(batch.blocker)}
  const brush={pos:new Float32Array(b.pos),col:new Uint8Array(b.col),nor:new Int8Array(b.nor),
    wt:new Uint8Array(b.wt),growth:new Int8Array(b.growth),idx:b.wt.length<65536?new Uint16Array(b.idx):new Uint32Array(b.idx)}
  const boxes={ground:bounds(ground.pos),rock:bounds(stone.pos),plant:bounds(brush.pos)}
  return {...ground,stone,brush,trees,solids,boxes}
}
export type Tile=ReturnType<typeof packTile>

// Transfer geometry without cloning a forest's worth of vertex data.
export function serve(build:(i:number,j:number)=>Tile){
  self.onmessage=({data:{i,j}})=>{
    const t=build(i,j)
    const arrays=[t.pos,t.normal,t.relief,t.cover,...Object.values(t.brush),...Object.values(t.stone)]
    if(t.field)arrays.push(t.field)
    self.postMessage(t,{transfer:arrays.map(a=>a.buffer)})
  }
}
