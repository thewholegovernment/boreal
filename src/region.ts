import {expand} from './wilderness'
import { trails,ground,bank,slope,riverX,riverWidth,level,pathDistance,rng,smooth } from './land'
import type {Tree} from './trees'
import type {Rock} from './rocks'

export const bundles = [[5.1,-2.65],[11.4,-.18],[25.4,-1.05],[-8,1.08],[-18.1,-10],[3.95,-10.1],[.82,7.6],[34,3]]
export const cairns=[[9,-2.95,.8],[23.65,1.13,.88],[30,1.1,.78],[42,7.8,.87],[34.5,15.12,.82],[30.2,23.9,.78],[21.7,29.4,.78],[15.5,25.71,1.28]]
export type Circle={x:number,z:number,r:number}
export function compose(){
  const random=rng(24612), trees:Tree[]=[], stones:Rock[]=[], circles:Circle[]=[]
  const rocksInStream:Rock[]=[]
  function rock(x:number,z:number,rx:number,rz:number,h:number,wet=false,y=ground(x,z)){
    const r={x,z,y,rx,rz,h,wet,seed:stones.length+502}
    stones.push(r)
    if(wet && y+h>level(z))rocksInStream.push(r)
  }
  // Outcrops trace the two lips of the falls and the broken south escarpment.
  for(const side of [-1,1]){
    for(let i=0;i<15;i++){
      const x=13+side*(3.6+2.15*i),z=-24+random()*.85
      rock(x,z,1.1+random(),1.5+random(),4+random()*2,i<3,1.55)
      if(i<4)rock(x,z+1.23,1.26,.97,1+random()*2,true,-.1)
    }
  }
  for(let i=0;i<20;i++){
    const x=8.8+i*1.03, z=23.65-(x-14)*.24
    const h=ground(x,z+1.9)
    rock(x,z-1,1.15+random()*.63,1.65,h*.65+random(),false,h*.29)
    rock(x,z-2.5,1.5,1.5,1+h*.27*random(),false,ground(x,z-3.5)-.18)
  }
  for(const [x,r] of [[11.2,.66],[14.7,.92],[13.6,.39]])rock(x,-24.84,r,r*.82,r*.68,true,5.58)
  for(let i=0;i<255;i++){
    const z=random()*90-43, x=riverX(z)+(random()>.5?1:-1)*(riverWidth(z)-1.14+random()*2)
    if(pathDistance(x,z)<.65 || Math.abs(z+24)<1.5)continue
    const a=.1+random()**3*.74
    rock(x,z,a,a*(.65+random()*.53),a*(.47+random()),true)
  }
  for(const [x,z,s] of [[-9,3.9,1.2],[-12,-4,1.9],[7,3.8,.81],[10,-5,1.1],[-5,8,1.36],[-23,3,2.6],[-15,-12,1.7],[-11,16,2],[29,6,1.3],[36,11,2],[43,16,1.6],[26,24,2],[15,30,1.4],[11,27,1.35],[31,-8,1.9],[2,-19,1.46]]){
    for(let i=0;i<10;i++){
      const a=s*(i===0?1:random()*.62), tx=x+(random()-.5)*3*s,tz=z+(random()-.5)*2.45*s
      if(pathDistance(tx,tz)<a+.12 || bank(tx,tz)<0)continue
      rock(tx,tz,a,a*.81,a*(.6+random()*.4))
    }
  }
  const add=(x:number,z:number,height:number,kind:Tree['kind'])=>{
    trees.push({x,z,kind,height,y:ground(x,z)-.08,seed:Math.floor(random()*1600000)})
    circles.push({x,z,r:height*(kind==='pine'?.021:kind==='fir'?.018:.016)})
  }
  // Framing trees at the homestead, gateway to the bridge, and lookout.
  add(-9,-3,11,'pine');add(-9.6,-6.9,13,'fir');add(-7.3,-8.5,10,'aspen')
  add(-3,-9,13.5,'fir');add(.45,-7,10,'pine');add(2,-5.2,8,'birch')
  add(-8.3,5.3,10,'fir');add(7.8,2.4,9,'pine');add(10,-5.8,8.4,'aspen')
  add(11,29,8,'pine');add(18.7,24.5,9.6,'pine');add(11.4,25.4,4.8,'fir')
  for(let i=0;i<5500;i++){
    const x=random()*136-68,z=random()*133-66
    if(x>-9&&x<7.9&&z>-9&&z<6 || z>4&&z<11&&x>-5&&x<6 || z>0&&z<7&&x>6&&x<16) continue
    if((x-14)**2+(z-27)**2<25 || z<-16&&z>-26&&x>3&&x<22)continue
    if(bank(x,z)<.85||slope(x,z)>1.18||pathDistance(x,z)<.72+random()*.77)continue
    const grove=Math.sin(x*.22+z*.3)+Math.cos(z*.4-x*.08)
    const spacing=(grove>.6?2.3:grove<-.55?3.85:2.99)
    if(trees.some(t=>(t.x-x)**2+(t.z-z)**2<spacing**2))continue
    if(stones.some(t=>((t.x-x)/(t.rx+.4))**2+((t.z-z)/(t.rz+.4))**2<1))continue
    const r=random(), near=bank(x,z)<4
    const kind=r<.05?'snag':r<(near?.41:.16)?'birch':r<(near?.65:.24)?'aspen':r<.57?'pine':'fir'
    const small=random()<.18
    let h=small?2+random()*3.6:(kind==='aspen'||kind==='birch'?7:9)+random()*6
    if(z>0&&z<22&&x>-4&&x<16) h*=.69
    add(x,z,h,kind)
  }
  // Test each crown against the projected centreline. Shorter trees on the
  // exposed hillside keep both sides of each bend visible during the climb.
  for(let i=12;i<trees.length;i++){
    const t=trees[i]
    if(t.x<12 || t.z<0)continue
    if(t.z>20&&t.z<43&&t.x<40)t.height*=.62
    for(const [x,z] of trails[0].slice(7)){
      const u=t.x-x,v=t.z-z,d=u*.407+v*.914
      if(d<0||d>19||Math.abs(u*.914-v*.407)>3.8)continue
      const gap=ground(x,z)+d*1.1-t.y
      t.height=Math.min(t.height,Math.max(1.45,gap*.63))
    }
    circles[i].r=t.height*.02
  }
  // Thin the foreground on selected sightlines, keeping a broken canopy at the edges.
  for(let i=trees.length-1;i>=12;i--){
    const {x,z}=trees[i]
    if((z>-.8&&z<11&&x>10&&x<23) || (z>-5&&z<-.8&&x>11&&x<20)
      || (x>10&&x<23&&z>23&&z<36) || (x>14&&x<29&&z>6&&z<17) || (x>19&&x<28&&z<-11&&z>-21) || (x>4&&x<15&&z>-14&&z<-8)
      || (x>22&&x<49&&z>0&&z<32&&pathDistance(x,z)<2.45)
      || (x>1&&x<8&&z>5&&z<14)){
      circles.splice(i,1);trees.splice(i,1)
    }
  }
  // The lookout sightline from the southeast intersects the far stand.
  for(let i=12;i<trees.length;i++){
    const t=trees[i]
    if(t.z>30 && t.z<50 && Math.abs(t.x-14-(t.z-27)*.445)<3.8){
      t.height=Math.min(t.height,(t.z-27)*.39)
      circles[i].r=t.height*.02
    }
  }
  // Evergreen windbreaks beyond the outer switchback and the upper pools.
  add(38,8.6,5.8,'fir');add(36.8,9,3.4,'pine');add(37.7,7.6,2.8,'fir')
  add(27,21,6.2,'snag');add(25,20.6,7.8,'pine')
  add(29.4,32.4,3.4,'fir');add(24.6,31.75,3.55,'pine')
  add(8,-26.5,6,'pine');add(9.5,-27.1,4,'fir');add(18,-25.8,5,'fir')
  // Low cairns mark forks along the climbing route.
  for(const [x,z,s] of cairns){
    let y=ground(x,z)-.08
    for(let n=0;n<4;n++){
      const w=(.57-.104*n)*s
      rock(x+n*.035,z,w,w*.84,w*.68,false,y)
      y+=w*.54
    }
  }
  // Wind-scoured shelves on the exposed outer bends.
  for(const [cx,cz] of [[39,10],[33,12.3],[28,19],[41,19.4],[35,23],[25,32],[12.6,28.7],[17.7,30.3]]){
    for(let i=0;i<12;i++){
      const x=cx+(random()-.5)*4.4,z=cz+(random()-.5)*2.2
      const a=.2+random()**2*1.17
      if(pathDistance(x,z)<a+.27 || trees.some(t=>Math.hypot(t.x-x,t.z-z)<a))continue
      rock(x,z,a,a*.67,a*(.51+random()*.38))
    }
  }
  expand(trees,circles,stones,rocksInStream)
  return {trees,stones,circles,rocksInStream}
}
