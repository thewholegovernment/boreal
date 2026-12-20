import * as T from 'three'
import type {createPlayer} from '../player'
import type {Pose,V} from './types'

export type Rig=ReturnType<typeof createPlayer>
const a=new T.Vector3(),b=a.clone(),pole=a.clone(),line=a.clone(),joint=a.clone()
const upper=a.clone(),lower=a.clone(),x=a.clone(),y=a.clone(),z=a.clone()
const basis=new T.Matrix4(),q=new T.Quaternion(),q2=q.clone()
const identity=new T.Quaternion()

// Bone meshes point down their local Y axis. Keep the hinge axis fixed across
// both segments so cuffs do not spin as the hand passes shoulder height.
function frame(direction:T.Vector3,out:T.Quaternion){
  y.copy(direction).normalize().negate()
  z.crossVectors(x,y).normalize()
  return out.setFromRotationMatrix(basis.makeBasis(x,y,z))
}
function limb(first:T.Group,second:T.Group,parent:T.Quaternion,end:V,hint:V,length:number,reach:number,arm=false){
  b.fromArray(end)
  line.subVectors(b,a)
  let d=line.length()
  if(d<.0001){line.set(0,-1,0);d=.0001}
  else line.divideScalar(d)
  // Scapular reach, capped independently of bone lengths.
  if(arm&&d>length+reach-.002){
    const offset=Math.min(.07,d-length-reach+.002)
    first.position.addScaledVector(upper.copy(line).applyQuaternion(q.copy(parent).invert()),offset)
    a.addScaledVector(line,offset)
    d-=offset
  }
  d=T.MathUtils.clamp(d,Math.abs(length-reach)+.001,length+reach-.0001)
  pole.fromArray(hint)
  pole.addScaledVector(line,-line.dot(pole))
  if(pole.lengthSq()<1e-6)pole.set(1,0,0).addScaledVector(line,-line.x)
  const along=(length*length-reach*reach+d*d)/(2*d)
  joint.copy(line).multiplyScalar(along).addScaledVector(pole.normalize(),Math.sqrt(Math.max(0,length*length-along*along)))
  upper.copy(joint)
  lower.copy(line).multiplyScalar(d).sub(joint)
  x.crossVectors(upper,lower).normalize().multiplyScalar(arm?-1:1)
  frame(upper,q)
  frame(lower,q2)
  first.quaternion.copy(parent).invert().multiply(q)
  second.quaternion.copy(q).invert().multiply(q2)
}
const elbowR:V=[-.78,-.86,-.55],elbowL:V=[.78,-.86,-.55]
export function solve(player:Rig,p:Pose){
  const {pelvis,body,head,tail,bag}=player
  pelvis.position.fromArray(p.pelvis)
  body.rotation.set(...p.body)
  head.rotation.set(...p.head)
  const recline=T.MathUtils.smoothstep(-p.body[0],.48,1.4)
  tail.rotation.set(.12+.32*p.body[0]-.36*recline,0,.78*recline)
  bag.position.set(.194+.088*recline,.139,-.108+.145*recline)
  bag.rotation.set(-p.body[0]*.64,1.91,.15,'YXZ')
  for(const leg of player.legs){
    const right=leg.side<0
    a.copy(leg.hip.position).add(pelvis.position)
    limb(leg.hip,leg.knee,identity,right?p.footR:p.footL,right?p.kneeR:p.kneeL,.443,.443)
    leg.heel.rotation.set(...(right?p.bootR:p.bootL))
    leg.heel.quaternion.premultiply(q2.invert())
    leg.shoulder.position.set(leg.side*.23,.432,-.012)
    a.copy(leg.shoulder.position).applyQuaternion(body.quaternion).add(pelvis.position)
    limb(leg.shoulder,leg.elbow,body.quaternion,right?p.right:p.left,right?p.elbowR??elbowR:p.elbowL??elbowL,.313,.336,true)
  }
}
