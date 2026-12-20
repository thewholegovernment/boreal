import * as T from 'three'
import type {V,Pose,Prop} from './types'
export const clamp=(x:number)=>Math.max(0,Math.min(1,x))
export function ease(x:number){x=clamp(x);return x*x*(3-2*x)}
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t
export function lerp(a:V,b:V,t:number):V{return [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]}
export function keys(t:number,...frames:[number,V][]):V {
  for(let i=1;i<frames.length;i++){
    const [start,a]=frames[i-1],[end,b]=frames[i]
    if(t<=end)return lerp(a,b,ease((t-start)/(end-start)))
  }
  return [...frames[frames.length-1][1]]
}
export function put(p:Pose,id:string,pos:V=[0,0,0],rot:V=[0,0,0],r?:V,l?:V,key=id):Prop{
  const prop={id,pos,rot,r,l,key}
  p.props.push(prop)
  return prop
}
const temp=new T.Vector3(),euler=new T.Euler()
export function point(pos:V,rot:V,local:V):V {
  temp.fromArray(local).applyEuler(euler.set(...rot))
  return [temp.x+pos[0],temp.y+pos[1],temp.z+pos[2]]
}
export function mouth(p:Pose):V {
  return point(p.pelvis,p.body,point([0,.562,.034],p.head,[0,.04,.181]))
}
export function grips(p:Pose){
  for(const item of p.props){
    if(item.r)p.right=point(item.pos,item.rot,item.r)
    if(item.l)p.left=point(item.pos,item.rot,item.l)
  }
}
export const elbowR:V=[-.78,-.86,-.55],elbowL:V=[.78,-.86,-.55]
const joints=['pelvis','body','head','right','left','footR','footL','bootR','bootL','kneeR','kneeL'] as const
const qA=new T.Quaternion(),qB=new T.Quaternion()
export function blend(p:Pose,from:Pose,k:number){
  p.elbowR=lerp(from.elbowR??elbowR,p.elbowR??elbowR,k)
  p.elbowL=lerp(from.elbowL??elbowL,p.elbowL??elbowL,k)
  for(const joint of joints)p[joint]=lerp(from[joint],p[joint],k)
  for(const item of p.props){
    const prev=from.props.find(a=>a.key===item.key&&a.id===item.id)
    if(prev){
      if(item.hold!==prev.hold)item.transfer={from:prev.hold,t:k}
      item.pos=lerp(prev.pos,item.pos,k)
      qA.setFromEuler(euler.set(...prev.rot))
      qB.setFromEuler(euler.set(...item.rot))
      euler.setFromQuaternion(qA.slerp(qB,k))
      item.rot=[euler.x,euler.y,euler.z]
      if(prev.r&&item.r)item.r=lerp(prev.r,item.r,k)
      if(prev.l&&item.l)item.l=lerp(prev.l,item.l,k)
    }
  }
}
