import {lighting} from './lighting'
import type {Environment} from './environment'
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
  const light=lighting(scene,player.root)
  function render(t:number,e:Environment,camera:T.OrthographicCamera,center:T.Vector3,q:Quality){
    light.update(t,e,center)
    cloth(t)
    mist(t,center,e)
    reveal(player.root.position,camera)
    wind(t,player.root.position,camera)
    lodge.update(t,e.dusk)
    meadow(t,q)
    flow(t,e)
  }
  return {invalidate:light.invalidate,shadows:light.shadows,player,wood,lodge,circles,stones,render}
}
