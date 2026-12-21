import type {Day} from './survival/day'
import {weather} from './weather'
import {lighting} from './lighting'
import type {Environment} from './environment'
import {air,cutaway} from './air'
import * as T from 'three'
import {postRoad} from './survival/pineRoute'
import {openViews} from './sightlines'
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
export function world(scene:T.Scene,survival=false){
  const {trees,circles,stones,rocksInStream}=compose()
  if(survival){
    for(const group of [trees,circles,stones])for(let i=group.length-1;i>=0;i--){
      const t=group[i]
      if(postRoad(t.x,t.z,'rx' in t?Math.max(t.rx,t.rz):.54))group.splice(i,1)
    }
    openViews(trees,ground,[[-84,2,6],[-77,3,3],[-70,1,2],[-62,2,2],[-55,5,2],[-48,5,2],[-41,4,2],[-34,2,2]])
  }
  const earth=terrain(scene,trees,stones,survival)
  const lodge=cabin(scene,survival)
  const cloth=waymarks(scene,cairns,ground)
  trailWork(scene,trails[0].slice(8),ground)
  const crossing=bridge(span,2.47)
  crossing.position.set(bridgeX,deck,bridgeZ);scene.add(crossing)
  const wood=bundles.map(([x,z])=>{
    const w=firewood();w.position.set(x,floor(x,z),z)
    const normal=new T.Vector3(floor(x-.36,z)-floor(x+.36,z),.72,floor(x,z-.36)-floor(x,z+.36)).normalize()
    w.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),normal))
    const contact=new T.Mesh(new T.PlaneGeometry(1.64,.94).rotateX(-Math.PI/2),new T.ShaderMaterial({
      transparent:true,depthWrite:false,fog:true,uniforms:T.UniformsUtils.clone(T.UniformsLib.fog),
      vertexShader:`
        uniform float fogNear,fogFar;
        varying vec3 contact;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          contact=vec3(uv-.5,1.-smoothstep(fogNear,fogFar,-p.z));
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`
        varying vec3 contact;
        void main(){
          gl_FragColor=vec4(.08,.04,.02,.66*contact.z*(1.-smoothstep(.17,.5,length(contact.xy))));
        }`
    }))
    contact.position.y=.035;w.add(contact)
    scene.add(w);return w
  })
  const player=createPlayer(scene,survival)
  const wind=forest(scene,trees)
  const stoneMeshes=new T.Group()
  const stone=rocks(stoneMeshes,stones)
  scene.add(stoneMeshes)
  const reveal=cutaway([lodge.building,stoneMeshes])
  const mist=air(scene)
  const precipitation=weather(scene)
  const meadow=flora(scene,trees,circles,earth.shade,stones)
  const flow=water(scene,rocksInStream)
  const light=lighting(scene,player.root)
  function render(t:number,e:Environment,camera:T.OrthographicCamera,center:T.Vector3,q:Quality,day?:Day){
    light.update(t,e,center)
    cloth(t,e)
    mist(t,center,e)
    reveal(player.root.position,camera)
    wind(t,player.root.position,camera,e)
    lodge.update(t,e,day?.body.camp,day?.body.hearth,day?.stores.pile)
    meadow(t,q,e)
    earth.update(e)
    stone(e)
    precipitation(t,e,player.root,camera,center,q,day?.camps,day?.nearCamp)
    flow(t,e)
  }
  return {light,invalidate:light.invalidate,shadows:light.shadows,player,wood,lodge,circles,stones,trees,render}
}
