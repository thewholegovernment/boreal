import * as T from 'three'
import {campModel,droppedModel} from './campModel'
import {distance,type Camp,type Drop} from './camp'
import type {Day} from './day'
import type {Position} from './sites'

// One small pool for both regions and the placement preview. Only add a
// camp's lights to the active scene when it can actually be seen there.
export function campView(){
  const group=new T.Group()
  const models:ReturnType<typeof campModel>[]=[]
  const loads=new Map<Drop,T.Object3D>()
  const normal=new T.Vector3(),up=new T.Vector3(0,1,0)
  function refresh(day:Day,height:(x:number,z:number)=>number){
    for(const [d,m] of loads)if(day.inside||!day.drops.includes(d)||d.region!==day.region){
      group.remove(m)
      loads.delete(d)
    }
    if(day.inside)return
    for(const d of day.drops){
      if(d.region!==day.region||loads.has(d))continue
      const m=droppedModel(d.item)
      m.position.set(d.x,height(d.x,d.z)+.012,d.z)
      normal.set(height(d.x-.38,d.z)-height(d.x+.38,d.z),.76,height(d.x,d.z-.38)-height(d.x,d.z+.38)).normalize()
      m.quaternion.setFromUnitVectors(up,normal);m.rotateY(d.yaw)
      loads.set(d,m)
      group.add(m)
    }
  }
  function draw(day:Day,scene:T.Scene,center:Position,t:number,height:(x:number,z:number)=>number,preview?:Camp,held?:Drop){
    if(group.parent!==scene)scene.add(group)
    let count=0
    function place(c:Camp){
      if(c.region!==day.region||distance(c,center)>35)return
      const model=models[count]??=campModel()
      if(!model.root.parent)group.add(model.root)
      model.update(t,day.air,c,height)
      count++
    }
    for(const c of day.camps)place(c)
    if(preview)place(preview)
    for(let i=count;i<models.length;i++)if(models[i].root.parent)group.remove(models[i].root)
    for(const [d,m] of loads)m.visible=d!==held
  }
  return {refresh,draw}
}
