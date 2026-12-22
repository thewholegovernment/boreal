import * as T from 'three'
import {Joinery} from '../cabin'
import type {Stream} from './stream'
import {east,south,type Point} from './land'

// A small persistence probe. Only changed coordinates outlive a tile.
// Never read or write a normal journey, even under storage restrictions.
const key='boreal.survey.marks.1'
const valid=(p:Point)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x)<=east&&Math.abs(p.z)<=south
function load():Point[]{
  try{
    const list=JSON.parse(localStorage.getItem(key)??'[]')
    if(Array.isArray(list))return list.filter(valid).slice(-32)
  }catch{}
  return []
}
export function cairns(scene:T.Scene,stream:Stream){
  const marks=load(),model=new T.Group(),m=new Joinery()
  m.rock(0,-.11,0,.54,.27,.45)
  m.rock(0,.13,0,.37,.24,.32)
  m.rock(.01,.34,0,.28,.15,.23)
  m.beam([0,.41,0],[.045,1.34,0],.065,.07,0x825434)
  m.beam([.035,1.22,0],[.45,1.16,0],.05,.23,0xb64817)
  m.add(model)
  const group=new T.Group()
  scene.add(group)
  function nearby(p:Point){return marks.findIndex(m=>Math.hypot(m.x-p.x,m.z-p.z)<1.84)}
  function update(p:Point){
    let count=0
    for(const a of marks)if((p.x-a.x)**2+(p.z-a.z)**2<38**2){
      if(group.children.length===count)group.add(model.clone())
      const obj=group.children[count++]
      obj.position.set(a.x,stream.floor(a.x,a.z),a.z)
      obj.visible=true
    }
    for(let i=count;i<group.children.length;i++)group.children[i].visible=false
  }
  function toggle(p:Point){
    const i=nearby(p)
    if(i>=0)marks.splice(i,1)
    else{
      if(marks.length>=32)return 'Remove a cairn first'
      const x=p.x-.73,z=p.z+.34
      if(!stream.open(x,z)||stream.floor(x,z)<.1)return 'Find clear ground to your left'
      marks.push({x,z})
    }
    update(p)
    try{localStorage.setItem(key,JSON.stringify(marks))}
    catch{return 'Markers will only last this visit'}
    return i>=0?'Cairn removed':'Cairn raised'
  }
  return {update,toggle,nearby,marks}
}
