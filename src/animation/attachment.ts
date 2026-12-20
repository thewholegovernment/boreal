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
  const items=new Map<string,T.Group>(), original=new Map<string,T.Group>()
  let active:T.Group[]=[], previous:T.Group[]=[]
  const update=(p:Pose)=>{
    const swap=previous;previous=active;active=swap
    for(const item of previous)item.visible=false
    active.length=0
    for(const prop of p.props){
      const key=prop.key+'|'+prop.id
      let item=items.get(key)
      if(!item){
        const source=original.get(prop.id)
        if(source)item=source.clone()
        else {
          item=new T.Group();item.name=prop.id
          builders[prop.id](item)
          original.set(prop.id,item)
        }
        items.set(key,item)
      }
      if(!item.parent)root.add(item)
      active.push(item)
      item.visible=true;item.position.fromArray(prop.pos);item.rotation.set(...prop.rot)
      if(prop.illumination!==undefined){
        const light=item.getObjectByProperty("isPointLight",true) as T.PointLight|undefined
        if(light)light.intensity=prop.illumination
      }
      if(prop.scale)item.scale.fromArray(prop.scale)
      else item.scale.setScalar(1)
    }
    // Leave inactive objects out of the scene traversal and shadow pass.
    for(const item of previous)if(!item.visible)item.removeFromParent()
  }
  // The owner disposes all shared meshes and materials in one scene traversal.
  update.restoreAll=()=>{for(const item of items.values())if(!item.parent)root.add(item)}
  return update
}
