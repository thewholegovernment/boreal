import * as T from 'three'
import type {createPlayer} from '../player'
import type {Pose,V} from './types'
import {elbowR,elbowL} from './motion'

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
// Local direction from the butt of the handle towards the working end.
const shafts:Record<string,V>={
  axe:[0,1,0],hatchet:[0,1,0],'hunting-knife':[0,-1,0],
  'obj-knife':[0,-1,0],cookBlade:[0,0,1],'fish-knife':[0,0,1]
}
const axis=a.clone(),shaft=a.clone(),rotation=new T.Euler()
const forearm=.263,palm=.073
function arm(leg:Rig['legs'][number],p:Pose,parent:T.Quaternion,right:boolean){
  const {shoulder,elbow,wrist}=leg
  const end=right?p.right:p.left,hint=right?p.elbowR??elbowR:p.elbowL??elbowL
  rest.set(leg.side*.23,.432,-.012)
  origin.copy(rest).applyQuaternion(parent).add(a.fromArray(p.pelvis))
  function reach(length:number){
    shoulder.position.copy(rest)
    a.copy(origin)
    limb(shoulder,elbow,parent,end,hint,.313,length,true)
  }
  wrist.quaternion.identity()
  reach(forearm+palm)
  const tool=p.props.find(item=>right?item.r:item.l)
  if(!tool||!shafts[tool.id])return
  shaft.fromArray(shafts[tool.id]).applyEuler(rotation.set(...tool.rot))
  // Estimate the bend needed to lay the shaft across the fist. Reserve
  // sufficient reach at full extension before shortening the elbow-grip chord.
  const distance=origin.distanceTo(b)
  const minimum=Math.max(0,distance-.313-.07+.0001)
  const limit=Math.min(.82,Math.acos(T.MathUtils.clamp((minimum**2-forearm**2-palm**2)/(2*forearm*palm),-1,1)))
  const weight=tool.gripWeight??1
  const bend=weight*T.MathUtils.clamp(lower.angleTo(shaft)-1.52,-limit,limit)
  reach(Math.sqrt(forearm**2+palm**2+2*forearm*palm*Math.cos(bend)))
  // Decompose the chord into two fixed links. Roll the sleeve with the
  // thumb, leaving only flexion at the wrist itself.
  lower.normalize()
  axis.crossVectors(shaft,lower)
  if(axis.lengthSq()>1e-10){
    const roll=Math.atan2(z.crossVectors(x,axis).dot(lower),x.dot(axis))
    x.applyAxisAngle(lower,roll*weight)
  }
  const correction=Math.atan2(palm*Math.sin(bend),forearm+palm*Math.cos(bend))
  lower.applyAxisAngle(x,correction)
  elbow.quaternion.copy(q).invert().multiply(frame(lower,q2))
  wrist.rotation.set(-bend,0,0)
}
const origin=a.clone(),rest=a.clone()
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
    arm(leg,p,body.quaternion,right)
  }
}
