import * as T from 'three'
import {Joinery,motes} from '../cabin'
import {props} from '../animation/textile'
import {point} from '../animation/motion'
import type {V} from '../animation/types'
import type {Environment} from '../environment'
import {sheet} from './hideMotion'

const {sin,cos,PI,abs}=Math
const {smoothstep}=T.MathUtils
const oak=0xa3693d,bark=0x6c442a,flax=0xe0b77a,cut=0xe6b472
const z=.602

// Unpeeled uprights with splayed feet, two mortised rails and rawhide
// turns. Use the cabin's weather shader for the whole empty frame.
function stretcher(parent:T.Group){
  const m=new Joinery()
  for(const s of [-1,1]){
    const x=.528*s,y=1.072+.518*s
    m.beam([x,-.16,z],[x+.011*s,1.77+.04*s,z+.015],.103,.113,bark,8,.15,cut,.16)
    m.beam([x,1.63,z],[x+.096*s,1.726,z-.013],.048,.044,oak,6,.015,cut)
    m.beam([-.659,y,z],[.659,y,z],.073,.091,oak,7,.15,cut)
    m.beam([x,.033,z-.323],[x,.033,z+.33],.134,.094,bark,4,0,cut)
    for(const d of [-1,1]){
      m.beam([x,d*.002+.057,z+.288*d],[x,.461,z],.06,.054,oak,6,.14,cut)
      const h=1.072+.518*d
      for(let i=-1;i<=1;i++){
        const a=h+.033*i
        m.beam([x,a-.014,z],[x,a+.014,z],.152,.155,i===0?cut:flax,8)
      }
      m.beam([x-.078,h+.061,z-.047],[x+.078,h-.05,z-.054],.023,.023,flax,6)
      m.beam([x-.064,h-.063,z-.056],[x+.072,h+.06,z-.058],.019,.019,cut,6)
      m.beam([x,1.068+.027*d,z],[x,1.093+.027*d,z],.13,.126,flax,8)
    }
  }
  // A hank of spare cord on a small wooden peg.
  m.beam([-.557,1.458,z],[-.557,1.489,z-.141],.041,.04,oak,7,.1,cut)
  for(let j=0;j<3;j++){
    const loop=(a:number):V=>[-.557+.065*sin(a),1.354+.142*cos(a),z-.102+.015*j]
    for(let i=0;i<12;i++)m.beam(loop(i*PI/6),loop((i+1)*PI/6),.018,.018,flax,5)
  }
  m.add(parent)
}

function fabric(xyz:number[],rgb:number[],faces:number[]){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(faces);g.computeVertexNormals()
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  mesh.castShadow=mesh.receiveShadow=true
  return mesh
}

// The collar is cut away over the neckerchief. Vary the length of the
// pale winter guard hairs along a heavier buckskin binding.
export function makeLining(body:T.Group){
  const root=new T.Group()
  const xyz:number[]=[],rgb:number[]=[],faces:number[]=[]
  const profile=[
    [.176,.147,.469,0x6b3922],[.219,.16,.478,0x935b39],
    [.236,.177,.491,0xd3ac7d],[.197,.161,.54,0xf2ddb4],[.129,.11,.565,0xb9987a]
  ]
  for(let j=0;j<profile.length;j++){
    const [w,d,y,dye]=profile[j]
    for(let i=0;i<=48;i++){
      const a=.38+(2*PI-.76)*i/48
      const tip=Math.max(0,cos(a))**5,tuft=sin(43*a)+.41*sin(23*a)
      const r=1+.027*tuft
      xyz.push(w*sin(a)*r,y-.09*tip+(j===2?.014:.005)*tuft,d*cos(a)*r-.009+.037*tip)
      const color=new T.Color(dye).multiplyScalar(1+.113*tuft)
      rgb.push(color.r,color.g,color.b)
      const k=xyz.length/3-1
      if(j&&i)faces.push(k-50,k-49,k,k-50,k,k-1)
    }
  }
  root.add(fabric(xyz,rgb,faces))
  root.visible=false
  body.add(root)
  return root
}

// Keep the crease and narrow irregular neck on the canvas as the cords
// pull taut. A dark dorsal stripe and light edges distinguish the fur.
function skin(small:boolean){
  const xyz:number[]=[],rgb:number[]=[],faces:number[]=[]
  const base=new T.Color(small?0x866149:0xe0a359),rim=new T.Color(small?0xffeed7:0xf9d79e)
  for(let j=0;j<=24;j++){
    const v=j/12-1
    for(let i=0;i<=16;i++){
      const u=i/8-1,k=xyz.length/3
      const edge=abs(u),w=.27+.118*v*v+.009*sin(4.12*j)
      const shoulder=.058*(Math.exp(-130*(edge-.899)**2)+.91*Math.exp(-88*u*u))
      const high=v*.378+v**5*shoulder+.007*sin(i*7.2)
      xyz.push(w*u,high,.007*sin(15*u+4*v)*(1-edge)+.0035*cos(7*v))
      const tint=base.clone().lerp(rim,smoothstep(edge+.06*cos(13*v),.34,1))
      tint.multiplyScalar(.952+.07*sin(13*u+4*v)+.06*sin(17*i+31*j)-.071*abs(v))
      rgb.push(tint.r,tint.g,tint.b)
      if(i&&j)faces.push(k-18,k-1,k,k-18,k,k-17)
    }
  }
  return fabric(xyz,rgb,faces)
}

const eyelets:V[]=[[-.334,.391,0],[-.242,.048,0],[-.334,-.391,0],[.334,-.391,0],[.242,.048,0],[.334,.391,0]]
function ties(){
  const mesh=new T.InstancedMesh(new T.CylinderGeometry(.011,.011,1,6),
    new T.MeshLambertMaterial({color:flax}),eyelets.length)
  const stick=new T.Object3D(),axis=new T.Vector3(0,1,0),dir=new T.Vector3(),start=new T.Vector3()
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,1,z),1.3)
  function update(f:ReturnType<typeof sheet>){
    mesh.visible=f.cord>0
    if(!mesh.visible)return
    for(let i=0;i<eyelets.length;i++){
      const [x,y]=eyelets[i]
      start.fromArray(point(f.center,f.rot,[x*f.scale[0],y*f.scale[1],-.008]))
      dir.set(.528*Math.sign(x),1.072+(abs(y)>.25?.518*Math.sign(y):0),z).sub(start)
      stick.position.copy(start).addScaledVector(dir,.5)
      stick.scale.set(f.cord,dir.length(),f.cord)
      stick.quaternion.setFromUnitVectors(axis,dir.normalize())
      stick.updateMatrix();mesh.setMatrixAt(i,stick.matrix)
    }
    mesh.instanceMatrix.needsUpdate=true
  }
  return {mesh,update}
}

function embers(){
  const root=new T.Group(),m=new Joinery()
  m.beam([0,0,z],[0,.15,z],.307,.307,0x5d4232,12)
  m.beam([0,.12,z],[0,.169,z],.347,.347,0x94593b,12)
  for(let i=0;i<12;i++){
    const a=i*2.39,r=.035+.076*(i%4)/3
    m.rock(sin(a)*r,.178,z+r*cos(a),.081,.052,.079,i%3?0x423735:0x9c3821)
  }
  m.add(root,false,'warm')
  const smoke=motes(new T.Scene(),8,false)
  smoke.mesh.geometry.boundingSphere=new T.Sphere(new T.Vector3(0,1,z),4)
  root.add(smoke.mesh)
  function update(t:number,air:Environment,yaw:number){
    const x=cos(yaw)*air.windX-sin(yaw)*air.windZ,d=sin(yaw)*air.windX+cos(yaw)*air.windZ
    const strength=.46*smoothstep(t,0,.11)*(1-smoothstep(t,.54,.74))
    for(let i=0;i<8;i++){
      const p=(2.49*t+i/8)%1
      smoke.centers.setXYZW(i,.088*sin(5*i+t*7)+x*p*p,.19+1.38*p,z+.063*cos(i*4)+d*p*p,.23+p*.93)
      const grey=.74-.31*air.dusk
      smoke.tints.setXYZW(i,grey,grey*.94,grey*.83,strength*sin(PI*p))
    }
    smoke.finish()
  }
  return {root,update}
}

export function hideArt(){
  const root=new T.Group()
  stretcher(root)
  const buck=skin(false),fur=skin(true),laces=ties()
  root.add(buck,fur,laces.mesh)
  const damp=new T.Color(0xad7755),dry=new T.Color(0xfff9ef)
  let pot:ReturnType<typeof embers>|undefined,beam:T.Group|undefined
  let last:string|undefined
  function update(kind:'hide'|'pelt'|undefined,progress:number,clip:string|undefined,t:number,air:Environment){
    const preparing=clip==='hide-prepare'||clip==='pelt-prepare'
    const finishing=clip==='hide-finish'||clip==='pelt-finish'
    const active=preparing||finishing
    const current=active?clip.startsWith('pelt-')?'pelt':'hide':kind
    if(beam)beam.visible=false
    if(pot)pot.root.visible=false
    buck.visible=current==='hide';fur.visible=current==='pelt'
    if(!current){laces.mesh.visible=false;last=undefined;return}
    if(preparing&&t<.578){
      if(!beam){
        beam=new T.Group()
        props.tailBeam(beam)
        beam.position.set(0,.953,.525);beam.rotation.x=-.776
        root.add(beam)
      }
      beam.visible=true
    }
    if(finishing&&t<.74){
      if(!pot){pot=embers();root.add(pot.root)}
      pot.root.visible=true
      pot.update(t,air,root.rotation.y)
    }
    const small=current==='pelt',piece=small?fur:buck
    piece.material.color.lerpColors(damp,dry,preparing?0:finishing?1:progress)
    if(!active&&current===last)return
    const f=sheet(small,clip,t)
    piece.position.fromArray(f.center)
    piece.rotation.set(...f.rot)
    piece.scale.fromArray(f.scale)
    laces.update(f)
    last=active?undefined:current
  }
  buck.visible=fur.visible=laces.mesh.visible=false
  return {root,update}
}
