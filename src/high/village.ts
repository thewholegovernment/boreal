import * as T from 'three'
import {cutaway} from '../air'
import {motes,timberWeather} from '../cabin'
import type {Environment} from '../environment'
import {town,wharf} from './land'
import type {Estate,Box,Porch} from './villageLot'
import {merchants,type Merchant} from '../survival/merchants'
import {residents} from '../folk'
import {worksites} from '../folk/worksites'
import {homes} from './villageHouse'
import {trade} from './villageTrade'
import {plantings} from './villageFields'

function activity(scene:T.Scene,{glass,lamps,chimneys}:Estate){
  const halo=motes(scene,lamps.length,true),smoke=motes(scene,chimneys.length*8,false)
  for(const layer of [halo,smoke])layer.mesh.geometry.boundingSphere=new T.Sphere(new T.Vector3(348,4,976),87)
  return (t:number,e:Environment)=>{
    const night=T.MathUtils.smoothstep(e.dusk+.19*e.cloud,.051,.87)
    for(const mat of glass)mat.color.setScalar(.411+.681*night)
    halo.mesh.visible=night>.001
    if(halo.mesh.visible){
      for(let i=0;i<lamps.length;i++){
        const [x,y,z,source]=lamps[i]
        halo.centers.setXYZW(i,x,y,z,source.value?2.611:0)
        halo.tints.setXYZW(i,1,.459,.107,.211*night)
      }
      halo.finish()
    }
    for(let i=0;i<chimneys.length;i++){
      const [x,y,z,source]=chimneys[i]
      for(let j=0;j<8;j++){
        const u=(t*.282+j/8+i*.524)%1,d=u*(2.311+u*3.451)
        const a=.471-.32*night
        smoke.centers.setXYZW(8*i+j,x+.19*Math.sin(i+t+u*6)+e.windX*d,y+u*(4.9-e.wind*2),z+e.windZ*d,.64+u*3.51)
        smoke.tints.setXYZW(8*i+j,a,a,a,source.value?.178*(1-u):0)
      }
    }
    smoke.finish()
  }
}

// Bake one parcel per frame on the long approach. A relocation directly
// into town finishes the remaining parcels before checking for collisions.
function* build(scene:T.Scene,estate:Estate){
  const yard=new T.Scene()
  const porches:Porch[]=[]
  yield* homes(yard,estate,porches)
  const wheel=yield* trade(yard,estate)
  worksites(yard,estate)
  const reveal=cutaway(yard.children)
  scene.add(...yard.children)
  const {garden,canopies}=yield* plantings(scene,estate)
  const hearths=activity(scene,estate)
  const blocks=new Map<number,Box[]>()
  for(const b of estate.boxes){
    const [x,z,w,d]=b
    for(let i=Math.floor((x-w)/8);i<=Math.floor((x+w)/8);i++)
    for(let j=Math.floor((z-d)/8);j<=Math.floor((z+d)/8);j++){
      const k=i+j*512
      if(!blocks.has(k))blocks.set(k,[])
      blocks.get(k)!.push(b)
    }
  }
  function open(x:number,z:number){
    const bin=blocks.get(Math.floor(x/8)+Math.floor(z/8)*512)
    if(bin)for(const b of bin)if(Math.abs(x-b[0])<b[2]&&Math.abs(z-b[1])<b[3])return false
    return true
  }
  const people=residents(scene,porches,open)
  function render(t:number,p:T.Vector3,e:Environment,camera:T.OrthographicCamera){
    timberWeather(e)
    let revealed=0
    for(let i=0;i<estate.rooms.length;i++)if(estate.rooms[i](p.x,p.z))revealed=i+1
    reveal(p,camera)
    canopies(t,p,camera,e)
    garden(t,'balanced',e)
    wheel(t,e.ice)
    hearths(t,e)
    people.render(t,p,e,camera,revealed)
  }
  return {open,render,roll:people.roll,greet:people.greet}
}

export function village(scene:T.Scene){
  const estate:Estate={boxes:[],sites:[],lamps:[],chimneys:[],glass:[],rooms:[]}
  // Basin.focus takes a snapshot as soon as the first parcel is made.
  // Publish every counter now, including those across the green.
  for(const id of Object.keys(merchants) as Merchant[]){
    const {x,z}=merchants[id]
    estate.sites.push({kind:'trade',id,x,z,stand:{x,z,yaw:Math.PI}})
  }
  const parcels=build(scene,estate)
  // The inn is first. Its bed and benches must be published to the survival
  // controller before the rest of the neighbourhood reaches the screen.
  let stage=parcels.next()
  function open(x:number,z:number){
    if(!town(x,z)&&!wharf(x,z))return true
    while(!stage.done)stage=parcels.next()
    return stage.value.open(x,z)
  }
  function roof(x:number,z:number){
    return Math.abs(x-354)<5.2&&Math.abs(z-970)<4||Math.abs(x-368.5)<4.9&&Math.abs(z-977)<3.6
  }
  function render(t:number,p:T.Vector3,e:Environment,camera:T.OrthographicCamera){
    const dx=Math.abs(p.x-342),dz=Math.abs(p.z-975)
    if(dx>170||dz>205)return
    if(!stage.done){
      stage=parcels.next()
      if(dx<99&&dz<126)while(!stage.done)stage=parcels.next()
    }
    if(stage.done)stage.value.render(t,p,e,camera)
  }
  const greet=(p:T.Vector3,answer:boolean)=>stage.done?stage.value.greet(p,answer):undefined
  return {open,roof,greet,roll:()=>stage.done?stage.value.roll():[],onDock:wharf,render,sites:estate.sites}
}
