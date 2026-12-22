import {rng,smooth} from '../land'
import {shape,type Rock} from '../rocks'
import type {Tree} from '../trees'
import {seed,side,stride} from '../survey/land'
import {contactShade,packTile,sampler,stoneBatch,surface,type Solid} from '../survey/surface'
import {bank,channel,deep,fen,height,meadow,reserved,scar,track,vale} from './land'
import {understory} from './brush'
import {clearings} from './places'
import {outcrops} from './ledges'

export type {Tile} from '../survey/surface'
export const sample=sampler(height)
const {abs,min,hypot,sin,cos}=Math
const habitat={height,bank,channel,track,
  scar:(x:number,z:number)=>scar(x,z)-meadow(x,z),
  fen:(x:number,z:number)=>fen(x,z)-vale(x,z)}
type Batch=ReturnType<typeof stoneBatch>
type Floor=(x:number,z:number)=>number

// A mixed-age stand straddles the ownership grid. Long swathes of open
// ground run between the darkest groves. Break up their edges at foot level.
function stand(x:number,z:number){
  return .41*sin(.103*x+.073*z+sin(.19*z))+.35*cos(.071*x-.129*z)+
    .24*sin(.297*z-.112*x)+.16*cos(.49*x+.37*z)
}

// Protect the walker's view of the road at gameplay pitch (40°), including
// bends and switchbacks. The near shoulder grows low scrub, the far one can
// still support trees. Beyond the top of a crown the sightline is clear.
function windowHeight(x:number,y:number,z:number,h:number,spread:number){
  for(let n=1;n<=23;n+=1.33){
    const u=x-.407*n,v=z-.914*n
    if(track(u,v)>1.32+spread)continue
    h=min(h,.778*n+height(u,v)-y-.26)
    if(h<1.65)break
  }
  return h
}

// Test the footprint too. In particular avoid rock toes jutting out across
// a turn, or burying a fire ring / the working position for an axe stroke.
function clear(x:number,z:number,r:number){
  const count=r>.9?12:r>.5?8:4
  for(let n=0;n<count;n++){
    const a=n*6.283185/count,u=x+cos(a)*r,v=z+sin(a)*r
    if(track(u,v)<1.7||reserved(u,v))return false
  }
  return true
}

// Keep placements separate from tessellation for offline route checks.
export function placements(column:number,row:number,shade=new Float32Array(stride**2)){
  const x0=column*side,z0=row*side
  const contact=contactShade(x0,z0,shade)
  // Leave a wedge of daylight between the camera and a clearing. Bring
  // the canopy back gradually in the foreground rather than felling a lane.
  const views=clearings.filter(([a,b])=>x0-a<32&&a-x0<40&&z0-b<39&&b-z0<39)
  const trees:Tree[]=[],rocks:Rock[]=[],solids:Solid[]=[]
  outcrops(x0,z0,side,contact,rocks)
  for(const {x,z,rx,h} of rocks)if(h>.42)solids.push({x,z,r:rx*.95})
  // Include every planting cell whose shade can reach across the boundary.
  // Each neighbour evaluates identical candidates in identical order.
  for(let i=-2;i<10;i++)for(let j=-2;j<10;j++){
    const local=i>=0&&j>=0&&i<8&&j<8
    const id=seed(x0/3+i,z0/3+j),rand=rng(id)
    const x=x0+i*3+.47+2.06*rand(),z=z0+j*3+.47+2.06*rand()
    const d=bank(x,z),road=track(x,z)
    if(d< -1.85||road<1.65||reserved(x,z))continue
    const y=height(x,z),dx=height(x+.5,z)-height(x-.5,z),dz=height(x,z+.5)-height(x,z-.5)
    const slope=hypot(dx,dz),rock=smooth(.44,1.1,slope)
    const cold=smooth(52,104,y),grass=meadow(x,z),fire=scar(x,z),swamp=fen(x,z)
    const heart=deep(x,z),birch=vale(x,z),patch=stand(x,z)
    const shore=smooth(3.2,.34,d)
    const scree=smooth(-.18,.91,stand(z+13,x-61))
    const chance=(.035+.11*scree+.46*rock+.43*shore+.17*cold)*(.58+.71*scree)
    // The main face of the ridge fractures along its steepest gradient.
    // Detached blocks step down into the valley. Beaches have lower caps.
    if(rand()<chance*(1-.81*swamp)*(1-.73*grass)){
      const r=.29+rand()**2*(.77+.59*scree-.51*shore)+rock*.96
      const reach=r+.07
      if(!clear(x,z,reach))continue
      let h=r*(.55+rand()*.77+rock*min(2.5,slope*.69))
      if(h>1.2)h=windowHeight(x,y,z,h,r)
      if(h<.19)continue
      function block(u:number,v:number,w:number,size:number,rise:number,key:number){
        contact(u,w,size*1.56,.57)
        const rz=size*(.69+rand()*.29)
        if(!local)return
        rocks.push({x:u,y:v,z:w,rx:size,rz,h:rise,seed:key,wet:d<1.4})
        if(rise>.42)solids.push({x:u,z:w,r:size*.89})
      }
      // Keep the choice of companion independent of tile ownership.
      const apron=rand()<.58
      block(x,y,z,r,h,id)
      if(apron&&r>.82){
        const angle=slope>.43?Math.atan2(-dz,-dx):id*.001
        const u=x+r*cos(angle),v=z+r*sin(angle),s=r*.52
        if(track(u,v)>1.75&&!reserved(u,v)&&clear(u,v,s+.08)){
          block(u,height(u,v),v,s,s*.93,id+1)
        }
      }
      continue
    }
    if(slope>.6)continue
    const damp=swamp>.42&&d>-.6
    if(d<1.13&&!damp)continue
    const density=(.52+.27*heart+.54*patch)*(1-.85*cold)*(1-.96*grass)*
      (1-.24*fire)*(1-.56*swamp)*(1-.38*shore)
    if(rand()>density)continue
    const snag=d<.62||rand()<.042+.66*fire+.54*swamp
    const leaf=rand()<(.19+.76*birch+.5*fire+.53*swamp)*(1-.89*heart)*(1-cold)
    const kind=snag?'snag':leaf?(rand()<.46+.28*birch?'birch':'aspen'):
      rand()<.36+.25*heart-.21*cold?'fir':'pine'
    const young=rand()<.23+.55*fire+.14*cold
    const size=young?2.6+rand()*3.05:6.1+rand()*6.8+heart*3.5
    let h=(snag?4.2+rand()*7.4:size)*(1-.52*cold)*(1-.24*swamp)
    const spread=h*(snag?.045:leaf?.23:.16)
    h=windowHeight(x,y,z,h,spread)
    for(const [a,b,r] of views){
      const dx=x-a,dz=z-b,near=.407*dx+.914*dz,offset=abs(.914*dx-.407*dz)
      if(near>0&&near<24&&offset<.78*r+spread){
        h=min(h,(near-.43*r)*.73+height(a,b)-y)
      }
    }
    if(h<2.18||!clear(x,z,h*.024))continue
    contact(x,z,min(5.85,h*.45),snag?.12:.36)
    contact(x,z,.58+.059*h,.54)
    if(local){
      trees.push({x,y:y-.12,z,height:h,seed:id,kind,darkening:snag?.81*fire:0})
      solids.push({x,z,r:.022*h})
    }
  }
  return {trees,rocks,solids}
}

// Set the skirt in the actual mesh. A low slab at a ravine edge can be
// standing on several metres of falling ground within a single footprint.
function slab(batch:Batch,rock:Rock,floorAt:Floor){
  const {x,z,h}=rock
  rock.y=floorAt(x,z)-.2*h
  const start=batch.weather.length
  shape(rock,batch,p=>{
    if(p.y<-.21*h)p.y=min(p.y,floorAt(x+p.x,z+p.z)-rock.y-.17)
  })
  const moss=.114*deep(x,z)-.097*scar(x,z)-.135*smooth(51,97,rock.y)
  for(let k=start;k<batch.weather.length;k+=4)batch.weather[k]+=moss
}

export function build(i:number,j:number){
  const grid=surface(i,j,habitat)
  const floorAt=(x:number,z:number)=>sample(grid.pos,x,z)
  const {trees,rocks,solids}=placements(i,j,grid.shade)
  for(const tree of trees)tree.y=floorAt(tree.x,tree.z)-.12
  const batch=stoneBatch()
  for(const rock of rocks)slab(batch,rock,floorAt)
  const brush=understory(grid,trees,batch,floorAt)
  return packTile(grid,trees,solids,batch,brush)
}
