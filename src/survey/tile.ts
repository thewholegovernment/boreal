import {stations} from '../survival/expedition'
import {rng,smooth} from '../land'
import {Brush,timber} from '../flora'
import {shape,type Rock} from '../rocks'
import {buttress,ledges} from './ledges'
import type {Tree} from '../trees'
import {bank,channel,clearings,fen,height,path,res,scar,seed,side,stride,width} from './land'

const {abs,cos,sin,min,max,hypot,floor}=Math
const places=Object.values(clearings)
// The fault shows its bedding on both sides of the traverse. Place tall
// fins from the foot of each wall, with split blocks at the toe.
const fins:Rock[]=[]
for(const [start,end,near] of [[22,34,0],[35,49,0],[56,73,0],[81,89,0],[40,57,1],[62,82,1]]){
  const r=rng(1529+start)
  for(let x=start;x<end;x+=1.85+r()*2.05){
    const z=path(x)+(near?5.31:-4.65)+.89*(r()-.5)
    const a=height(x,path(x)),toe=height(x,z+(near?2.6:2.1))
    const cap=near?a-.81-r()*2.1:height(x,z-3.6)+r()*2-.64
    const h=(cap-toe)*(.48+.68*r())
    if(h<1)continue
    fins.push({x,z,y:toe-.22,h:h+.22,rx:1.49+1.04*r(),rz:1.43+.72*r(),seed:seed(start,floor(x*10))})
  }
}
const spacing=side/res
// Two metres of surrounding ground supply the same light and shade to
// adjoining tiles, even when the other tile has yet to be requested.
const border=4,pitch=stride+2*border
const vertices=stride**2
type Solid={x:number,z:number,r:number}
export type Tile=ReturnType<typeof build>

// Match the mesh diagonal exactly, even at negative coordinates. Both the
// worker (roots, ledges) and simulation (soles, collisions) use this surface.
export function sample(pos:Float32Array,x:number,z:number){
  const u=(x-pos[0])/spacing,v=(z-pos[2])/spacing,i=floor(u),j=floor(v)
  if(i<0||j<0||i>=res||j>=res)return height(x,z)
  const a=u-i,b=v-j,k=3*(i+stride*j)+1
  const ne=pos[k+3],sw=pos[k+stride*3]
  return a+b<=1?(1-a-b)*pos[k]+a*ne+b*sw:
    (a+b-1)*pos[k+stride*3+3]+(1-b)*ne+(1-a)*sw
}

// Independent seeds per planting cell. Evaluate a halo around each tile
// so the shadow of a trunk owned by the next tile reaches across the seam.
function plant(x0:number,z0:number,shade:Float32Array){
  const trees:Tree[]=[],rocks:Rock[]=[],solids:Solid[]=[]
  function contact(x:number,z:number,r:number,amount:number){
    const u=(x-x0)/spacing,v=(z-z0)/spacing,w=r/spacing
    for(let j=max(0,Math.ceil(v-w));j<=min(res,v+w);j++){
      for(let i=max(0,Math.ceil(u-w));i<=min(res,u+w);i++){
        const d=((i-u)**2+(j-v)**2)/(w*w)
        if(d<1)shade[i+stride*j]+=amount*(1-d)**2
      }
    }
  }
  for(const fin of fins){
    const {x,z,rx}=fin
    if(x<x0-4||x>x0+side+4||z<z0-4||z>z0+side+4)continue
    contact(x,z,3.17,.56)
    if(x>=x0&&x<x0+side&&z>=z0&&z<z0+side){
      rocks.push(fin)
      solids.push({x,z,r:rx*.9})
    }
  }
  for(let a=-2;a<10;a++)for(let b=-2;b<10;b++){
    const local=a>=0&&b>=0&&a<8&&b<8
    const id=seed(x0/3+a,z0/3+b),rand=rng(id)
    const x=x0+a*3+.48+2.04*rand(),z=z0+b*3+.48+2.04*rand()
    const y=height(x,z),d=bank(x,z),track=z-path(x)
    const slope=hypot(height(x+.5,z)-height(x-.5,z),height(x,z+.5)-height(x,z-.5))
    if(abs(track)<1.55||places.some(p=>(p.x-x)**2+(p.z-z)**2<3.6))continue
    const upland=smooth(58,107,y),ash=scar(x,z),bog=fen(x,z)
    const patch=.41*sin(x*.18+z*.16)+.34*cos(x*.13-z*.06)+.25*sin(z*.39)
    const face=smooth(.43,1,slope)
    // Fractured ledges, shoreline shingle and isolated lichen boulders.
    if(x>16&&x<94&&fins.some(f=>(x-f.x)**2+(z-f.z)**2<(max(f.rx,f.rz)+.43)**2))continue
    if(face>.33&&x>19&&x<91&&abs(track)<8&&abs(track)>2.8)continue
    if(d<1.2||rand()<.091+.46*face+.17*upland){
      if(d< -1.5||d<1.2&&rand()<.46)continue
      const r=min(.22+rand()**2*(d<1.2?.52:1.06)+face*.86,(abs(track)-.92)*.72)
      if(r<.19)continue
      const h=r*(.58+rand()*.62+face*.69)
      contact(x,z,r*1.64,.61)
      if(!local)continue
      rocks.push({x,y:y-.22*h,z,rx:r,rz:.84*r,h,seed:id,wet:d<1.2})
      if(h>.39)solids.push({x,z,r:r*.85})
      if(r>.51){
        const u=x-r*.83,v=z+r*.67,s=r*.52
        if(abs(v-path(u))>s+1.25){
          rocks.push({x:u,y:height(u,v)-s*.23,z:v,rx:s,rz:s*.69,h:s*.78,seed:id+1})
          if(s>.52)solids.push({x:u,z:v,r:s*.79})
        }
      }
      continue
    }
    const grove=smooth(650,768,-x)
    const basin=smooth(565,600,x)*smooth(735,683,x)*smooth(-16,-25,track)*smooth(-79,-50,track)
    if(slope>.6||rand()>(.61+.33*grove+.51*patch)*(1-.93*upland*(1-basin))*(1-.55*ash)*(1-.76*bog))continue
    const leaf=.2-.13*grove+.59*max(bog,smooth(0,230,-x)*smooth(480,274,-x))
    const t=rand()
    const kind=t<.055+.88*ash?'snag':t<leaf&&y<68?t<leaf*.62?'birch':'aspen':t<.65?'fir':'pine'
    const young=rand()<.24
    let h=(young?2.5+rand()*3.6:6.4+rand()*7.3)*(1-.45*upland*(1-basin))*(1-.26*ash)
    // From the south-east the near bank of the path is a natural window.
    // Only raise a tall crown if there is room to see the trail under it.
    if(track>0&&track<24&&kind!=='snag'){
      for(let n=1;n<=21;n+=1.5){
        const u=x-.407*n,v=z-.914*n
        if(abs(v-path(u))<1.5+h*.13)h=min(h,n*.72+height(u,v)-y-.26)
      }
    }
    // Keep the near lip of the lake overlook clear of tall boughs.
    if(abs(z+248)<17&&abs(x-58)<14&&z> -253)h=min(h,2.2+.46*(abs(z+248)+abs(x-58)))
    if(h<2.05)continue
    contact(x,z,min(5.9,h*.44),kind==='snag'?.14:.38)
    contact(x,z,.59+.057*h,.55)
    if(local){
      trees.push({x,y:y-.117,z,kind,height:h,seed:id})
      solids.push({x,z,r:.022*h})
    }
  }
  return {trees,rocks,solids}
}

function understory(i:number,j:number,floorAt:(x:number,z:number)=>number,trees:Tree[],normal:Float32Array,relief:Int8Array){
  const b=new Brush(seed(i,j)^82822,undefined,floorAt),rand=()=>b.rand()
  // Keep the blanket, hearth and lashings clear. Do not alter tree seeds,
  // collision or any terrain vertices when a tent is pitched.
  const near=stations.filter(c=>abs(c.x-(i+.5)*side)<16&&abs(c.z-(j+.5)*side)<16)
  const worn=(x:number,z:number)=>near.some(c=>abs(x-c.x)<1.95&&abs(z-c.z-.47)<1.95)
  for(let k=0;k<228;k++){
    const x=(i+rand())*side,z=(j+rand())*side,y=floorAt(x,z)
    const d=bank(x,z),t=abs(z-path(x)),cold=smooth(59,119,y)
    const patch=sin(.56*x+.53*z)+cos(.81*z-.33*x)
    if(worn(x,z)||t<.76||d<-.34||patch<-.62&&t>1.86&&d>1.2)continue
    if(abs(floorAt(x+.29,z)-y)>.19||abs(floorAt(x,z+.29)-y)>.19)continue
    const p:[number,number,number]=[x,y-.038,z]
    const scale=(.73+rand()*.78)*(1-.21*cold)
    const f=rand(),wet=fen(x,z),burn=scar(x,z)
    if(d<.51||wet>.46&&patch>.4&&t>2){
      if(f<.28)b.rush(p,scale)
      else b.tuft(p,scale,true,0x979449)
    }else if(f<.09&&t>1.87&&cold<.6)b.shrub(p,scale,false)
    else if(f<.25&&t>1.5&&cold<.35&&burn<.2)b.fern(p,scale*.86,true)
    else if(burn>.55&&f<.38&&patch>.66)b.flowers(p,scale,0xbf5983)
    else{
      const tint=cold>.36||burn>.31?0xb49852:patch>.65?0xaba33f:0x819143
      b.tuft(p,scale*(t<1.55?.6:1),false,tint)
      if(f<.79&&t>1.4){
        const u=x+.64*(rand()-.5),v=z+.67*(rand()-.5)
        b.tuft([u,floorAt(u,v)-.04,v],scale*.64,false,tint)
      }
    }
  }
  // Tufts follow the wet edge in drifts. Keep the wading line clear.
  for(let k=0;k<69;k++){
    const z=(j+rand())*side
    const x=channel(z)+(i*side+12<channel(z)?-1:1)*(width(z)+rand()*1.88-.24)
    if(x<i*side||x>=(i+1)*side||abs(z-path(x))<1.39||sin(.81*z)+rand()<.02)continue
    const p:[number,number,number]=[x,floorAt(x,z)-.04,z]
    if(k%3===1)b.rush(p,.84+rand()*.46)
    else b.tuft(p,1.04+rand()*.63,true,0x9c9c49)
  }
  for(let k=0;k<85;k++){
    const x=(i+rand())*side,z=path(x)+(rand()>.5?1:-1)*(.77+1.28*rand())
    if(z<j*side||z>=(j+1)*side||bank(x,z)<.28||worn(x,z))continue
    b.tuft([x,floorAt(x,z)-.037,z],.52+.48*rand(),false,0xa39b44)
  }
  for(const tree of trees){
    const {x,z}=tree
    for(let k=0;k<8;k++){
      const a=rand()*6.28,r=.24+2*rand()
      b.litter(x+cos(a)*r,z+sin(a)*r,a,.08+rand()*.21,k%2?0xba722e:0x996f3c,.7+rand()*.5,tree.kind==='aspen'||tree.kind==='birch')
    }
    if(tree.kind!=='snag'||rand()<.42)continue
    const u=x+2.76,v=z+.91
    if(worn(x+1.4,z+.45)||worn(u,v)||abs(z-path(x))<3.8||abs(floorAt(u,v)-tree.y)>.6)continue
    timber(b,[x,tree.y+.24,z],[u,floorAt(u,v)+.12,v],.15,.319)
  }
  // Isolated tufts break the silhouette of the turf along a drop.
  for(let v=0;v<res;v++)for(let u=0;u<res;u++){
    const k=u+v*stride
    if(relief[k]<93||normal[3*k+1]<.82||rand()>.21)continue
    const x=i*side+u*spacing,z=j*side+v*spacing
    if(abs(z-path(x))<1.36||floorAt(x,z)<.68)continue
    for(let n=0;n<2;n++){
      const a=x+rand()*.64-.32,c=z+rand()*.37-.18
      b.tuft([a,floorAt(a,c)-.037,c],.78+.58*rand(),false,n===1?0xb09a4b:0x909437)
    }
  }
  return {pos:new Float32Array(b.pos),col:new Uint8Array(b.col),nor:new Int8Array(b.nor),
    wt:new Uint8Array(b.wt),growth:new Int8Array(b.growth),idx:b.wt.length<65536?new Uint16Array(b.idx):new Uint32Array(b.idx)}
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

export function build(i:number,j:number){
  const x0=i*side,z0=j*side
  const heights=new Float32Array(pitch*pitch),pos=new Float32Array(vertices*3)
  const relief=new Int8Array(vertices)
  const normal=new Float32Array(pos.length),cover=new Float32Array(vertices*4)
  const field=new Float32Array(vertices*4),shade=new Float32Array(vertices)
  const {trees,rocks,solids}=plant(x0,z0,shade)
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
    cover[4*k]=z-path(x)
    cover[4*k+1]=min(1,shade[k])
    cover[4*k+2]=scar(x,z)
    cover[4*k+3]=fen(x,z)
    if(y<.1)wet=true
    field[4*k]=-y;field[4*k+1]=-d;field[4*k+2]=max(.08,-d)
    field[4*k+3]=x-channel(z)
  }
  const batch={positions:[] as number[],normals:[] as number[],colors:[] as number[],weather:[] as number[]}
  const floorAt=(x:number,z:number)=>sample(pos,x,z)
  for(const r of rocks){
    if(fins.includes(r))solids.push(...buttress(r,batch,floorAt))
    else shape(r,batch)
  }
  ledges(batch,floorAt,pos,normal,relief)
  // Shingle, broken slate treads and deposited scree. Low fragments
  // emphasise the grade; their tops are below the boot's step clearance.
  const gravel=rng(seed(i,j)^319)
  for(let n=0;n<205;n++){
    const x=x0+side*gravel(),z=z0+side*gravel(),d=abs(z-path(x)),y=floorAt(x,z)
    const shore=y<.52&&y>-.49
    if(!shore&&d>1.88)continue
    if(d<.67&&!shore&&gravel()<.84)continue
    const r=(shore&&d>.99 ? .33 : .13)*gravel()**2+.038
    const h=r*(.37+.35*gravel())
    shape({x,y:y-.21*h,z,rx:r,rz:r*.83,h,wet:shore,seed:seed(n+i*256,j)},batch)
  }
  for(let n=0;n<18;n++){
    const x=x0+(n+gravel()*.56)*side/18,z=path(x)+(gravel()-.5)*1.12
    if(z<z0||z>=z0+side||abs(floorAt(x+.5,z)-floorAt(x-.5,z))<.267||gravel()<.31)continue
    const y=floorAt(x,z),start=batch.weather.length
    shape({x,y:y-.16,z,rx:.28+gravel()*.19,rz:.4+gravel()*.47,h:.226,seed:seed(i,n)},batch)
    // Boots scour the high edge clean. Keep the downhill face in shade.
    for(let k=start;k<batch.weather.length;k+=4){
      batch.weather[k]-=.32
      batch.weather[k+3]*=.51+.53*smooth(.43,.88,batch.weather[k+2])
    }
  }
  for(const t of trees)t.y=floorAt(t.x,t.z)-.117
  const stone={pos:new Float32Array(batch.positions),normal:new Float32Array(batch.normals),
    color:new Float32Array(batch.colors),weather:new Float32Array(batch.weather)}
  const brush=understory(i,j,floorAt,trees,normal,relief)
  const boxes={ground:bounds(pos),rock:bounds(stone.pos),plant:bounds(brush.pos)}
  return {i,j,pos,normal,relief,cover,field:wet?field:undefined,stone,brush,trees,solids,boxes}
}
