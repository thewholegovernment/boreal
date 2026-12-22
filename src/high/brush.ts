import {Brush,nurseLog,timber} from '../flora'
import {rng,smooth} from '../land'
import {shape} from '../rocks'
import type {Tree} from '../trees'
import {res,seed,stride} from '../survey/land'
import {spacing,type stoneBatch,type surface} from '../survey/surface'
import {bank,deep,fen,meadow,reserved,scar,town,track} from './land'

const {abs,min,max,sin,cos}=Math
type Floor=(x:number,z:number)=>number
type Grid=ReturnType<typeof surface>
type Point=[number,number,number]

// Exposed ribs follow the same ground triangles as the boots. The two
// flanks share a crest, which sometimes disappears into the duff.
function roots(b:Brush,t:Tree){
  const bark=t.kind==='pine'?0x72482e:0x533825
  for(let n=0;n<4;n++){
    const a=n*1.57+b.rand()*.92,len=t.height*(.071+b.rand()*.053)
    let last=0
    for(let i=0;i<=6;i++){
      const f=i/6,w=.172*(1-f)+.015,d=len*f,turn=a+.13*sin(7*f+n)
      const x=t.x+d*cos(turn),z=t.z+d*sin(turn),y=b.heightAt(x,z)
      const u=w*sin(turn),v=w*cos(turn),j=b.wt.length
      b.point([x-u,y-w*.5,z+v],bark,.46)
      b.point([x,y+w*(.76+.98*(1-f)**5)-f**4*.087,z],bark,.95)
      b.point([x+u,y-w*.56,z-v],bark,.53)
      if(i)for(let k=0;k<2;k++)b.idx.push(last+k,last+k+1,j+k,j+k,last+k+1,j+k+1)
      last=j
    }
  }
}

function duff(b:Brush,t:Tree){
  const {x,z,kind}=t,leaf=kind==='aspen'||kind==='birch'
  const burn=scar(x,z),old=deep(x,z),dead=kind==='snag'
  if(!leaf&&t.height>12.1)roots(b,t)
  const bearing=b.rand()*6.283
  for(let k=0;k<(leaf?14:6);k++){
    const a=bearing+2.23*b.rand(),r=.19+2.27*b.rand()
    b.litter(x+r*cos(a),z+r*sin(a),a+.86*b.rand(),.08+b.rand()*.18,
      burn>.45?0x5d422e:leaf&&k%2?0xc69037:0x85572f,.78+b.rand()*.43,leaf)
  }
  // Small bleached limbs at the flood line. Downed timber in denser
  // stands decomposes under ferns, while burn scars carry charcoal.
  const shoal=bank(x,z)<2.7
  if(b.rand()>(dead?.39:shoal?.15:.025+.075*old))return
  const a=shoal?1.37+b.rand()*.63:bearing
  const len=1.61+b.rand()*1.8,r=.085+b.rand()*.081
  const point=(f:number):Point=>{
    const u=x+len*f*cos(a),v=z+len*f*sin(a)
    return [u,b.heightAt(u,v)+r*.72,v]
  }
  const p=point(.11),q=point(1)
  for(let k=0;k<=6;k++){
    const [u,y,v]=point(.11+.89*k/6)
    if(y<-.14||abs(y-p[1]-(q[1]-p[1])*k/6)>.1||track(u,v)<1.87||reserved(u,v))return
  }
  const first=b.col.length
  timber(b,p,q,r,a)
  if(old>.43&&r>.13)nurseLog(b,p,q,r,a)
  if(burn>.33)for(let k=first;k<b.col.length;k++)b.col[k]*=1-.81*burn
}

// Vegetation is gathered in drifts. The centre of a tall stand stays
// relatively quiet, while an exposed patch of meadow carries seed heads.
function grow(b:Brush,x:number,z:number,y:number,road:number,shadow:number){
  if(road<.84||y<-.19||town(x,z))return
  const m=meadow(x,z),wet=fen(x,z),burn=scar(x,z),cold=smooth(56,103,y)
  const p:Point=[x,y-.038,z]
  const sweep=sin(x*.63-z*.22+sin(z*.73))+cos(z*.81+x*.28)+.53*sin(x*.24+z*.93)
  const verge=road<1.72||reserved(x,z)
  if(sweep<-.82+shadow-.36*m&&!verge&&y>.4)return
  const rand=()=>b.rand(),f=rand()
  const scale=(.81+.68*rand())*(1-.34*cold)*(verge?.66:1)*(1+.21*m+.19*wet)
  if((wet>.28&&sweep>-.21||y<.32)&&!verge){
    if(f<.42)b.rush(p,scale)
    else b.tuft(p,scale*1.1,true,0x929348)
  }else if(m>.35&&sweep>.35&&f<.24&&!verge){
    b.flowers(p,scale,f<.155?0xfff5cf:f<.206?0xe5ac43:0xb68cd0)
  }else if(burn>.34&&sweep>.62&&f<.21&&!verge){
    b.flowers(p,scale,f<.08?0xb68cd0:0xc55d85)
  }else if(cold<.48&&m<.4&&!verge&&f<.073)b.shrub(p,scale,false)
  else if(wet<.46&&burn<.3&&m<.4&&!verge&&f<.19&&cold<.33)b.fern(p,scale*.85,shadow>.12)
  else{
    const tint=m>.35?(sweep>.72?0xc4ab5e:0xa19b46):
      burn>.3||cold>.36?0xb29756:shadow>.39?0x5e7936:sweep>.56?0xa29e3d:0x82933e
    b.tuft(p,scale,false,tint)
    if(!verge&&(f<.53||m>.36)){
      const u=x+rand()*.81-.4,v=z+rand()*.78-.4
      b.tuft([u,b.heightAt(u,v)-.038,v],scale*.68,false,tint)
    }
  }
}

export function understory(grid:Grid,trees:Tree[],batch:ReturnType<typeof stoneBatch>,floorAt:Floor){
  const {i,j,pos,normal,cover,relief,shade}=grid
  const b=new Brush(seed(i,j)^82822,undefined,floorAt),rand=rng(seed(i,j)^391331)
  for(const t of trees)duff(b,t)
  // Sample the existing mesh. This picks up narrow spits of land and
  // tributaries without building a separate shoreline index.
  for(let v=0;v<res;v++)for(let u=0;u<res;u++){
    const k=u+v*stride,y=pos[3*k+1],up=normal[3*k+1],r=relief[k]
    if(y<-.56||up<.65)continue
    const path=cover[4*k],shore=y<.47
    const crest=r>65&&up>.83,foot=r< -54
    const x=pos[k*3]+spacing*rand(),z=pos[k*3+2]+spacing*rand()
    const verge=path>.88&&path<1.69
    if(up>.831&&rand()<.094+.095*max(0,-cover[4*k+2])+.067*max(0,cover[4*k+3])+(crest||shore?.124:verge?.19:0)){
      grow(b,x,z,floorAt(x,z),track(x,z),min(1,shade[k]))
    }
    // Weathered stone in the tread, scooped-out gravel bars and talus
    // tucked into the foot of the rock face. All low enough to step over.
    const tread=path<.8&&up<.95
    if(rand()>(shore?.079:foot?.126:crest?.075:tread?.089:path<1.83?.029:0))continue
    const h=floorAt(x,z)
    if(reserved(x,z)||h<-.54)continue
    const radius=tread?.31+.24*rand():.037+rand()**2*(shore||foot||crest?.29:.11)
    const rise=radius*(tread?.39:.58)
    const start=batch.weather.length
    shape({x,y:h-.36*rise,z,rx:radius,rz:radius*(.58+.37*rand()),h:rise,
      seed:seed(i*res+u,j*res+v),wet:shore},batch)
    for(let n=start;n<batch.weather.length;n+=4)batch.weather[n]-=tread?.34:.14
  }
  return b
}
