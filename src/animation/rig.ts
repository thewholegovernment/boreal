import * as T from 'three'
import type {createPlayer} from '../player'
import {socket} from './grips'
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
const origin=a.clone(),rest=a.clone(),hand=q.clone(),swing=q.clone()
const target:V=[0,0,0],turn=new T.Euler(),direction=a.clone()
function arm(leg:Rig['legs'][number],p:Pose,parent:T.Quaternion,right:boolean){
  const {shoulder,elbow,wrist,fist,relaxed,closed}=leg
  const end=right?p.right:p.left,hint=right?p.elbowR??elbowR:p.elbowL??elbowL
  rest.set(leg.side*.23,.432,-.012)
  origin.copy(rest).applyQuaternion(parent).add(a.fromArray(p.pelvis))
  shoulder.position.copy(rest)
  a.copy(origin)
  const tool=p.props.find(item=>right?item.r||item.gripWeight:item.l)
  const fit=tool&&socket(tool.id,right,tool.hold)
  const held=!!fit&&!!(right?tool.r:tool.l)
  wrist.quaternion.identity()
  closed.visible=held
  relaxed.visible=!held
  if(fist)fist.visible=held
  if(!fit||!tool||!fist){
    limb(shoulder,elbow,parent,end,hint,.313,.336,true)
    return
  }

  hand.copy(fit.rotation)
  let rake=fit.rake
  if(tool.transfer){
    const previous=socket(tool.id,right,tool.transfer.from)
    if(previous){
      hand.slerp(previous.rotation,1-tool.transfer.t)
      rake=T.MathUtils.lerp(previous.rake,rake,tool.transfer.t)
    }
  }
  hand.multiply(swing.setFromEuler(turn.set(-rake,0,0)))
  hand.premultiply(swing.setFromEuler(turn.set(...tool.rot)))
  fist.rotation.x=rake

  if(!held||tool.freeFit){
    // Approach a stationary tool before closing the fingers. In manual
    // equipment previews there is no authored target, so carry the model
    // with the free hand instead of forcing arbitrary wrist angles.
    limb(shoulder,elbow,parent,end,hint,.313,.336,true)
    if(tool.freeFit&&tool.r){
      swing.setFromEuler(turn.set(rake,0,0)).multiply(hand.copy(fit.rotation).invert()).premultiply(q2)
      turn.setFromQuaternion(swing)
      tool.rot=[turn.x,turn.y,turn.z]
      b.fromArray(end).sub(direction.fromArray(tool.r).applyQuaternion(swing)).toArray(tool.pos)
      return
    }
    hand.slerp(q2,1-(tool.gripWeight??1))
    shoulder.position.copy(rest)
    a.copy(origin)
  }
  // Solve to the heel of the hand, not through the tool. The forearm
  // inherits axial rotation, leaving only a two-axis swing at the wrist.
  direction.set(0,-1,0).applyQuaternion(hand)
  b.fromArray(end).addScaledVector(direction,-.073).toArray(target)
  limb(shoulder,elbow,parent,target,hint,.313,.263,true)
  swing.setFromUnitVectors(direction,lower.normalize())
  q2.copy(swing).multiply(hand)
  elbow.quaternion.copy(q).invert().multiply(q2)
  wrist.quaternion.copy(q2).invert().multiply(hand)
}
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
