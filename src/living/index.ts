import {bankView} from '../changing/bankArt'
import {stormView} from '../changing/stormView'
import * as T from 'three'
import type {Day} from '../survival/day'
import type {Quality} from '../world'
import type {Tree} from '../trees'
import {wildlifeCall} from '../sound'
import {woodsLife} from './woods'
import {waterLife} from './water'
import {airLife} from './air'
import {hawk} from './hawk'
import type {Frame} from './frame'

// One bounded set of actors follows the active exterior. No actor is a
// collision body, a save record or a reason to retain an unloaded tile.
export function wilderness(day:Day,player:T.Vector3,trees:()=>readonly Tree[],open:Frame['open'],height:Frame['height']){
  const root=new T.Group()
  root.name='Living wilderness'
  const frame:Frame={day,player,trees:[],open,height,call:wildlifeCall,reset:true,
    speed:0,t:0,dt:0,shot:false,chop:false,casting:false,quality:'balanced'}
  let x=Infinity,z=Infinity,shot=false,chop=false
  const banks=bankView(root)
  const updates=[banks.draw,stormView(root),woodsLife(root),waterLife(root),airLife(root),hawk(root)]
  function reset(){
    if(frame.reset)return
    banks.reset()
    root.removeFromParent()
    frame.reset=true
    frame.trees=[]
    shot=chop=false
  }
  function draw(scene:T.Scene,t:number,speed:number,quality:Quality,casting:boolean){
    if(root.parent!==scene)scene.add(root)
    if(frame.reset||(player.x-x)**2+(player.z-z)**2>=64){
      x=player.x;z=player.z
      frame.trees=trees().filter(p=>(x-p.x)**2+(z-p.z)**2<42*42)
    }
    frame.dt=frame.reset?0:Math.min(.25,Math.max(0,t-frame.t))
    frame.t=t;frame.speed=speed;frame.quality=quality;frame.shot=shot;frame.chop=chop;frame.casting=casting
    for(const update of updates)update(frame)
    frame.reset=false
    shot=chop=false
  }
  return {root,draw,reset,get trees(){return frame.trees},nearby:banks.nearby,report(){shot=true},chop(){chop=true}}
}
