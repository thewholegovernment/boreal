import type {Scene,Material,Mesh} from 'three'
import type {Tree} from '../trees'
import type {Circle} from '../region'
import {Brush,nurseLog,timber,undergrowth} from '../flora'
import {bank,ground,trail,reserved,burn,crest,flats,meadow,halfWidth,riverX,patches} from './land'

type Shade=(x:number,z:number,r:number)=>void
type Point=[number,number,number]
const {abs,hypot,cos,sin}=Math
const stem=(x:number,z:number):Point=>[x,ground(x,z)-.039,z]

function deadfall(b:Brush,circles:Circle[]){
  for(const [x,z,angle,length] of [
    [-24,-3.1,-.24,3.8],[-19,-7.2,1.8,3.5],[-29,6.9,-.12,0],
    [-18,7.2,.31,3.6],[-10.8,-8,1.2,0],[-8,8,.23,3.5],
    // Retire deadfall at the new trailheads. Retrying it farther from
    // the tread would put fresh obstacles on previously open camp ground.
    [14,-5,.72,3.4]
  ]){
    for(let i=0;i<12;i++){
      const u=x+cos(i*2.4)*i*.18,v=z+sin(i*2.4)*i*.18
      const r=length?.3:.35
      const p:Point=[u,ground(u,v)+(length?.18:-.165),v]
      const q:Point=[u+cos(angle)*length,0,v+sin(angle)*length]
      q[1]=length?ground(q[0],q[2])+.16:p[1]+.83
      const chunks:Circle[]=[]
      const n=length?8:0
      for(let j=0;j<=n;j++){
        const a=j/8,s=u+(q[0]-u)*a,t=v+(q[2]-v)*a
        if(reserved(s,t)||bank(s,t)<.6||circles.some(c=>hypot(c.x-s,c.z-t)<c.r+.45))break
        if(length&&abs(p[1]+a*(q[1]-p[1])-ground(s,t)-.18)>.097)break
        chunks.push({x:s,z:t,r})
      }
      if(chunks.length<=n)continue
      for(const piece of chunks)b.shade?.(piece.x,piece.z,length?.53:.79)
      circles.push(...chunks)
      timber(b,p,q,r,angle,!length)
      if(length)nurseLog(b,p,q,r,angle)
      break
    }
  }
}

export function* riverBrush(scene:Scene,trees:Tree[],circles:Circle[],shade:Shade){
  let tiles:Generator<number,void>
  const update=undergrowth(scene,trees,(mat,depth,detail)=>{
    const trunks=new Brush(84951,shade,ground)
    deadfall(trunks,circles)
    trunks.mesh(scene,mat,depth)
    // Sedge islands parallel the bend instead of ringing both banks.
    const sedge=new Brush(50381,shade,ground)
    for(const [side,start,run] of [
      [-1,-23,2.6],[-1,-12,5.8],[-1,-4.8,1.9],[-1,4.4,8],
      [1,-25,4.9],[1,-15,3.1],[1,-9,5.8],[1,4.7,1.6],[1,9,5.8]
    ]){
      for(let i=0;i<run*5;i++){
        const z=start+run*sedge.rand(),x=riverX(z)+side*(halfWidth(z)-.25+sedge.rand()*.97)
        if(abs(z-6.9)<2.3&&abs(x-6.05)<1.38)continue
        const scale=.71+.59*sedge.rand()
        if(i%4)sedge.tuft(stem(x,z),scale,true,0x989348)
        else sedge.rush(stem(x,z),scale)
        shade(x,z,.31*scale)
      }
    }
    sedge.mesh(scene,mat)
    // A broken reed edge, leaving clear casting pockets at the rises.
    for(const [sign,start,run] of [
      [-1,-82,7],[-1,-60,8],[1,-57,10],[1,-78,7],
      [-1,31,10],[-1,44.8,3],[-1,52,12],[1,30,13],[1,54,13]
    ]){
      const edge=new Brush(5021+start*10+sign,shade,ground)
      for(let i=0;i<run*5;i++){
        const z=start+edge.rand()*run,x=riverX(z)+sign*(halfWidth(z)+edge.rand()*1.25-.53)
        if(sin(z*1.62)+edge.rand()<-.47||trail(x,z)<.95)continue
        if(i%4)edge.tuft(stem(x,z),.78+.52*edge.rand(),true,0x929348)
        else edge.rush(stem(x,z),.78+.56*edge.rand())
        shade(x,z,.43)
      }
      edge.mesh(scene,mat)
    }
    tiles=paint(mat,detail)
  })
  yield* tiles!
  return update

  function* paint(mat:Material,detail:Mesh[]){
    for(let tx=-8;tx<8;tx++)for(let tz=-8;tz<8;tz++){
      yield ((tx+8)*16+tz+8)/256
      const centre=abs(tx+.5)<3&&abs(tz+.5)<3
      const marsh=abs(tx+.5)<2.5&&tz>=2&&tz<=4
      const seed=25846+tx*431+tz*8821
      const b=new Brush(seed,shade,ground),f=new Brush(seed+121,undefined,ground)
      const nearby=trees.filter(t=>abs(t.x-14*tx-7)<10&&abs(t.z-14*tz-7)<10)
      for(let i=0;i<(centre?87:marsh?129:55);i++){
        const x=(tx+b.rand())*14,z=(tz+b.rand())*14
        if(reserved(x,z))continue
        const d=bank(x,z)
        if(marsh&&d<6&&d>-.36&&flats(z)>.2&&abs(z-50)>1.15){
          if(b.rand()<.36)b.rush(stem(x,z),.71+.52*b.rand())
          else b.tuft(stem(x,z),1.37,true,0xa09743)
          shade(x,z,.36)
          continue
        }
        if(d<.4)continue
        const canopy=nearby.some(t=>(t.x-x)**2+(t.z-z)**2<5.87)
        const patch=sin(.76*x+.64*z)+cos(1.02*z-.53*x)
        if(patch<-.36&&(!canopy||b.rand()<.66))continue
        const variation=b.rand(),scale=.7+.61*b.rand()
        if(crest(x,z)>.36){
          if(variation<.53)b.tuft(stem(x,z),.54*scale,false,0xa29352)
        }else if(meadow(x,z)>.34||burn(x,z)>.38){
          // Fireweed colonises old burns. Dry, pale tussocks in the meadow.
          const scar=burn(x,z)>.38
          if(variation<.127&&patch>.2)b.flowers(stem(x,z),scale,scar?0xbf5983:0xede2bf)
          else b.tuft(stem(x,z),scale*1.19,false,scar?0x977336:0xc2ac58)
          for(let j=0;j<(scar?2:5);j++){
            const u=x+2.3*(f.rand()-.5),v=z+1.5*(f.rand()-.5)
            if(trail(u,v)>.81)f.tuft(stem(u,v),scale*(.5+.55*f.rand()),false,scar?0x887337:0xb9a453)
          }
        }else if(variation<.11){
          b.shrub(stem(x,z),scale,false)
          shade(x,z,.79)
        }else if(variation<(canopy?.39:.19)){
          b.fern(stem(x,z),scale*.81,canopy)
          shade(x,z,.56)
        }else{
          const tint=canopy?0x75813c:patch>.65?0xb19f4b:0x879742
          b.tuft(stem(x,z),scale,false,tint)
          shade(x,z,.26)
          for(let j=0;j<2;j++){
            const px=x+1.4*(b.rand()-.5),pz=z+1.4*(b.rand()-.5)
            f.tuft(stem(px,pz),scale*.83,false,tint)
          }
        }
      }
      // Thin blades on the shoulder leave both the tread and caches clear.
      for(let i=0;i<(centre?150:83);i++){
        const x=(tx+f.rand())*14,z=(tz+f.rand())*14,d=trail(x,z)
        if(bank(x,z)<.65||d<.98||d>1.81||abs(x-11)<2.75&&abs(z+13)<2.5||
           abs(x-8)<2.6&&abs(z-7)<2.8||patches.some(([,u,v])=>hypot(x-u,z-v)<.72))continue
        f.tuft(stem(x,z),.49+.35*f.rand(),false,0x989340)
      }
      for(const t of nearby){
        if(Math.floor(t.x/14)!==tx||Math.floor(t.z/14)!==tz)continue
        const broad=t.kind==='aspen'||t.kind==='birch'
        for(let i=0;i<(broad?19:6);i++){
          const a=f.rand()*6.28,r=.36+f.rand()*1.84
          const x=t.x+cos(a)*r,z=t.z+sin(a)*r
          if(bank(x,z)<.25||trail(x,z)<.4)continue
          f.litter(x,z,a*2,.141+.184*f.rand(),broad?(i%2?0xb76529:0xd59334):0x785432,.9,broad&&i>=6)
        }
      }
      b.mesh(scene,mat)
      const fine=f.mesh(scene,mat)
      if(fine)detail.push(fine)
    }
  }
}
