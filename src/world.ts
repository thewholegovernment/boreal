import * as T from 'three'
import {compose,bundles} from './region'
import {terrain} from './terrain'
import {forest} from './trees'
import {rocks} from './rocks'
import {cabin,firewood,bridge} from './cabin'
import {flora} from './flora'
import {water} from './water'
import {createPlayer} from './player'
import {floor,deck,span,bridgeX,bridgeZ} from './land'
export type Quality='high'|'balanced'|'low'
export function world(scene:T.Scene){
  const {trees,circles,stones,rocksInStream}=compose()
  const shade=terrain(scene,trees,stones)
  const lodge=cabin(scene)
  const crossing=bridge(span,2.47)
  crossing.position.set(bridgeX,deck,bridgeZ);scene.add(crossing)
  const wood=bundles.map(([x,z])=>{
    const w=firewood();w.position.set(x,floor(x,z),z);scene.add(w);return w
  })
  const player=createPlayer(scene)
  const wind=forest(scene,trees)
  rocks(scene,stones)
  const meadow=flora(scene,trees,circles,shade,stones)
  const flow=water(scene,rocksInStream)
  const sky=new T.HemisphereLight(0xe2efff,0xe6baa4,1.55)
  const sun=new T.DirectionalLight(0xffe2b0,2.25)
  sun.castShadow=true
  const shadow=sun.shadow
  Object.assign(shadow.camera,{left:-21,right:21,top:21,bottom:-21,near:1,far:92})
  shadow.mapSize.setScalar(2048)
  shadow.normalBias=.032;shadow.bias=-.00021
  scene.add(sky,sun,sun.target)
  const haze=new T.Fog(0xb5ced0,53,110)
  scene.fog=haze;scene.background=haze.color
  const tone=(c:T.Color,day:number,dusk:number,t:number)=>c.setHex(day).lerp(new T.Color(dusk),t)
  function render(t:number,dusk:number,camera:T.OrthographicCamera,center:T.Vector3,q:Quality){
    sun.position.copy(center).round().add(new T.Vector3(-21,30,12))
    sun.target.position.copy(center).round()
    sky.intensity=1.55-dusk*.54;sun.intensity=2.25-dusk*1.75
    tone(sun.color,0xffe2b0,0xff9a69,dusk)
    tone(sky.color,0xe2efff,0x97baff,dusk)
    tone(sky.groundColor,0xe6baa4,0x9c84a3,dusk)
    tone(haze.color,0xb5ced0,0x726c8d,dusk)
    wind(t,player.root.position,camera)
    lodge.update(t,dusk)
    meadow(t,q)
    flow(t,dusk)
  }
  function shadows(q:Quality){
    shadow.mapSize.setScalar(q==='high'?2048:q==='balanced'?1024:512)
    shadow.map?.dispose()
    shadow.map=null
    shadow.normalBias=q==='high'?.035:.075
  }
  return {shadows,player,wood,lodge,circles,stones,render}
}
