import * as T from 'three'
import type {Environment} from '../environment'
import type {Quality} from '../world'
import type {Circle} from '../region'
import {openViews} from '../sightlines'
import {cutaway} from '../air'
import {rng} from '../land'
import {forest,type Tree} from '../trees'
import {stage} from './build'
import {rockGroups,type Rock} from '../rocks'
import {oldBank as bank,ground as surface,oldReserved as reserved,oldTrail as trail} from './land'
import {portage as roads} from './roads'
import {valley} from './stands'
import {crossingEarth} from './earth'
import {riverBrush} from './brush'

const ground=(x:number,z:number)=>surface(x,z,true)
const {abs,cos,sin,min,hypot}=Math

// From this oblique angle, a tall spruce several metres south of a path can
// conceal both it and the next turn. Keep low, broken crowns on the near side.
function sightlines(){
  const views=[[-11,0,3],[-25,3,3],[11,-14,4],[8,6,3.8],[21,-11,3],[-24,-13,3]]
  for(const road of roads)for(let i=1;i<road.length;i++){
    const [x,z]=road[i-1],[u,v]=road[i],length=hypot(x-u,z-v)
    for(let d=0;d<length;d+=1.1)views.push([x+(u-x)*d/length,z+(v-z)*d/length,1.21])
  }
  const heights=views.map(([x,z])=>ground(x,z))
  return (x:number,z:number,y:number,h:number)=>{
    for(let i=0;i<views.length;i++){
      const view=views[i],u=x-view[0],v=z-view[1]
      const near=u*.407+v*.914,side=abs(u*.914-v*.407)
      if(near<=0||near>24||side>view[2]+h*.135)continue
      h=min(h,near*.71+heights[i]-y)
    }
    return h
  }
}

function bluffs(stones:Rock[],circles:Circle[]){
  const rand=rng(7886)
  function rock(x:number,z:number,r:number,h:number){
    const wet=bank(x,z)<1
    if(bank(x,z)<r||reserved(x,z)||trail(x,z)<1.63+r)return
    const rz=r*(.68+.35*rand()),y=ground(x,z)-min(.2,h*.14)
    stones.push({x,z,rx:r,rz,h,y,wet,seed:1760+stones.length})
    if(h>.31)circles.push({x,z,r:r*.89})
  }
  // Stepped faces on the far side of both ridge paths. Lower pieces
  // tumble toward the water, leaving a gap at the head of the bridge.
  for(const [x,z,rise,n] of [
    [-29,-10,3.7,5],[-22,-23,4.2,7],[-14,-21,2.8,5],
    [9,-26,3.2,6],[15,-20,2.8,4],[24,-18,4.5,5],[27,-6,2.9,5]
  ]){
    for(let i=0;i<n;i++){
      const px=x+i*1.72,pz=z+sin(i*.94)+rand()
      rock(px,pz,1.3+rand()*.72,rise*(.58+.48*rand()))
      rock(px-.61,pz+1.73,.71+rand(),rise*(.21+.23*rand()))
    }
  }
  for(const [x,z,r] of [
    [-17,-1.8,1.15],[-18,-10,1.36],[-30,8,1.17],[-15,9,.8],[-9,-6,.8],
    [8,-21.5,1.15],[16,-12,1.04],[12,-4.5,.63],[17,6,.98],[26,6,1.7]
  ]){
    for(let i=0;i<11;i++){
      const size=i?r*(.12+rand()*.59):r
      rock(x+3*r*(rand()-.5),z+2.42*r*(rand()-.5),size,size*(.51+.45*rand()))
    }
  }
  for(let i=0;i<500;i++){
    const x=rand()*22-11,z=rand()*51-32
    if(bank(x,z)>1.9)continue
    const r=.14+.48*rand()**2
    rock(x,z,r,r*(.5+.34*rand()))
  }
}

function grove(trees:Tree[],circles:Circle[]){
  const rand=rng(31817),heightLimit=sightlines()
  function add(x:number,z:number,h:number,kind:Tree['kind'],gap:number){
    if(bank(x,z)<.62||reserved(x,z)||trail(x,z)<1.91)return
    if(trees.some(t=>(x-t.x)**2+(z-t.z)**2<gap**2))return
    if(circles.some(o=>(x-o.x)**2+(z-o.z)**2<(o.r+.45)**2))return
    const y=ground(x,z)-.082,height=heightLimit(x,z,y,h)
    if(height<1.93)return
    trees.push({x,z,y,height,kind,seed:Math.floor(rand()*678123)})
    if(abs(x)<34&&z> -28&&z<15)circles.push({x,z,r:height*(kind==='pine'?.021:.017)})
  }
  // Towering hemlocks west of the fork. A much paler poplar stand backs
  // the high crossing. Keep one old lightning-struck trunk on each bank.
  for(const [x,z,h,kind] of [
    [-28,-1.9,15,'fir'],[-23,-1.3,12,'pine'],[-21,-3.3,16,'fir'],[-19,-.96,8,'aspen'],
    [-15,-2,11,'pine'],[-16.9,-5,15,'fir'],[-5.8,-3.7,9,'snag'],[-8,-6,8,'birch'],
    [-20,-13,18,'pine'],[-16,-13,15,'fir'],[-9.2,-21.4,12,'birch'],[-6.9,-23,13,'aspen'],
    [6.8,-21.1,15,'pine'],[10,-19,11,'birch'],[13,-18.3,13,'fir'],[16,-15,14,'pine'],
    [8.2,-6.3,9,'snag'],[6,-2.6,8.5,'aspen'],[13,3.1,11,'birch'],[16,3,13,'pine']
  ] as const)add(x,z,h,kind,1.62)
  for(let i=0;i<4500;i++){
    const x=rand()*108-54,z=rand()*90-51
    const wet=bank(x,z)<4.1
    const p=sin(x*.42-z*.11)+cos(z*.35+x*.13)
    const ridge=hypot(x-21,z+11)<6.7||hypot(x+24,z+13)<5
    if(ridge&&rand()<.77)continue
    const gap=wet?3.42:p<-.51?4.08:p>.6?2.53:3
    const v=rand(),kind=v<.044?'snag':v<(wet?.33:.12)?'birch':v<(wet?.56:.21)?'aspen':v<.57?'pine':'fir'
    const h=rand()<.17?2.42+rand()*3.9:(kind==='birch'||kind==='aspen'?6.3:8.5)+rand()*6.4
    add(x,z,h,kind,gap)
  }
}

export function* crossingForest(scene:T.Scene){
  const circles:Circle[]=[],trees:Tree[]=[],stones:Rock[]=[]
  bluffs(stones,circles)
  grove(trees,circles)
  // Sloping shelves at the edges of the trail, above the flood line.
  openViews(trees,ground,[[-18.6,8.1,3.7],[-12.1,5,2.6],[-15,-10,2.8],[13.8,-6,2.9],[13,6,3.3]])
  yield* stage(.01,.10,valley(trees,stones,circles))
  const earth=yield* stage(.10,.51,crossingEarth(scene,trees,stones))
  yield .51
  const wind=forest(scene,trees,surface)
  const ledges=new T.Group()
  const stone=yield* stage(.56,.68,rockGroups(ledges,stones))
  scene.add(ledges)
  const reveal=cutaway([ledges])
  const brush=yield* stage(.68,1,riverBrush(scene,trees,circles,earth.contact))
  return {circles,trees,render(t:number,e:Environment,camera:T.OrthographicCamera,player:T.Vector3,q:Quality){
    earth.update(e)
    wind(t,player,camera,e)
    reveal(player,camera)
    stone(e)
    brush(t,q,e)
  }}
}
