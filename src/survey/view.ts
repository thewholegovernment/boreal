import * as T from 'three'
import type {Environment} from '../environment'
import type {Quality} from '../world'
import {cutaway} from '../air'
import {forest} from '../trees'
import {undergrowth} from '../flora'
import {stone} from '../rocks'
import {waterPaint} from '../water'
import {earthPaint} from './paint'
import {key,res,stride,side} from './land'
import type {Tile} from './tile'

const indices:number[]=[]
for(let v=0;v<res;v++)for(let u=0;u<res;u++){
  const k=v*stride+u
  indices.push(k,k+stride,k+1,k+1,k+stride,k+stride+1)
}

export function landscape(scene:T.Scene,limit:number){
  const canopies=forest(scene,[],undefined,limit*64)
  const rock=stone(),earth=earthPaint(rock.grain),river=waterPaint(0,-2000)
  const water=river.material(false)
  const reveal=cutaway([new T.Mesh(undefined,rock.material)])
  let plants:T.MeshLambertMaterial
  const grow=undergrowth(scene,[],mat=>{plants=mat})
  const frustum=new T.Frustum(),projection=new T.Matrix4()
  const details=new Set<T.Mesh>()
  const reaches=new Set<T.Mesh>()
  function attach(t:Tile){
    const meshes:T.Mesh[]=[]
    const k=key(t.i,t.j)
    function add(mat:T.Material,bounds:Tile['boxes']['ground'],shadow=false){
      const g=new T.BufferGeometry(),m=new T.Mesh(g,mat)
      const [x,y,z,u,v,w]=bounds
      g.boundingBox=new T.Box3(new T.Vector3(x,y,z),new T.Vector3(u,v,w)).expandByScalar(.4)
      g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere())
      if(!shadow)details.add(m)
      if(mat===water)reaches.add(m)
      m.matrixAutoUpdate=false
      m.castShadow=shadow;m.receiveShadow=true
      meshes.push(m)
      scene.add(m)
      return g
    }
    const b=t.brush,r=t.stone
    const ground=add(earth.material,t.boxes.ground,true)
    ground.setAttribute('position',new T.BufferAttribute(t.pos,3))
    ground.setAttribute('normal',new T.BufferAttribute(t.normal,3))
    ground.setAttribute('relief',new T.BufferAttribute(t.relief,1,true))
    ground.setAttribute('cover',new T.BufferAttribute(t.cover,4))
    ground.setIndex(indices)
    if(t.field){
      const sheet=add(water,[t.i*side,0,t.j*side,(t.i+1)*side,0,(t.j+1)*side]),p=t.pos.slice(),normal=new Float32Array(p.length)
      for(let i=1;i<p.length;i+=3){p[i]=0;normal[i]=1}
      sheet.setAttribute('position',new T.BufferAttribute(p,3))
      sheet.setAttribute('normal',new T.BufferAttribute(normal,3))
      sheet.setAttribute('field',new T.BufferAttribute(t.field,4))
      sheet.setIndex(indices)
    }
    if(r.pos.length){
      const ledge=add(rock.material,t.boxes.rock,true)
      ledge.setAttribute('position',new T.BufferAttribute(r.pos,3))
      ledge.setAttribute('normal',new T.BufferAttribute(r.normal,3))
      ledge.setAttribute('color',new T.BufferAttribute(r.color,3))
      ledge.setAttribute('blocker',new T.BufferAttribute(r.blocker,1))
      ledge.setAttribute('weather',new T.BufferAttribute(r.weather,4))
    }
    if(b.idx.length){
      const shrub=add(plants,t.boxes.plant)
      shrub.setAttribute('position',new T.BufferAttribute(b.pos,3))
      shrub.setAttribute('normal',new T.BufferAttribute(b.nor,3,true))
      shrub.setAttribute('color',new T.BufferAttribute(b.col,3,true))
      shrub.setAttribute('bend',new T.BufferAttribute(b.wt,1,true))
      shrub.setAttribute('growthData',new T.BufferAttribute(b.growth,4))
      shrub.setIndex(new T.BufferAttribute(b.idx,1))
    }
    canopies.replace(k,t.trees)
    return ()=>{
      canopies.replace(k)
      for(const m of meshes){details.delete(m);reaches.delete(m);scene.remove(m);m.geometry.dispose()}
    }
  }
  function render(t:number,p:T.Vector3,camera:T.OrthographicCamera,e:Environment,q:Quality,level?:number){
    if(level!==undefined)for(const m of reaches){
      m.position.y=level*.48
      m.updateMatrix()
    }
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const m of details)m.visible=frustum.intersectsBox(m.geometry.boundingBox!)
    canopies(t,p,camera,e)
    reveal(p,camera)
    river.update(t,e);earth.update(e);rock.update(e);grow(t,q,e)
  }
  return {attach,render}
}
