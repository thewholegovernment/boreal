import {emptyStock} from './supplies'
import type {Camp} from './camp'
import type {Day} from './day'

// Authored clear ground behind the tread. These coordinates and the order of
// the food queues are part of the save format, independent of tile ownership.
export const stations=[
  {name:'Cinder Wood',x:-509,z:66.64,lee:.36},
  {name:'Gravel Ford',x:-16.5,z:-3.194,lee:.1},
  {name:'Granite Woods',x:388.5,z:-85.866,lee:.52},
  {name:'East Hollow',x:993,z:-145.888,lee:.78}
]
export const trailhead={x:-998,z:142.284}
export const hollow=stations.length-1
export const ford=1
export function newExpedition(){
  return {out:false,...trailhead,yaw:Math.PI/2,heading:1,started:0,walked:0,
    reached:false,trips:0,brush:0,camps:[] as Camp[]}
}
export function prepare(day:Day){
  const route=day.expedition
  if(!route.camps.length){
    route.camps=stations.map(({x,z},i)=>({
      id:i+1,region:'home',x,z,yaw:0,ring:true,bed:false,cover:false,
      fire:{fuel:0,intensity:0,embers:0},stock:emptyStock()
    }))
    // One abandoned winter outfit. Emptying the cache is permanent.
    Object.assign(route.camps[hollow].stock,{hide:3,pelt:2,shot:6,bread:1,wood:2})
  }
  Object.assign(route,{out:true,...trailhead,yaw:Math.PI/2,heading:1,
    started:day.body.minutes,walked:0,reached:false})
}

export function gameURL(mode:'expedition'|'home'|'title'){
  const query=new URLSearchParams()
  if(new URLSearchParams(location.search).has('test')){
    query.set('test','');query.set('survival','');query.set('title','')
  }
  if(mode!=='title')query.set(mode,'')
  return './'+(query.size?'?'+query:'')
}
