import {rng,smooth} from '../land'
import type {Circle} from '../region'
import type {Rock} from '../rocks'
import type {Tree} from '../trees'
import {openViews} from '../sightlines'
import {offset} from '../survival/camp'
import {banks} from '../survival/fishingBanks'
import {ranges} from '../survival/ranges'
import {windfallSites} from '../survival/windfallSites'
import {outerPatches,outerSnags} from './outlands'
import {bank,burn,campShelves,core,crest,flats,ground,meadow,reserved,trail} from './land'
import {circuits,type Line} from './roads'

const {abs,sin,cos,min,hypot}=Math
type View=[number,number,number]

// Lay out layers in order. The previous map's out-of-bounds backdrop
// gives way to playable ground, leaving the old portage seeds intact.
export function* valley(trees:Tree[],stones:Rock[],circles:Circle[]){
  const keep=(x:number,z:number,r:number)=>core(x,z)<1&&trail(x,z)>r+.84
  for(const group of [trees,stones]){
    for(let i=group.length-1;i>=0;i--){
      const t=group[i]
      if(!keep(t.x,t.z,'rx' in t?t.rx:.34))group.splice(i,1)
    }
  }
  // Remove the matching collider with its parent. A thin trunk's
  // collision radius is smaller than the clearance allowed for its crown.
  for(let i=circles.length-1;i>=0;i--){
    const {x,z}=circles[i]
    if(!trees.some(t=>t.x===x&&t.z===z)&&!stones.some(t=>t.x===x&&t.z===z))circles.splice(i,1)
  }
  // An animal's feeding path needs a clear strip but no painted ground.
  const views:View[]=[[76,-36,7],[-17.6,44.8,3],[0,79,5],[0,-94,5],[46,-12,4],[-80,-49,3.6],[22.3,-66,2.6]]
  const protectedSites:View[]=campShelves.map(([x,z])=>[x,z,3.7])
  protectedSites.push([-80,-49,3.18],[22.3,-66,2.2])
  for(const b of banks)if(b.region==='crossing'&&core(b.x,b.z)>0&&Math.max(abs(b.x),abs(b.z))<120){
    protectedSites.push([b.x,b.z,2.6])
    const fly=offset(b,-.2,2)
    views.push([fly.x,fly.z,3.1])
  }
  for(const p of windfallSites)if(p.region==='crossing'&&p.id>=2110)protectedSites.push([p.x,p.z,1.94])
  for(const [,x,z] of outerPatches)protectedSites.push([x,z,1.02])
  for(const [,,x,z] of outerSnags)protectedSites.push([x,z,2.27])
  views.push(...protectedSites)
  function protectPath(points:Line,game:boolean){
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[u,v]=points[i],n=Math.ceil(hypot(x-u,z-v)/(game?.88:1.7))
      for(let j=0;j<=n;j++){
        const point:View=[x+(u-x)*j/n,z+(v-z)*j/n,game?1.25:1.57]
        views.push(point)
        if(game)protectedSites.push(point)
      }
    }
  }
  for(const line of Object.values(circuits))protectPath(line,false)
  for(const range of ranges)if(range.region==='crossing'&&core(...range.path[0])>1&&Math.max(...range.path[0].map(abs))<120)protectPath(range.path,true)
  const clear=(x:number,z:number,r:number)=>!reserved(x,z)&&trail(x,z)>1.24+r&&
    !protectedSites.some(([u,v,w])=>abs(u-x)<w+r&&abs(v-z)<w+r&&(u-x)**2+(v-z)**2<(w+r)**2)

  // Three great teeth of exposed granite stand against the northern skyline
  // of the saddle. Lower shelves flank the path leading toward the post.
  const seed=rng(85484)
  function rock(x:number,z:number,r:number,h:number,landmark=false){
    if(!landmark&&(core(x,z)<2||!clear(x,z,r)||bank(x,z)<r*.66))return
    const rz=r*(.68+.32*seed())
    const y=ground(x,z)-min(.24,.18*h)
    stones.push({x,z,rx:r,rz,h,y,seed:4853+stones.length,wet:bank(x,z)<1})
    if(h>.35)circles.push({x,z,r:r*.91})
  }
  for(const [x,z,r,h] of [[40,-14,1.54,5.1],[43.6,-16.7,2.08,7.2],[48.2,-18.5,1.74,5.9]]){
    rock(x,z,r,h,true)
    rock(x+.62,z+.68,r*.9,h*.58,true)
    for(let i=0;i<14;i++)rock(x+seed()*5-2.5,z+seed()*3,.34+seed()*.79,.47+1.8*seed())
  }
  for(const [x,z,h,n] of [
    [-83,-28,3,14],[-94,-64,4,10],[-48,-83,4,12],[-19,-96,3,7],
    [-46,-46,3.8,10],[-34,-28,3.2,9],[34,-92,4,15],[43,-73,3.7,13],
    [65,-55,4.2,19],[29,-13,3,10],[49,-28,4.5,14],[83,-42,3.8,8],
    [37,6,2.2,10],[52,43,4.4,9],[25,34,2.4,6],[61,73,4,13],
    [-53,60,3,12],[-83,74,3.8,16],[-60,-14,4,9],[-95,12,4,9]
  ]){
    for(let i=0;i<n;i++){
      const u=x+i*1.6,v=z+3.6*sin(i*.38)+seed()
      rock(u,v,1.4+.9*seed(),h*(.69+.55*seed()))
      rock(u-.54,v+1.95,.44+seed(),h*(.19+.31*seed()))
    }
  }
  for(let i=0;i<214;i++){
    const x=seed()*206-103,z=seed()*206-103
    if(flats(z)>.32&&abs(x)<35||meadow(x,z)>.4)continue
    const size=.4+seed()**2*1.53
    for(let j=0;j<8;j++){
      const r=j?size*(.11+.48*seed()):size
      rock(x+(seed()-.5)*size*3,z+(seed()-.5)*size*2.5,r,r*(.55+.56*seed()))
    }
  }

  const rand=rng(352875)
  for(let i=0;i<15600;i++){
    if(i%520===0)yield .12+.81*i/15600
    const x=rand()*235-117.5,z=rand()*235-117.5
    if(core(x,z)<1.1||bank(x,z)<.71||!clear(x,z,.48))continue
    const scar=burn(x,z),ridge=crest(x,z),glade=meadow(x,z)
    const damp=flats(z)*smooth(22,1,bank(x,z))
    const vale=smooth(38,12,hypot(x-55,z-20))
    const patch=sin(.29*x-.17*z)+cos(.37*z+.16*x)
    if(rand()<glade*1.39+ridge*1.57+damp*.87+.06*patch)continue
    const gap=3.6+scar+ridge*2+glade*2+patch*.65
    if(trees.some(t=>abs(t.x-x)<gap&&(t.x-x)**2+(t.z-z)**2<gap*gap)||
       circles.some(t=>abs(t.x-x)<4&&(t.x-x)**2+(t.z-z)**2<(t.r+.62)**2))continue
    const leaf=vale*.69+glade*.8+(bank(x,z)<4?.4:.09)
    const kind=rand()<.041+.78*scar+.37*damp?'snag':rand()<leaf?
      rand()<.43+.45*vale?'birch':'aspen':rand()<.42?'pine':'fir'
    const young=rand()<.18+.42*scar
    const h=young?2.4+rand()*3.8:kind==='snag'?5+rand()*7:kind==='birch'||kind==='aspen'?7+rand()*6:9+rand()*7.3
    const height=h*(1-.46*damp-.5*ridge)
    trees.push({x,z,height,kind,y:ground(x,z)-.085,seed:Math.floor(rand()*1e6)})
    circles.push({x,z,r:height*(kind==='pine'?.021:.017)})
  }
  yield .93
  openViews(trees,ground,views)
}
