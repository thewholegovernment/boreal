import * as T from 'three'
import {Joinery,motes} from '../cabin'
import type {Environment} from '../environment'

const {sin,cos,PI}=Math
const bark=0x654326,wood=0xbc7e42,cut=0xe9b774,cord=0xe1b574
const sides=[-1,1]
// The rack straddles the far lip of the fire. The low side faces away from
// the camper, leaving the near coals clear for the poker.
const slope=.201
const height=(z:number)=>.818-slope*(z-.37)

function rack(root:T.Group){
  const m=new Joinery()
  for(const s of sides){
    const x=.756*s
    m.beam([s*.886,-.24,.466],[x,.561,.411],.085,.088,bark,7,.19,cut,.18)
    m.beam([s*.85,.25,.44],[s*.924,.332,.389],.042,.039,bark,6,0,cut)
    for(const d of sides){
      const z=.41+d*.168,y=height(z)-.052
      m.beam([x,.537,.409],[x+s*.017,y+.104,z+d*.056],.059,.061,bark,7,.05,cut,.12)
      // A pair of tight rawhide turns over each fork and the bark-on rails.
      for(const u of [-.018,.018]){
        const a=x+.012*s+u
        m.beam([a-.009,y,z],[a+.009,y,z],.097,.097,cord,8)
      }
      m.beam([x,y-.074,z-.043*d],[x+s*.042,y+.042,z-.025*d],.017,.018,cord,5)
    }
    for(let i=0;i<3;i++){
      const y=.485+i*.022
      m.beam([x+s*.008,y,.419],[x+s*.008,y+.017,.419],.097,.1,i===1?wood:cord,7)
    }
    const z=.41+s*.168,y=height(z)-.052
    m.beam([-.92,y,z],[.881,y,z],.069,.072,bark,7,.07,cut,.18)
  }
  for(let i=-5;i<=5;i++){
    const x=i*.118,z=.645+m.r()*.056
    m.beam([x-.019,height(.127)-.008,.127],[x+.016*m.r(),height(z)-.008,z],
      .034,.031,i%3?wood:0x955d2c,6,.27,cut,.12)
  }
  return m.add(root,false,'warm').material as T.MeshLambertMaterial
}

// Work in the plane of the rack. Shrink the food towards its resting
// surface as it dries, keeping the slope and the contact points fixed.
function lay(root:T.Group,m:Joinery,lift=0){
  const mesh=m.add(root,false,'warm')
  mesh.position.set(0,height(.4)+.01+lift,.4)
  mesh.rotation.x=Math.atan(slope)
  return mesh
}

// Fine produce would fall through the fire rails. A shallow mat of split
// ash with a bound willow rim carries both the berries and chanterelles.
function mat(root:T.Group){
  const m=new Joinery()
  for(let i=-5;i<=5;i++){
    const z=i*.04
    m.beam([-.611,.005,z],[.611,.005,z],.038,.012,i%3?0x86542e:0x9c6939)
  }
  for(let i=-14;i<=14;i++){
    const x=i*.041+.003*m.r()
    const splint=new T.Color(i%3?0xad793d:0xb68855).multiplyScalar(.84+.19*m.r())
    for(let j=-5;j<=5;j++)if((i+j)%2){
      const z=j*.04
      const tick=(u:number,v:number)=>new T.Vector3(x+.019*u,.015,z+.021*v)
      m.face(tick(-1,-1),tick(-1,1),tick(1,1),tick(1,-1),splint)
    }
  }
  for(const s of sides){
    const x=.606*s,z=.222*s
    m.beam([x,.026,-.246],[x,.026,.241],.036,.051,wood,7)
    m.beam([-.632,.026,z],[.628,.026,z],.031,.053,bark,7)
    for(let i=-4;i<=4;i++){
      const u=i*.142
      m.beam([u-.005,.026,z],[u+.009,.026,z],.039,.06,cord,7)
    }
  }
  return lay(root,m)
}

// A shallow split fillet with a dark skin edge and pale chevrons following
// the flesh. Strips of meat are thinner, irregular and cut along the grain.
function fillet(m:Joinery,center:number,n:number,venison:boolean){
  for(let k=0;k<(venison?2:1);k++){
    const i=2*n+k,x=center+(venison?(k-.5)*.163:0)
    const length=.432+.044*sin(3*i+1.42),start=.032*cos(i*5)-length/2
    const point=(u:number,v:number,top=true)=>{
      const edge=Math.abs(u)
      const width=venison?.066+.012*sin(12*v+i):.14*(.73+.28*sin(PI*v)-.45*v*v)
      const z=start+length*v+(venison?.015*u:.038*edge*(1-v**5))
      const thick=venison?.048+.006*sin(6*v+i)-.017*edge:.073-.028*v-.036*edge**2
      return new T.Vector3(x+u*width+(venison?.009:.021)*sin(4*v+3*i),top?thick:0,z)
    }
    const edge=new T.Color(venison?0x9d7558:0x7b6254)
    const flesh=new T.Color(venison?0xdcbcb5:0xe3cabb).multiplyScalar(.85+m.r()*.28)
    const line=new T.Color(1.24,1.51,1.62)
    for(let j=0;j<10;j++){
      const v=j/10,w=(j+1)/10
      for(const side of sides){
        const u=Math.min(side,0),end=u+1
        const a=point(u,v),b=point(u,w),c=point(end,w),d=point(end,v)
        if(!venison&&j%2){
          const l=a.clone().lerp(b,.23),r=d.clone().lerp(c,.23)
          m.face(a,l,r,d,line)
          m.face(l,b,c,r,flesh)
        }else if(venison&&side<0){
          const l=a.clone().lerp(d,.19),r=b.clone().lerp(c,.19)
          m.face(a,b,r,l,line)
          m.face(l,r,c,d,flesh)
        }else m.face(a,b,c,d,flesh)
        const e=point(u,v,false),f=point(u,w,false),g=point(end,w,false),h=point(end,v,false)
        m.face(e,h,g,f,edge)
        if(side===-1)m.face(a,e,f,b,edge)
        else m.face(d,c,g,h,edge)
        if(!j)m.face(a,d,h,e,flesh)
        if(j===9)m.face(b,f,g,c,flesh)
      }
    }
  }
}

// Two tapered cuts laid head to tail. Leave a little pale bone visible at
// the narrow end and score the thickest part across the grain.
function hare(m:Joinery,x:number,i:number){
  for(const s of sides){
    const shift=.021*sin(i*5+s)
    const point=(u:number,t:number)=>{
      const w=.012+.06*sin(PI*t**.63)**.67
      const thickness=.034+.071*sin(PI*t**.66)
      return new T.Vector3(x+s*(.087+.02*cos(PI*t)+u*w),
        thickness*(1-.69*Math.abs(u)),s*(.349*t-.166+shift+.027*u))
    }
    const flesh=new T.Color(0xe5a781).multiplyScalar(.9+.24*m.r())
    const score=new T.Color(0x994937)
    for(let j=0;j<12;j++){
      for(const edge of sides){
        const u=Math.min(edge,0),t=j/12,v=(j+1)/12
        const a=point(u,t),b=point(u,v),c=point(u+1,v),d=point(u+1,t)
        const line=j===3||j===5||(i===1&&s>0&&j===7)
        if(line){
          const l=a.clone().lerp(b,.37),r=d.clone().lerp(c,.37)
          m.face(a,l,r,d,score)
          m.face(l,b,c,r,flesh)
        }else m.face(a,b,c,d,flesh)
        const e=edge<0?a:d,f=edge<0?b:c
        const g=e.clone().setY(0),h=f.clone().setY(0)
        if(edge<0)m.face(e,g,h,f,flesh)
        else m.face(e,f,h,g,flesh)
      }
    }
    const tip=point(0,1)
    m.beam([tip.x,.028,tip.z-.036*s],[tip.x+.036*s,.024,tip.z+.055*s],.038,.043,0xffead2,6)
  }
}

// Red berries match the fruit on the bushes. Faceted beads have a darker
// crown and a sunlit shoulder, broken up into loose handfuls.
function berries(m:Joinery,x:number){
  for(let i=0;i<13;i++){
    const row=Math.floor(i/3)
    const z=.081*(row-2)+.051*(m.r()-.5)
    const cx=x+.061*(i%3-1)+.031*(m.r()-.5),r=.021+.016*m.r()
    const fruit=new T.Color(m.r()<.72?0xee532c:0xab2548).multiplyScalar(.81+.47*m.r())
    const crown=new T.Color(0x6a1915)
    const ring=(j:number,y:number,w:number)=>{
      const a=i+PI*j/3
      return new T.Vector3(cx+w*r*sin(a),y*r,z+w*r*cos(a))
    }
    const top=ring(0,1.99,0)
    for(let j=0;j<6;j++){
      const a=ring(j,.91,1),b=ring(j+1,.91,1),c=ring(j+1,1.91,.31),d=ring(j,1.91,.31)
      m.face(ring(j,.03,.55),ring(j+1,.03,.55),b,a,fruit)
      m.face(a,b,c,d,fruit)
      m.face(d,c,top,top,crown)
    }
  }
}

// Golden chanterelles on their sides. The ochre rims flare unevenly
// above the paler folds running down each stem.
function mushrooms(m:Joinery,x:number,i:number){
  for(const s of sides){
    const cx=x+.019*sin(i+s),z=.101*s+.005*cos(i)
    const cap=new T.Color(m.r()<.6?0xff9e19:0xef7816),fold=new T.Color(0xffda8c)
    const angle=(m.r()-.5)*.9+(m.r()<.4?PI:0)
    const c=cos(angle),d=sin(angle)
    const point=(u:number,y:number,v:number)=>new T.Vector3(cx+c*u+d*v,y,z-d*u+c*v)
    const stem=point(.012*sin(i*s),.022,-.089)
    const neck=point(0,.026,-.006)
    m.beam(stem.toArray(),neck.toArray(),.046,.048,0xffdc86,7)
    const slice=(j:number)=>{
      const u=(j-5)/5
      const lip=.048+.008*sin(5*j+i+s)-.018*u*u
      const high=.052+.007*cos(9*j+i)
      const tip=lip+.027*(1-u*u)
      return {
        stem:point(.025*u,.044,-.025),
        rim:point(.081*u,high,lip),
        edge:point(.081*u,high*.74,tip),
        base:point(.081*u,0,tip)
      }
    }
    let a=slice(0)
    m.face(a.stem,neck,a.base,a.edge,fold)
    m.face(a.stem,a.edge,a.rim,a.rim,fold)
    for(let j=1;j<=10;j++){
      const b=slice(j)
      m.face(a.stem,a.rim,b.rim,b.stem,j%4?fold:cap)
      m.face(a.rim,a.edge,b.edge,b.rim,cap)
      m.face(a.base,b.base,b.edge,a.edge,cap)
      a=b
    }
    m.face(a.stem,a.edge,a.base,neck,fold)
    m.face(a.stem,a.rim,a.edge,a.edge,fold)
  }
}

interface Food {
  portion:(m:Joinery,x:number,i:number)=>void
  fresh:number
  cured:number
  tray?:boolean
}
const foods:Record<string,Food>={
  smoke:{portion:(m,x,i)=>fillet(m,x,i,false),fresh:0xff9f92,cured:0xe78c39},
  dry:{portion:(m,x,i)=>fillet(m,x,i,true),fresh:0xc86146,cured:0x914021},
  smokeHare:{portion:hare,fresh:0xffd3c1,cured:0xc27c49},
  dryBerries:{portion:berries,fresh:0xff9698,cured:0x904d87,tray:true},
  dryMushrooms:{portion:mushrooms,fresh:0xffffff,cured:0xba8e67,tray:true}
}
function batch(root:T.Group,food:Food){
  const {tray,portion}=food
  const m=new Joinery()
  const spacing=tray?.194:.354
  // Centre outwards. A single draw range shows the requested number of
  // portions. Even batches shift half a space to sit centrally too.
  const ends=[0]
  for(let i=0;i<(tray?6:3);i++){
    const x=spacing*Math.ceil(i/2)*(i%2?-1:1)
    portion(m,x,i)
    ends.push(m.p.length/3)
  }
  const mesh=lay(root,m,tray?.016:0)
  const material=mesh.material as T.MeshLambertMaterial
  const fresh=new T.Color(food.fresh),cured=new T.Color(food.cured)
  function update(progress:number,warmth:number,count:number){
    const n=T.MathUtils.clamp(count,0,ends.length-1)
    mesh.geometry.setDrawRange(0,ends[n])
    mesh.position.x=n%2?0:spacing*.5
    mesh.scale.y=1-(tray?.48:.29)*progress
    material.color.lerpColors(fresh,cured,progress)
    material.emissive.copy(material.color).multiplyScalar(.115*warmth)
    material.color.multiplyScalar(1+2.34*warmth)
  }
  return {food,mesh,update}
}

// The fire itself supplies the light. A small, slow plume of wood smoke
// supplements its sparks, following the same world wind at any approach yaw.
export function smoker(){
  const root=new T.Group()
  const frame=rack(root)
  const batches=new Map<string,ReturnType<typeof batch>>()
  let active:ReturnType<typeof batch>|undefined,liner:ReturnType<typeof mat>|undefined
  const smoke=motes(new T.Scene(),8,false)
  smoke.mesh.geometry.boundingSphere=new T.Sphere(new T.Vector3(0,1.5,0),5)
  root.add(smoke.mesh)
  function update(time:number,env:Environment,progress:number,id:string,count:number){
    const done=T.MathUtils.smoothstep(progress,.04,.94)
    // The upward-facing cut catches warm bounced light from below the rails.
    const warmth=env.dusk*(1+.06*sin(time*6.1))
    frame.emissive.setHex(0x361809).multiplyScalar(warmth)
    const food=foods[id],tray=food.tray===true
    if(active?.food!==food){
      if(tray)liner??=mat(root)
      if(liner)liner.visible=tray
      if(active)active.mesh.visible=false
      active=batches.get(id)
      if(!active){
        active=batch(root,food)
        batches.set(id,active)
      }
      active.mesh.visible=true
    }
    active.update(done,warmth,count)
    const a=root.rotation.y
    const x=cos(a)*env.windX-sin(a)*env.windZ,z=sin(a)*env.windX+cos(a)*env.windZ
    for(let i=0;i<8;i++){
      const p=(time*.303+i/8)%1,d=p*(.65+1.92*p)
      const glow=env.dusk*(1-p)**2,grey=.68-.41*env.dusk
      smoke.centers.setXYZW(i,.24*sin(4*i+time)+x*d,.49+p*(2.51-env.wind),
        .237+.119*cos(7*p+time)+z*d,.49+1.39*p)
      smoke.tints.setXYZW(i,grey+.78*glow,grey+.21*glow,grey,(tray?.12:.24)*sin(PI*p)*(1-.54*p))
    }
    smoke.finish()
  }
  return {root,update}
}
