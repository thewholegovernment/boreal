import * as T from 'three'
import type {Environment} from '../environment'
import {groundY,type Porch} from '../high/villageLot'
import {villageSound} from '../sound'
import {figure,workTime} from './figure'
import type {Speaker} from './talk'
import {angle,routine} from './routine'
import {smithy} from './worksites'
import {places} from './lanes'
import type {Action,Trade} from './types'

const occupations:Record<Trade,string>={
  keeper:'Innkeeper',factor:'Storekeeper',farmer:'Farmer',cook:'Cook',tailor:'Tailor',smith:'Blacksmith',
  sawyer:'Sawyer',porter:'Porter',fisher:'Fisher',woodcutter:'Woodcutter',carpenter:'Carpenter',potter:'Potter'
}
function room(x:number,z:number){
  return abs(x-354)<5.18&&abs(z-970)<4?1:abs(x-368.5)<4.88&&abs(z-977)<3.6?2:0
}
const {min,max,abs,sin,atan2,floor}=Math
const step=T.MathUtils.smoothstep
type Model=ReturnType<typeof figure>
function neighbour(){
  return {model:undefined as Model|undefined,look:0,near:false,wave:-Infinity,reply:-Infinity,
    action:'idle' as Action,stroke:0}
}
function crossed(a:number,b:number,cycle:number,phase:number){
  return floor(a/cycle-phase)<floor(b/cycle-phase)
}
function cue(action:Action,carpenter:boolean,x:number,z:number,then:number,now:number){
  if(action==='hammer'&&crossed(then,now,1.42,.57))villageSound(carpenter?'carpentry':'hammer',x,z)
  if(action==='chop'&&crossed(then,now,2.18,.60))villageSound('chop',x,z)
  if(action==='crate'&&crossed(then,now,1.35,0))villageSound('crate',x,z)
  if(action==='saw'){
    if(crossed(then,now,1.24,.065))villageSound('saw',x,z)
    if(crossed(then,now,1.24,.565))villageSound('saw',x,z,.72)
  }
}

export function residents(scene:T.Scene,porches:Porch[],open:(x:number,z:number)=>boolean){
  const {actors,run}=routine(open)
  const views:ReturnType<typeof neighbour>[]=[]
  const group=new T.Group(),frustum=new T.Frustum(),matrix=new T.Matrix4()
  const sphere=new T.Sphere(new T.Vector3(),1.7)
  scene.add(group)
  let greeting=-Infinity,now=0
  const entries=new Float32Array(porches.length)
  const forge=smithy(scene)
  function render(t:number,p:T.Vector3,e:Environment,camera:T.Camera,revealed:number){
    group.visible=abs(p.x-349)<105&&abs(p.z-972)<115
    if(!group.visible){forge();return}
    const dt=run(t,e,p)
    now=t
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    entries.fill(0)
    forge()
    const cold=e.temperature<5||e.snow>.18
    for(let i=0;i<actors.length;i++){
      const a=actors[i],{person,x,z,yaw,action,stride}=a
      const v=views[i]??(views[i]=neighbour())
      const seen=v.model?.root.visible
      if(v.model)v.model.root.visible=false
      if(a.hidden){v.near=false;continue}
      let threshold=0
      const h=places[person.home]
      if(a.from===person.home||a.to===person.home){
        const dist=Math.hypot(x-h.x,z-h.z),k=porches.findIndex(door=>door.x===h.x&&door.z===h.z)
        entries[k]=max(entries[k],1-step(dist,.62,1.67))
        threshold=1-step(dist,0,1.32)
      }
      const dx=p.x-x,dz=p.z-z,d2=dx*dx+dz*dz
      const seconds=workTime(action,t+7.24*i)
      const stroke=action==='crate'?stride:seconds
      if(dt>0&&dt<.36&&d2<33*33&&action===v.action)
        cue(action,person.trade==='carpenter',x,z,v.stroke,stroke)
      v.stroke=stroke;v.action=action
      sphere.center.set(x,groundY+.94,z)
      sphere.radius=action==='fish'?3:1.73
      const hall=room(x,z)
      // A roof hides everyone beyond its entry. Keep walkers in the
      // doorway visible until they are actually behind the lintel.
      const covered=hall&&hall!==revealed&&z<(hall===1?973.05:979.65)
      if(covered||!frustum.intersectsSphere(sphere)){v.near=false;continue}
      if(!v.model){
        v.model=figure(i,person.woman,person.trade)
        v.model.root.name=person.name
        group.add(v.model.root)
      }
      const {root,pose}=v.model
      root.visible=true
      if(person.trade==='smith'&&action==='hammer')forge(seconds)
      const inside=!!hall
      root.position.set(T.MathUtils.lerp(x,h.x,threshold),groundY+(inside?.038:0),z-.97*threshold)
      root.rotation.y=yaw+angle((a.to===person.home?Math.PI:0)-yaw)*threshold
      const face=angle(atan2(dx,dz)-yaw)
      const attention=action==='walk'||action==='idle'||action==='read'||action==='chat'||action==='cup'
      const notice=d2<11&&abs(face)<1.36&&attention&&hall===room(p.x,p.z)
      if(dt<0){v.wave=v.reply=-Infinity;v.near=notice}
      if(notice&&!v.near&&(action==='idle'||action==='chat')&&abs(face)<.96&&t-greeting>12&&t-v.wave>90){
        greeting=v.wave=t
      }
      v.near=notice||v.near&&d2<18
      const reply=t-v.reply
      const look=notice||reply<1.9?max(-.68,min(.68,face)):.087*sin(seconds*1.33)
      v.look+=(look-v.look)*(dt<0?1:min(1,dt*6))
      const wave=(action==='idle'||action==='chat')&&t-v.wave<1.35
      const nod=reply<.86?sin(Math.PI*reply/.86)**2:0
      pose(wave?'wave':action,seconds,stride,v.look,cold&&!inside,seen?dt:-1,inside,nod)
    }
    // The last household turns in almost two hours after the first.
    for(let i=0;i<porches.length;i++){
      const home=porches[i]
      const hinge=home.door.rotation,arc=entries[i]*1.42
      hinge.y=dt<0?arc:hinge.y+max(-dt*3.8,min(dt*6.7,arc-hinge.y))
      const offset=(i*7%9)*.18
      const awake=step(e.hour,4.82+offset,5.19+offset)*(1-step(e.hour,21.1+offset,21.44+offset))
      home.active.value=awake>.45
      home.glass.color.multiplyScalar(1-(1-awake)*.91*e.dusk)
    }
  }
  // Existing bed, bench and water interactions always take precedence.
  // Approach from the same room. A closing door is never a greeting target.
  function greet(p:T.Vector3,answer=false):Speaker|undefined{
    if(!group.visible)return
    let best=2.55**2,who=-1
    for(let i=0;i<actors.length;i++){
      const {x,z,hidden,from,to}=actors[i]
      const d=(p.x-x)**2+(p.z-z)**2
      if(hidden||from!==to||d>=best||room(x,z)!==room(p.x,p.z)||!views[i].model?.root.visible)continue
      who=i;best=d
    }
    if(who<0)return
    const v=views[who],{person,x,z}=actors[who]
    if(answer&&now-v.reply>2.3)greeting=v.wave=v.reply=now
    // Use the actual view matrix, including zoom and camera lag. Keep the
    // reading panel on the emptier side without moving the camera.
    const q=sphere.center
    if(answer)q.set(x,groundY+1,z).applyMatrix4(matrix)
    return {index:who,person,occupation:actors[who].goal==='pelts'?'Fur trader':occupations[person.trade],action:actors[who].action,
      right:answer&&q.x>0,below:answer&&q.y<0,bearing:answer?atan2(x-p.x,z-p.z):0}
  }
  function roll(){
    if(!group.visible)return []
    return actors.map((a,i)=>({name:a.person.name,trade:a.person.trade,home:a.person.home,goal:a.goal,
      x:a.x,z:a.z,action:a.action,hidden:a.hidden,visible:!!views[i].model?.root.visible}))
  }
  return {render,roll,greet}
}
