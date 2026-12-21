import * as T from 'three'
import type {V} from '../animation/types'
import {point} from '../animation/motion'
import type {Day} from './day'
import type {Site} from './sites'
import {runs} from './runs'
import {props,boxAt,brushAt,loopAt,loose,flat,inBox,onTrail,hinge,baitAt,ajar} from './lineMotion'

// Reuse one set of scene parts per piece of equipment. A clipped action
// owns the moving brush, cord, case and lid only during the work phase.
export function lineArt(){
  const group=new T.Group()
  const pool=new Map<string,T.Group>()
  function part(id:string){
    let source=pool.get(id)
    if(!source){
      source=new T.Group()
      props[id](source)
      source.name=id
      pool.set(id,source)
    }
    return source.clone()
  }
  function model(box:boolean){
    const root=new T.Group(),gear=new T.Group()
    const base=part(box?'trapBox':'trapBrush'),top=part(box?'trapCover':'trapCord')
    base.position.fromArray(box?boxAt:brushAt)
    if(box)top.position.fromArray(point(boxAt,[0,0,0],hinge))
    gear.add(base,top)
    root.add(gear)
    group.add(root)
    const pieces=new Map<string,T.Group>()
    function place(id:string,pos:V){
      let prop=pieces.get(id)
      if(!prop){
        prop=part(id)
        prop.position.fromArray(pos)
        root.add(prop)
        pieces.set(id,prop)
      }
      prop.visible=true
    }
    return {root,gear,top,place,pieces}
  }
  let crate:ReturnType<typeof model>|undefined
  const cords:ReturnType<typeof model>[]=[]
  function draw(day:Day,scene:T.Scene,height:(x:number,z:number)=>number,held?:Site,clip?:string){
    if(crate)crate.root.visible=false
    for(const m of cords)m.root.visible=false
    let n=0
    for(const set of day.line.sets){
      const run=runs.find(r=>r.id===set.run)
      if(!run||run.region!==day.region)continue
      if(group.parent!==scene)scene.add(group)
      const box=set.kind==='boxTrap'
      const m=box?(crate??=model(true)):(cords[n++]??=model(false))
      const {x,z,yaw}=run
      const s=Math.sin(yaw),c=Math.cos(yaw),u=x+.62*s,v=z+.62*c
      const roll=Math.atan2(height(u+.31*c,v-.31*s)-height(u-.31*c,v+.31*s),.62)
      m.root.position.set(x,.012+height(u,v),z)
      m.root.rotation.set(0,yaw,roll,'YXZ')
      m.root.visible=true
      const work=held?.run?.id===run.id&&clip?.startsWith('line-')?clip:undefined
      m.gear.visible=!work||work==='line-check-snare'
      const ready=set.status==='armed'
      if(box)m.top.rotation.x=ready?ajar:0
      else{
        m.top.position.fromArray(ready?loopAt:loose)
        m.top.rotation.x=ready?0:flat[0]
      }
      for(const v of m.pieces.values())v.visible=false
      if(set.status==='caught'&&!work?.startsWith('line-take-'))
        m.place(day.air.winter>.45?'snow-hare':'hare',box?inBox:onTrail)
      if(ready&&set.bait&&!work?.startsWith('line-pack-'))m.place('trapBait',baitAt)
    }
  }
  return {draw}
}
