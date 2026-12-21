import * as T from 'three'
import {Joinery,motes} from '../cabin'
import type {Environment} from '../environment'

const {sin,cos,PI}=Math
const bark=0x654326,wood=0xbc7e42,cut=0xe9b774,cord=0xe1b574
const sides=[-1,1]
// The rack straddles the far lip of the fire. The low side faces away from
// the camper, leaving the near coals clear for the poker.
const height=(z:number)=>.818-.201*(z-.37)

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

// A shallow split fillet with a dark skin edge and pale chevrons following
// the flesh. Strips of meat are thinner, irregular and cut along the grain.
function food(root:T.Group,venison:boolean){
  const m=new Joinery()
  for(let i=0;i<(venison?5:3);i++){
    const x=venison?(i-2)*.218:(i-1)*.364
    const length=.427+.052*sin(3*i+1.42),start=.409+.046*cos(i*5)-length/2
    const point=(u:number,v:number,top=true)=>{
      const edge=Math.abs(u)
      const width=venison?.071+.014*sin(12*v+i):.14*(.73+.28*sin(PI*v)-.45*v*v)
      const z=start+length*v+(venison?.015*u:.038*edge*(1-v**5))
      const thick=venison?.048+.006*sin(6*v+i)-.017*edge:.073-.028*v-.036*edge**2
      return new T.Vector3(x+u*width+.021*sin(4*v+3*i),height(z)+.011+(top?thick:0),z)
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
  const mesh=m.add(root,false,'warm')
  const material=mesh.material as T.MeshLambertMaterial
  const fresh=new T.Color(venison?0xc86146:0xff9f92)
  const cured=new T.Color(venison?0x914021:0xe78c39)
  return (visible:boolean,progress:number,warmth:number)=>{
    mesh.visible=visible
    if(visible){
      material.color.lerpColors(fresh,cured,progress)
      material.emissive.copy(material.color).multiplyScalar(.115*warmth)
      material.color.multiplyScalar(1+2.34*warmth)
    }
  }
}

// The fire itself supplies the light. A small, slow plume of wood smoke
// supplements its sparks, following the same world wind at any approach yaw.
export function smoker(){
  const root=new T.Group()
  const frame=rack(root)
  const trout=food(root,false),strips=food(root,true)
  const smoke=motes(new T.Scene(),8,false)
  smoke.mesh.geometry.boundingSphere=new T.Sphere(new T.Vector3(0,1.5,0),5)
  root.add(smoke.mesh)
  function update(time:number,env:Environment,progress:number,venison:boolean){
    const done=T.MathUtils.smoothstep(progress,.04,.94)
    // The upward-facing cut catches warm bounced light from below the rails.
    const warmth=env.dusk*(1+.06*sin(time*6.1))
    frame.emissive.setHex(0x361809).multiplyScalar(warmth)
    trout(!venison,done,warmth)
    strips(venison,done,warmth)
    const a=root.rotation.y
    const x=cos(a)*env.windX-sin(a)*env.windZ,z=sin(a)*env.windX+cos(a)*env.windZ
    for(let i=0;i<8;i++){
      const p=(time*.303+i/8)%1,d=p*(.65+1.92*p)
      const glow=env.dusk*(1-p)**2,grey=.68-.41*env.dusk
      smoke.centers.setXYZW(i,.24*sin(4*i+time)+x*d,.49+p*(2.51-env.wind),
        .237+.119*cos(7*p+time)+z*d,.49+1.39*p)
      smoke.tints.setXYZW(i,grey+.78*glow,grey+.21*glow,grey,.24*sin(PI*p)*(1-.54*p))
    }
    smoke.finish()
  }
  return {root,update}
}
