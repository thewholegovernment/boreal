import * as T from 'three'
import {props} from '../animation/animals'
import {fixed,rod} from '../animation/models'
import {beast} from './beasts'
import {fallYaw,recoverable,routes} from './hunt'
import type {Day} from './day'
import type {Route,Track} from './wildlife'
import type {Position,Site} from './sites'

const {cos,sin,atan2,abs,PI}=Math
const ease=T.MathUtils.smoothstep

// Tapered cleaves in alternating pairs, or the two big hind feet of a
// bounding hare ahead of two smaller impressions. A fleck of raised earth
// on the trailing lip catches the light even in snow.
function impressions(deer:boolean){
  const xyz:number[]=[],rgb:number[]=[],indices:number[]=[]
  function pad(x:number,z:number,w:number,d:number,lean:number){
    const k=xyz.length/3
    xyz.push(x,0,z);rgb.push(.15,.12,.1)
    const edge:number[]=[]
    for(let i=0;i<10;i++){
      const t=i*PI/5,side=w*sin(t)*(1-.34*cos(t)),front=d*cos(t)
      xyz.push(x+side+front*lean,0,z+front)
      rgb.push(.39,.33,.29)
      edge.push(xyz.length/3-1)
      if(i===3||i===6){
        xyz.push(x+side*1.1,.002,z+front-.025)
        rgb.push(.93,.85,.71)
        indices.push(edge[i],xyz.length/3-1,xyz.length/3)
      }
    }
    for(let i=0;i<10;i++)indices.push(k,edge[i],edge[(i+1)%10])
  }
  if(deer){
    for(const leg of [-1,1])for(const side of [-1,1])pad(leg*.088+.045*side,leg*.187,.035,.113,-side*.17)
  }else{
    for(const side of [-1,1]){
      pad(.091*side,.092,.046,.115,.07*side)
      pad(.043*side,-.106+side*.047,.041,.061,-.08*side)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(indices)
  const mesh=new T.InstancedMesh(g,new T.MeshBasicMaterial({
    side:T.DoubleSide,vertexColors:true,transparent:true,opacity:.82,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2
  }),routes.length*14)
  mesh.frustumCulled=false;mesh.count=0
  return mesh
}

type Height=(x:number,z:number)=>number
const matrix=new T.Matrix4(),color=new T.Color()
function setPrint(mesh:T.InstancedMesh,t:Track,height:Height,study:boolean,snow:number,daylight:number){
  const {x,z,yaw}=t,si=sin(yaw),co=cos(yaw)
  const size=(study?1.31:1)*(1-.38*ease(t.age,42,145))
  const dx=(height(x+.15,z)-height(x-.15,z))/.3
  const dz=(height(x,z+.15)-height(x,z-.15))/.3
  const a=size*co,b=size*si
  matrix.set(a,0,b,x,dx*a-dz*b,1,dx*b+dz*a,height(x,z)+.039,-b,0,a,z,0,0,0,1)
  mesh.setMatrixAt(mesh.count,matrix)
  color.setRGB(1-.56*snow,.78+.08*snow,.52+1.16*snow)
    .multiplyScalar((.14+daylight*.77)*(1+.87*ease(t.age,40,144)))
  mesh.setColorAt(mesh.count++,color)
}

function shadow(){
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;void main(){gl_FragColor=vec4(.035,.022,.013,.52*(1.-smoothstep(.04,.49,length(v))));}`
  })
  return new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),mat)
}

// Keep one field model from the fall through the final knife stroke.
// The lower beam rests against the ground. The upper tines remain visible.
const rack=fixed(g=>{
  for(const high of [false,true]){
    const h=high?.308:.024
    rod(g,0x846342,[.712,high?.151:.072,-.189],[.704,h,-.339],.024,.017)
    rod(g,0xceab79,[.704,h,-.339],[.841,h,-.438],.018,.013)
    rod(g,0xe3c698,[.841,h,-.438],[.997,h,-.45],.013,.005)
    for(let i=0;i<3;i++){
      const x=.716+i*.106,y=h+(high?.042:0),z=-.35-Math.min(.09,i*.067)
      rod(g,0xf0d6ac,[x,h,z],[x+.043,y,z+.046*i-.144],.014,.002)
    }
  }
})
function onGround(g:T.Group,r:Route,winter:number){
  props[r.range.species](g)
  if(r.range.buck)rack(g)
  if(!r.deer&&winter){
    const coat=(g.children[0] as T.Mesh).geometry.attributes.color
    const pale=new T.Color(0xf4efe6)
    for(let i=0;i<coat.count;i++){
      color.fromBufferAttribute(coat,i)
      color.lerp(pale,winter*.87*ease(color.r,.09,.36))
      coat.setXYZ(i,color.r,color.g,color.b)
    }
  }
}

function figure(r:Route){
  const live=beast(r.range.species,r.range.buck),shade=shadow()
  const root=new T.Group(),fallen=new T.Group()
  fallen.name='fallen-'+r.range.id
  root.add(live.root,shade,fallen)
  return {root,live,fallen,shade,yaw:0,time:-1}
}

export function signs(){
  const views=new Map<Route,ReturnType<typeof figure>>()
  const foot=[impressions(false),impressions(true)]
  const group=new T.Group()
  group.add(...foot)
  let fell='',age=0
  function draw(day:Day,scene:T.Scene,p:Position,time:number,height:Height,study:boolean,dressing?:Site){
    if(group.parent!==scene)scene.add(group)
    for(const m of foot)m.count=0
    for(const v of views.values())v.root.visible=false
    for(const r of routes){
      if(r.range.region!==day.region)continue
      const a=day.wildlife[r.range.id]
      if(!a)continue
      const small=!r.deer
      for(const t of a.tracks){
        if(abs(t.x-p.x)>15||abs(t.z-p.z)>15)continue
        setPrint(foot[small?0:1],t,height,study,day.air.snow,day.air.daylight)
      }
      if(abs(a.x-p.x)>26||abs(a.z-p.z)>26||a.cleared||
        (a.down>=0&&!recoverable(a,day.body.minutes)))continue
      if(!views.has(r)){
        const v=figure(r)
        group.add(v.root);views.set(r,v)
      }
      const v=views.get(r)!
      const {root,live,fallen,shade}=v
      // A sharp change in escape course starts with a short pivot.
      const dt=time-v.time
      const angle=a.yaw-v.yaw
      v.yaw=dt<0||dt>.25||v.time<0||a.down>=0?a.yaw:
        v.yaw+T.MathUtils.clamp(atan2(sin(angle),cos(angle)),-dt*13,dt*13)
      v.time=time
      const drop=a.down>=0?(fell===r.range.id?ease(age,0,.68):1):0
      const y=height(a.x,a.z)
      root.position.set(a.x,y,a.z);root.visible=true
      fallen.visible=drop===1
      live.root.visible=!fallen.visible
      shade.position.y=.035;shade.rotation.y=v.yaw
      shade.scale.set(small?.52:.98,1,small?.7:1.63)
      if(fallen.visible){
        if(!fallen.children.length)onGround(fallen,r,day.air.winter)
        fallen.rotation.y=dressing?.quarry===r?dressing.stand!.yaw:fallYaw(a)
      }else{
        const drinking=r.range.drink&&day.air.ice<.23&&r.length-a.s<.08&&!a.flight.length
        live.update(time+r.index*1.91,a.distance,a.speed,a.alert,day.air.winter,drinking,a.bed)
        const z=cos(v.yaw)*.31,x=sin(v.yaw)*.31
        const slope=atan2(height(a.x-x,a.z-z)-height(a.x+x,a.z+z),.62)
        live.root.rotation.set(slope*(1-drop),v.yaw,-drop*PI/2,'YXZ')
        const lean=-(small?.135:.74)*sin(drop*PI/2)
        live.root.position.set(lean*cos(a.yaw),drop*(small?.07:.165),-lean*sin(a.yaw))
      }
    }
    for(const mesh of foot){
      mesh.visible=mesh.count>0
      mesh.material.opacity=study?.99:.71
      mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    }
  }
  return {draw,fall(id:string){fell=id;age=0},step(dt:number){age+=dt},reset(){fell='';for(const v of views.values())v.time=-1}}
}
