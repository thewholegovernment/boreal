// Exercise live movement, the mounted sight line and working height on
// terrain. No WebGL context is needed to check these rendered transforms.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {Scene,Vector3} from 'three'

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export {createPlayer} from './src/player'
    export {signs} from './src/survival/signs'
    export {routes} from './src/survival/hunt'
    export {Day} from './src/survival/day'
    export {motions} from './src/survival/motion'
    export {trigger,support,muzzle} from './src/animation/gun'
    export {backHeight} from './src/animation/animals'
  `},
  plugins:[{name:'three',setup(b){
    b.onResolve({filter:/^three([/]|$)/},({path})=>({path:import.meta.resolve(path),external:true}))
  }}],
  bundle:true,write:false,platform:'node',format:'esm'
})
const {createPlayer,motions,signs,routes,Day,trigger,support,muzzle,backHeight}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const player=createPlayer(new Scene()),motion=motions(player)
const prop=id=>player.root.getObjectByName(id)
const at=(model,v)=>new Vector3(...v).applyQuaternion(model.quaternion).add(model.position)
const hand=i=>player.root.worldToLocal(player.legs[i].grip.getWorldPosition(new Vector3()))
let frames=0
function measure(id,diff,limit=.003){
  assert(diff<limit,id+' exceeded tolerance by '+(diff-limit))
}
for(const [slope,pitch,hz] of [[-.24,-.5,60],[0,0,30],[.24,.5,30]]){
  const dt=1/hz
  motion.reset()
  const tick=(item,speed=0)=>{
    motion.update(dt,0,speed,(x,z)=>slope*z,{warmth:80},{},false,item,0,0,pitch)
    frames++
  }
  for(const item of ['sneak','stalk','gun','stalk','gun']){
    for(let i=0;i<2*hz;i++){
      tick(item,i<hz?1:0)
      const stock=prop('long-gun')
      if(item==='sneak')assert(!stock)
      else{
        measure(item+'-R',hand(0).distanceTo(at(stock,trigger)))
        measure(item+'-L',hand(1).distanceTo(at(stock,support)))
      }
    }
    assert(item==='gun'?player.pelvis.position.y>.8:player.pelvis.position.y<.63)
  }
  const cues=[]
  const world=new Scene(),day=new Day(),views=signs()
  for(const id of ['gun-raise','gun-shoulder','gun-breathe','gun-fire','gun-recover','gun-lower','gun-reload',
    'track-prints','dress-deer','dress-hare']){
    const hare=id==='dress-hare',z=hare?.431:.562
    const quarry=routes[hare?1:0]
    if(id.startsWith('dress')){
      day.wildlife[quarry.range.id]={...quarry.birth(0),x:0,z,down:0,tracks:[]}
      views.draw(day,world,{x:0,z:0},1,(x,z)=>slope*z,true,{quarry,stand:{yaw:0}})
    }
    motion.start({action:id,onEvent:e=>cues.push(e.name)})
    let bladeContact=0,report=false,smoke=false
    for(let i=0;motion.playing;i++){
      assert(i<20*hz)
      tick('gun')
      if(id.startsWith('gun-')){
        const stock=prop('long-gun')
        assert(stock&&prop('flint-rod'))
        if(id!=='gun-reload'){
          measure(id+'-R',hand(0).distanceTo(at(stock,trigger)))
          measure(id+'-L',hand(1).distanceTo(at(stock,support)))
          measure('rod',prop('flint-rod').position.distanceTo(at(stock,[0,.014,.48])))
        }else if(motion.progress>.411&&motion.progress<.939){
          const rod=prop('flint-rod')
          const grip=rod.worldToLocal(player.legs[0].grip.getWorldPosition(new Vector3()))
          measure('ramrod',Math.hypot(grip.x,grip.y))
          assert(grip.z>0&&grip.z<.906)
        }
        if(id==='gun-fire'){
          const flash=player.root.children.find(c=>c.name==='gun-flash'&&c.scale.z>.3)
          if(flash){
            assert(cues.includes('muzzle-flash'))
            measure('flash',flash.position.distanceTo(at(stock,muzzle)))
            report=true
          }
          smoke||=!!prop('gun-smoke')
        }
        if(id==='gun-breathe'){
          const aim=new Vector3(0,0,1).applyQuaternion(stock.quaternion)
          // Allow the slight authored sway on the inhalation.
          measure('pitch',Math.abs(Math.asin(aim.y)-pitch),.012)
          measure('yaw',Math.abs(aim.x),.007)
        }
      }else if(id==='track-prints'){
        assert(!prop('trailSign'))
        if(motion.progress>=.34&&motion.progress<.37){
          measure('print',hand(0).distanceTo(new Vector3(-.394,.095+.40*slope,.40)),.018)
        }
      }else{
        const body=world.getObjectByName('fallen-'+quarry.range.id)
        const knife=prop('hunting-knife')
        assert(body?.visible&&body.parent.visible&&knife)
        assert.equal(body.children.length,hare?1:2)
        assert(!prop(hare?'hare':'deer'),'A second animal was attached to the player')
        const position=body.getWorldPosition(new Vector3())
        measure('ground contact',position.distanceTo(new Vector3(0,slope*z,z)))
        if(motion.progress>.3&&motion.progress<.8){
          const v=knife.position
          const gap=v.y-position.y-backHeight(hare,v.x,v.z-position.z)
          if(Math.abs(gap)<.0001)bladeContact++
          measure('penetrate',-gap)
          measure(id,hand(0).distanceTo(at(knife,[0,.205,0])))
        }
      }
    }
    if(id.startsWith('dress'))assert(bladeContact>hz*.4)
    if(id==='gun-fire')assert(report&&smoke)
  }
  for(const name of ['muzzle-flash','look ahead','settle','press','portion','dress']){
    assert.equal(cues.filter(c=>c===name).length,['portion','dress','settle'].includes(name)?2:1,name)
  }
  motion.start({action:'dress-hare',onComplete:()=>assert.fail('completed interrupted action')})
  for(let i=0;i<hz*3;i++)tick('stalk')
  motion.cancel()
  for(let i=0;i<hz;i++){
    tick('stalk')
    assert(!prop('hare')&&!prop('hunting-knife'))
    measure('return to stalk',hand(0).distanceTo(at(prop('long-gun'),trigger)))
  }
}
console.log('Live gun, tracking and field dressing ·',frames,'frames')
