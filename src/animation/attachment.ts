import * as T from 'three'
import type {Request,V,Pose} from './types'
import type {Builder} from './models'

// Anchor a root in a world-space interaction frame. Supply the local socket
// (e.g. the bite point of an axe at impact), never the moving blade each tick.
export function align(root:T.Group,request:Request,socket:V){
  const rotation=request.target?.getWorldQuaternion(new T.Quaternion())??new T.Quaternion()
  if(request.orientation)rotation.multiply(new T.Quaternion().setFromEuler(new T.Euler(...request.orientation)))
  const target=new T.Vector3(...(request.position??[0,0,0]))
  if(request.target)request.target.localToWorld(target)
  target.sub(new T.Vector3(...socket).applyQuaternion(rotation))
  if(root.parent){
    root.parent.worldToLocal(target)
    rotation.premultiply(root.parent.getWorldQuaternion(new T.Quaternion()).invert())
  }
  root.position.copy(target);root.quaternion.copy(rotation)
}

// Equipment is instantiated on demand. The animation never reads back from
// these meshes. The rigid transform and both hand targets share one source.
export function attachments(root:T.Group,builders:Record<string,Builder>){
  const items=new Map<string,T.Group>()
  return (p:Pose)=>{
    for(const item of items.values())item.visible=false
    for(const prop of p.props){
      const key=prop.key+'|'+prop.id
      let item=items.get(key)
      if(!item){
        item=new T.Group();item.name=prop.id
        builders[prop.id](item);items.set(key,item);root.add(item)
      }
      item.visible=true;item.position.fromArray(prop.pos);item.rotation.set(...prop.rot)
      if(prop.scale)item.scale.fromArray(prop.scale)
      else item.scale.setScalar(1)
    }
  }
}
