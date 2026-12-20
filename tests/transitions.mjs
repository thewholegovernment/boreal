// Validate dynamic hand-offs and placement in a translated, rotated scene.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {Group,Vector3} from 'three'

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export {clips,models} from './src/animation/catalog'
    export {Director,sample} from './src/animation/director'
    export {align,attachments} from './src/animation/attachment'
    export {solve} from './src/animation/rig'
    export {createPlayer} from './src/player'
  `},
  plugins:[{name:'three',setup(b){
    b.onResolve({filter:/^three([/]|$)/},({path})=>({path:import.meta.resolve(path),external:true}))
  }}],
  bundle:true,write:false,platform:'node',format:'esm'
})
const lib=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const {clips,models,Director,align,attachments,solve,createPlayer}=lib
const stage=new Group(), frame=new Group()
stage.position.set(1,2,-4);stage.rotation.y=-1.44
frame.position.set(-3,1,5);frame.rotation.y=.37
const player=createPlayer(stage)
const socket=new Group()
frame.add(socket)
socket.position.set(.16,.05,.21)
const director=new Director(clips)
const show=attachments(player.root,models)
const origin=new Vector3(0,0,0)
const request={action:'chop',position:[-.12,.09,.06],orientation:[0,1.07,0],target:socket}
director.start(request,0)
const impact=director.clip.events.find(c=>c.name==='wood-impact')
director.seek(impact.at*director.clip.duration)
const strike=director.read()
align(player.root,request,strike.target)
show(strike)
const axe=player.root.getObjectByName('axe')
assert(axe.localToWorld(origin).distanceTo(socket.localToWorld(new Vector3(...request.position)))<1e-5)
show(director.read())
assert.equal(player.root.getObjectByName('axe'),axe)
director.start({action:'stand'},0)
show(director.read())
assert(!axe.parent,'unused assets should be offstage')

// The directed bore in the hand must follow the rendered shaft, including
// crossfades between authored holds and ad-hoc equipment previews.
function checkBore(leg,model,axis){
  const end=leg.fist.localToWorld(new Vector3(0,0,.1))
  const start=leg.grip.getWorldPosition(new Vector3())
  const forward=axis.transformDirection(model.matrixWorld)
  assert(end.sub(start).angleTo(forward)<1e-5,'shaft outside fist during transfer')
}

const chains=[
  ['draw-axe','axe-rest','axe-walk','chop','alternate','split','axe-rest','stow-axe'],
  ['gun-carry','gun-raise','gun-shoulder','gun-aim','gun-fire','gun-recover','gun-lower'],
  ['rest-edge','rest-lower','rest-bed','rest-shift','rest-wake','rest-up','rest-stretch','rest-stand']
]
let checks=0,worst=0,where
for(const chain of chains){
  let previous
  for(const action of chain){
    const from=director.read()
    director.start({action},previous ? .25 : 0)
    const label=previous+' → '+action
    for(let i=0;i<16;i++){
      if(i)director.advance(1/60)
      const p=director.read()
      if(i===0&&previous){
        for(const key of ['left','right','footL','footR','pelvis']){
          const error=new Vector3(...from[key]).distanceTo(new Vector3(...p[key]))
          assert(error<.001,label+' jumped '+key+' by '+error+' m')
        }
      }
      solve(player,p);show(p)
      stage.updateMatrixWorld(true)
      for(const [index,leg] of player.legs.entries()){
        const wrist=leg.grip.getWorldPosition(new Vector3())
        for(const item of p.props){
          const grip=index===0?item.r:item.l
          if(!grip)continue
          const model=player.root.getObjectByName(item.id)
          if(item.id==='axe')checkBore(leg,model,new Vector3(0,1,0))
          const error=wrist.distanceTo(model.localToWorld(new Vector3(...grip)))
          if(error>worst){worst=error;where=label}
          checks++
        }
      }
    }
    previous=action
    director.seek(director.clip.duration)
  }
}
console.log('World socket and hand-offs',checks,'grips, peak error',(worst*1000).toFixed(2),'mm',where)
assert(worst<.003)

for(const tool of ['axe','hatchet','hunting-knife']){
  director.start({action:'walk',equipment:tool},0)
  for(let i=0;i<20;i++){
    director.advance(.037)
    const p=director.read()
    solve(player,p);show(p)
    stage.updateMatrixWorld(true)
    const model=player.root.getObjectByName(tool)
    const prop=p.props.find(o=>o.id===tool)
    const leg=player.legs[0]
    checkBore(leg,model,new Vector3(0,tool==='hunting-knife'?-1:1,0))
    assert(model.localToWorld(new Vector3(...prop.r)).distanceTo(leg.grip.getWorldPosition(new Vector3()))<.003)
  }
}

// Construct every demonstration model without a browser. A bad builder
// should fail here even when the corresponding action is deep in a drawer.
for(const [id,buildProp] of Object.entries(models)){
  const object=new Group()
  buildProp(object)
  assert(object.children.length,'Empty prop '+id)
  object.updateMatrixWorld(true)
  object.traverse(node=>{
    assert(node.matrixWorld.elements.every(Number.isFinite),'Bad matrix '+id)
    if(node.geometry)assert(node.geometry.attributes.position.array.every(Number.isFinite),'Bad vertices '+id)
  })
}
console.log(Object.keys(models).length,'model builders passed')
