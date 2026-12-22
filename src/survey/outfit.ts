import * as T from 'three'
import {Joinery,timberWeather} from '../cabin'
import {makeLining} from '../survival/hideArt'
import {campModel,droppedModel} from '../survival/campModel'
import {distance} from '../survival/camp'
import {trailhead} from '../survival/expedition'
import type {Day} from '../survival/day'
import type {Point} from './land'

// One pool for the whole trail. All stores, including fires, belong to Day.
// No mesh, particle or light needs to survive a tile eviction.
export function outfit(scene:T.Scene,day:Day,floor:(x:number,z:number)=>number,body:T.Group){
  const collar=makeLining(body)
  // A wool roll tied across the shoulders goes onto the ground at pitch.
  const roll=new Joinery()
  roll.beam([-.29,.282,-.223],[.29,.282,-.223],.24,.235,0xb5905c,12,.13,0xe3c593)
  for(const x of [-.18,.18]){
    roll.beam([x-.022,.282,-.223],[x+.022,.282,-.223],.258,.25,0x4f301c,12,.13)
    roll.beam([x,.36,-.28],[x*.65,.46,-.06],.043,.039,0x5b361f)
  }
  const bundle=roll.add(body,false,'bundle')
  const camp=campModel(),timber=droppedModel('branches')
  const post=new T.Group(),stakes=new Joinery()
  stakes.beam([0,-.23,0],[.05,1.69,0],.128,.143,0x684124)
  stakes.beam([.035,1.25,0],[.036,1.47,0],.144,.149,0xe9c48c)
  stakes.beam([.05,1.53,0],[.562,1.4,0],.04,.219,0xb84f23)
  stakes.rock(0,.004,0,.46,.26,.33)
  stakes.rock(-.22,.02,.12,.34,.19,.27)
  stakes.add(post)
  scene.add(camp.root,post,timber)
  return (p:Point,t:number)=>{
    bundle.visible=!!day.stores.pack.bedroll
    collar.visible=!!day.stores.equipped.lining
    timberWeather(day.env)
    const r=day.expedition
    const i=r.camps.findIndex(c=>distance(c,p)<36),c=r.camps[i]
    timber.visible=camp.root.visible=!!c
    post.visible=!!c||distance(p,trailhead)<36
    if(!post.visible)return
    const x=c?c.x+1.84:trailhead.x,z=c?c.z+.9:trailhead.z-1.8
    post.position.set(x,floor(x,z),z)
    if(!c)return
    camp.update(t,day.env,c,floor)
    timber.visible=!(r.brush&(1<<i))
    timber.position.set(c.x-1.41,floor(c.x-1.41,c.z+1.24),c.z+1.24)
  }
}
