import {air,cutaway} from './air'
import * as T from 'three'
import {compose,bundles,cairns} from './region'
import {terrain} from './terrain'
import {forest} from './trees'
import {rocks} from './rocks'
import {cabin,firewood,bridge,waymarks,trailWork} from './cabin'
import {flora} from './flora'
import {water} from './water'
import {createPlayer} from './player'
import {ground,trails,floor,deck,span,bridgeX,bridgeZ} from './land'
export type Quality='high'|'balanced'|'low'
export function world(scene:T.Scene){
  const {trees,circles,stones,rocksInStream}=compose()
  const shade=terrain(scene,trees,stones)
  const lodge=cabin(scene)
  const cloth=waymarks(scene,cairns,ground)
  trailWork(scene,trails[0].slice(8),ground)
  const crossing=bridge(span,2.47)
  crossing.position.set(bridgeX,deck,bridgeZ);scene.add(crossing)
  const wood=bundles.map(([x,z])=>{
    const w=firewood();w.position.set(x,floor(x,z),z)
    const normal=new T.Vector3(floor(x-.36,z)-floor(x+.36,z),.72,floor(x,z-.36)-floor(x,z+.36)).normalize()
    w.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),normal))
    const contact=new T.Mesh(new T.PlaneGeometry(1.64,.94).rotateX(-Math.PI/2),new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:'varying vec2 v; void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.08,.04,.02,.66*(1.-smoothstep(.17,.5,length(v))));}'
    }))
    contact.position.y=.035;w.add(contact)
    scene.add(w);return w
  })
  const player=createPlayer(scene)
  const wind=forest(scene,trees)
  const stoneMeshes=new T.Group()
  rocks(stoneMeshes,stones)
  scene.add(stoneMeshes)
  const reveal=cutaway([lodge.building,stoneMeshes])
  const mist=air(scene)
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
  const direction=new T.Vector3(-21,30,12)
  const right=new T.Vector3().crossVectors(sun.up,direction).normalize()
  const up=new T.Vector3().crossVectors(direction,right).normalize()
  const haze=new T.Fog(0xb5ced0,52,117)
  scene.fog=haze;scene.background=haze.color
  const tone=(c:T.Color,day:number,dusk:number,t:number)=>c.setHex(day).lerp(new T.Color(dusk),t)
  const cachedCenter=new T.Vector3(Infinity,Infinity,Infinity)
  function render(t:number,dusk:number,camera:T.OrthographicCamera,center:T.Vector3,q:Quality){
    if(!shadow.autoUpdate && center.distanceToSquared(cachedCenter)>16){
      cachedCenter.copy(center);shadow.needsUpdate=true
    }
    const step=42/shadow.mapSize.x
    sun.target.position.copy(shadow.autoUpdate?center:cachedCenter)
    for(const axis of [right,up]){
      const dot=sun.target.position.dot(axis)
      sun.target.position.addScaledVector(axis,Math.round(dot/step)*step-dot)
    }
    sun.position.copy(sun.target.position).add(direction)
    sky.intensity=1.48-dusk*.42;sun.intensity=2.48-dusk*2.04
    tone(sun.color,0xffe2b0,0xff9a69,dusk)
    tone(sky.color,0xcfe5ff,0x92baff,dusk)
    tone(sky.groundColor,0xe6baa4,0x9c84a3,dusk)
    tone(haze.color,0x9ebec5,0x726c8d,dusk)
    cloth(t)
    mist(t,center,dusk)
    reveal(player.root.position,camera)
    wind(t,player.root.position,camera)
    lodge.update(t,dusk)
    meadow(t,q)
    flow(t,dusk)
  }
  function shadows(q:Quality){
    shadow.autoUpdate=q!=='low'
    shadow.needsUpdate=true
    player.root.traverse(o=>{if(o instanceof T.Mesh && !o.material.transparent)o.castShadow=q!=='low'})
    shadow.mapSize.setScalar(q==='high'?2048:q==='balanced'?1024:512)
    shadow.map?.dispose()
    shadow.map=null
    shadow.normalBias=q==='high'?.035:.075
  }
  return {invalidate:()=>{shadow.needsUpdate=true},shadows,player,wood,lodge,circles,stones,render}
}
