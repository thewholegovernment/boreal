import * as T from 'three'
import {riverX,smooth,waterLevel} from '../land'
import {waterY} from '../crossing/land'
import {offset} from '../survival/camp'
import {fishingSites,pool} from '../survival/fishing'
import type {Frame,Habitat} from './frame'
import {home,river,type Course} from './waterCourses'
import {swimmer} from './waterModels'

const {min,max,abs,atan2,cos,sin,hypot,exp}=Math
const starts=(f:Frame,t:number)=>!f.reset&&t>=-1e-7&&t+1e-7<f.dt

function surface({day}:Frame,x:number,z:number){
  const freshet=min(1,day.air.spring+.13*day.air.wetness)*.072
  if(!day.away)return waterLevel(x,z)+freshet
  return max(abs(x),abs(z))>120?day.reach.level*.48+freshet:waterY(day.reach.level)
}

// One transparent draw for all surface movement. Wake strength fades at
// the bill and breaks up downstream. A dive leaves expanding rings behind.
function waterMarks(parent:T.Group){
  const geom=new T.PlaneGeometry(3,3).rotateX(-Math.PI/2)
  const data=new T.InstancedBufferAttribute(new Float32Array(2*16),2)
  geom.setAttribute('waterMark',data)
  const uniforms={light:{value:0},time:{value:0}}
  const mesh=new T.InstancedMesh(geom,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec2 waterMark;
      varying vec2 p;
      varying vec2 mark;
      void main(){
        p=position.xz;
        mark=waterMark;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      varying vec2 mark;
      uniform float time,light;
      float line(float d){return 1.-smoothstep(.002,.05,abs(d));}
      void main(){
        float noise=sin(15.*p.x+9.*p.y-time*3.)*cos(13.*p.y+time*2.);
        float broken=.53+.47*noise;
        float ink=0.,foam=0.;
        if(mark.y<0.){
          float shaft=abs(p.x)+.014*noise;
          float d=length(p*vec2(1.87,1.));
          ink=.64*(1.-smoothstep(.12,.51,d));
          float edge=shaft-.22+.35*p.y+.76*max(p.y-.15,0.);
          foam=broken*(line(edge)+.53*line(edge-.12+.03*sin(17.*p.y+time*5.)))
            *smoothstep(-1.45,-.17,p.y)*(1.-smoothstep(.23,.4,p.y));
        }else{
          float d=length(p)+.017*noise-.095-.66*mark.y;
          foam=(.34+.66*broken)*(line(d)+.55*line(d+.18))*(1.-smoothstep(.25,1.74,mark.y));
        }
        vec3 col=mix(vec3(.018,.05,.054),vec3(.75,.95,.87),clamp(foam*2.7,0.,1.));
        gl_FragColor=vec4(col*light,mark.x*max(ink,foam));
        #include <colorspace_fragment>
      }`
  }),16)
  mesh.name='Wakes and rings'
  mesh.renderOrder=4
  mesh.frustumCulled=false
  parent.add(mesh)
  const transform=new T.Object3D()
  return {
    begin(f:Frame){
      mesh.count=0
      uniforms.time.value=f.t
      uniforms.light.value=.08+.84*f.day.air.daylight+.09*f.day.air.moon
    },
    add(x:number,y:number,z:number,yaw:number,size:number,alpha:number,age=-1){
      if(alpha<=0||age>1.74)return
      transform.position.set(x,y+.046,z)
      transform.rotation.y=yaw
      transform.scale.setScalar(size)
      transform.updateMatrix()
      mesh.setMatrixAt(mesh.count,transform.matrix)
      data.setXY(mesh.count++,alpha,age)
    },
    finish(){
      mesh.visible=mesh.count>0
      if(mesh.visible)data.needsUpdate=mesh.instanceMatrix.needsUpdate=true
    }
  }
}
type Marks=ReturnType<typeof waterMarks>

// Pick a line of open water at the instant of the flush. Allow a wider
// corridor as the birds fan out. Prefer to pass across the camera's sight
// line, especially when escaping through the cut below the falls.
function departure(f:Frame,x:number,z:number,heading:number){
  const y=surface(f,x,z)
  let best=heading,score=-Infinity
  for(const offset of [0,.4,-.4,.81,-.81,1.2,-1.2]){
    const dir=heading+offset,u=sin(dir),v=cos(dir)
    let distance=22
    for(const tree of f.trees){
      const dx=tree.x-x,dz=tree.z-z
      const d=dx*u+dz*v
      if(d<0||d>=distance||tree.y+tree.height<y+.61*d)continue
      if(abs(dx*v-dz*u)<.184*tree.height+.12*d)distance=d
    }
    for(let d=2;d<distance;d+=2){
      if(f.height(x+u*d,z+v*d)>y+.54*d){distance=d;break}
    }
    const value=distance-abs(offset)*3-4*max(0,cos(dir-.42))
    if(value>score){score=value;best=dir}
  }
  return best
}

function nursery(parent:T.Group,species:Course[0],marks:Marks){
  const loons=species==='loons',ducks=species==='ducks'
  const animals=loons?[swimmer('loon'),swimmer('loon')]:ducks?[swimmer('drake'),swimmer('hen')]:[swimmer('beaver')]
  for(const animal of animals)parent.add(animal.mesh)
  const dives=[0,0]
  const period=loons?32:27
  let site:Course|undefined,arrival=0,alarm=Infinity,away=0
  return (f:Frame,course?:Course)=>{
    for(const a of animals)a.mesh.visible=false
    const {t,day:{air:e},player}=f
    if(!course){site=undefined;return}
    const [,x,z,w,d]=course
    const seed=x*.51-z*.28
    const cycle=(length:number,shift=0)=>((t+seed+shift)%length+length)%length
    if(f.reset||site!==course){
      site=course
      alarm=Infinity
      arrival=t
      for(let i=0;i<animals.length;i++)dives[i]=t-cycle(period,i*13)
    }
    const angle=(time:number,i:number)=>seed+time*.56/d-i*(max(.88,1.29/w)+.12*sin(time*.37))
    // Flush as a pair. Avoid reappearing under a player waiting on shore.
    if(ducks&&t-alarm>7)return
    if(!ducks&&t-alarm>18)alarm=Infinity
    if(alarm===Infinity&&(f.shot||f.chop||t-arrival>.4)){
      const a=angle(t,0)
      const dx=x+w*sin(a)-player.x,dz=z+d*cos(a)-player.z
      if(f.shot||hypot(dx,dz)<(ducks?2.72:2.01)+(f.chop?5:1.25*min(4,f.speed))){
        alarm=t
        if(ducks)away=departure(f,player.x+dx,player.z+dz,atan2(dx,dz))
        else for(let i=0;i<animals.length;i++){
          if((t-dives[i])%period>5.4)dives[i]=t+i*.19
        }
      }
    }
    for(let i=0;i<animals.length;i++){
      const {mesh,neck,head,left,right}=animals[i]
      const event=t-alarm-i*.19
      const flight=ducks?max(0,event):0
      const a=angle(t-flight,i),size=mesh.scale.x
      let px=x+w*sin(a)*(1+i*.11),pz=z+d*cos(a)*(1+i*.11)
      let yaw=atan2(w*cos(a),-d*sin(a))
      let y=surface(f,px,pz),pitch=.027*sin(4*t+i),roll=.03*sin(2*t+i)
      let alpha=1
      const scan=.32*sin(t*1.4+seed+i)*sin(.73*t+i)
      if(ducks){
        if(starts(f,event))f.call(i?'wings':'duck',px,pz)
        if(event>=0){
          marks.add(px,y,pz,0,1,.8,event)
          const dir=away+(i-.5)*.39,turn=atan2(sin(dir-yaw),cos(dir-yaw))
          const dist=7.6*(flight-.32*(1-exp(-flight/.32)))
          yaw+=turn*smooth(0,.32,flight)
          px+=dist*sin(dir)
          pz+=dist*cos(dir)
          y+=5.3*(flight-.39*(1-exp(-flight/.39)))
          pitch-=.42*smooth(0,.48,flight)
          roll+=.19*sin(11*flight)
          alpha=1-smooth(.03,.23,flight)
        }
        const extend=smooth(0,.23,flight)
        left.scale.setScalar(.001+extend)
        right.scale.copy(left.scale)
        const flap=sin(32*flight-.8)
        left.rotation.set(-flap*1.08,-1.79,0,'YXZ')
        right.rotation.set(-flap*1.08,1.79,0,'YXZ')
        const feed=cycle(14+i*3,5*i)
        const dip=smooth(0,.54,feed)*(1-smooth(1,1.55,feed))*(1-extend)
        neck.rotation.set(.22+extend*1.17+1.18*dip,scan*(1-extend),0,'YXZ')
        head.rotation.x=-neck.rotation.x-.15*extend+.1*sin(t*3+i)+.94*dip
      }else{
        // Move beneath the surface along the same course, returning
        // farther on. Rings stay at the actual dive location.
        const age=max(0,t-dives[i])%period
        const depth=smooth(.24,1.07,age)*(1-smooth(4.3,5.4,age))
        const leave=age-.46
        if(starts(f,leave))f.call(loons?'splash':'beaver',px,pz,event>=0?1:.64)
        if(leave>=0&&leave<1.75){
          const a0=angle(t-leave,i),sx=x+w*sin(a0)*(1+i*.11),sz=z+d*cos(a0)*(1+i*.11)
          marks.add(sx,surface(f,sx,sz),sz,0,1,.94,leave)
        }
        if(depth===1)continue
        y-=.91*depth
        alpha=1-smooth(.11,.62,depth)
        pitch+=.7*smooth(.1,.69,age)*(1-smooth(.71,1.1,age))-.31*smooth(4.26,4.76,age)*(1-smooth(4.76,5.54,age))
        if(loons){
          // A long low wail carried across the water. Raise the bill in
          // time with its attack, then listen with the head turned.
          const voice=cycle(e.daylight<.72?43:64,10-i*3.2)
          const sing=(event<0||event>7)&&age>6&&age<29?smooth(0,.29,voice)*(1-smooth(1.48,2.03,voice)):0
          if(starts(f,voice-.22)&&sing>0)f.call('loon',px,pz,i?.69:1)
          neck.rotation.set(.21+.13*sin(t+i)-.19*sing+.93*smooth(0,.58,age)*(1-smooth(.61,1.1,age)),scan,0,'YXZ')
          head.rotation.x=-neck.rotation.x-.56*sing+.19*sin(t*1.5+i)
        }else{
          neck.rotation.y=scan
          head.rotation.y=.15*sin(t*3.7)
          // The tail must drop against the rising rump to meet the water
          // on the slap, then trail out behind the diving animal.
          const slap=smooth(.32,.46,age)*(1-smooth(.46,.73,age))
          head.rotation.x=.16+.73*smooth(0,.33,age)*(1-smooth(.33,.47,age))-.92*slap
        }
      }
      marks.add(px,y,pz,yaw,size,.86*alpha)
      mesh.visible=true
      mesh.position.set(px,y+.015+.011*sin(t*3+i),pz)
      mesh.rotation.set(pitch,yaw,roll,'YXZ')
    }
  }
}

// Share the angling pools, depletion and rise timing from survival. Only
// occasional rises actually break the surface, never the player's cast.
function shoals(parent:T.Group,marks:Marks){
  const views=[...fishingSites('home'),...fishingSites('crossing')].map((site,i)=>({
    site,seed:i*3.81,point:offset(site.bank!,-.21,2.1)
  }))
  const {mesh,neck}=swimmer('trout')
  parent.add(mesh)
  return (f:Frame,active:boolean)=>{
    mesh.visible=false
    if(!active||f.casting)return
    for(const {site,point,seed} of views){
      if(site.bank!.region!==f.day.region||abs(f.player.x-point.x)>20||abs(f.player.z-point.z)>15)continue
      const {closed,rising,difficult}=pool(f.day,site)
      if(closed||difficult)continue
      const cycle=rising?2.6:3.7
      const count=Math.floor((f.t+seed)/cycle)
      if(count%(rising?4:7)!==0)continue
      const age=(f.t+seed)%cycle
      if(age>2.22)continue
      const x=point.x,z=point.z+sin(count*4+seed)*.36
      if(age>=.52){
        if(starts(f,age-.52))f.call('splash',x,z,.52)
        marks.add(x,surface(f,x,z+.55),z+.55,0,.68,.75,age-.52)
      }else{
        const u=age/.52
        mesh.visible=true
        mesh.position.set(x,surface(f,x,z)-.21+2.6*u*(1-u),z+1.2*u-.65)
        mesh.rotation.set(atan2(2.6*(2*u-1),1.2),.08*sin(8*u),sin(9*u)*.64)
        neck.rotation.y=.55*sin(28*u)
        return
      }
    }
  }
}

function drift(parent:T.Group,marks:Marks){
  const {mesh}=swimmer('branch')
  parent.add(mesh)
  return (f:Frame,active:boolean)=>{
    const {t,day,player}=f
    mesh.visible=false
    if(!active||day.away||abs(player.x-9)>27||abs(player.z)>42)return
    const z=(t+19)%83-23
    if(z>32||abs(z-player.z)>18)return
    const x=riverX(z)+.52*sin(.79*z)
    if(abs(x-player.x)>23)return
    const y=surface(f,x,z),wet=smooth(-23,-21,z)*(1-smooth(29,32,z))
    mesh.visible=true
    mesh.position.set(x,y+.023-.27*(1-wet),z)
    mesh.rotation.set(.023*sin(1.6*t),.32*t,.12*sin(2.71*t))
    marks.add(x,y,z,0,.6,.26*wet)
  }
}

export const waterLife:Habitat=parent=>{
  const marks=waterMarks(parent)
  const loons=nursery(parent,'loons',marks)
  const ducks=nursery(parent,'ducks',marks)
  const beaver=nursery(parent,'beaver',marks)
  const rise=shoals(parent,marks)
  const branch=drift(parent,marks)
  return f=>{
    const {day:{air:e,away},player:p}=f
    const active=e.ice<.27&&e.snowfall<.48&&e.rain<.77&&e.wind<.8
    let loon,duck,lodge
    if(active)for(const c of away?river:home){
      if(abs(p.x-c[1])>26||abs(p.z-c[2])>22)continue
      if(c[0]==='loons')loon=c
      if(c[0]==='ducks')duck=c
      if(c[0]==='beaver')lodge=c
    }
    const dusk=min(abs(e.hour-e.sunrise),abs(e.hour-e.sunset))<3.5
    marks.begin(f)
    loons(f,e.daylight>.04?loon:undefined)
    ducks(f,e.daylight>.19?duck:undefined)
    beaver(f,dusk||e.daylight<.5||e.cloud>.56?lodge:undefined)
    rise(f,active)
    branch(f,active)
    marks.finish()
  }
}
