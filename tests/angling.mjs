// Check the live attachments through real Director handoffs, including
// the sloping bank correction which the isolated lab poses do not use.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {Scene,Vector3} from 'three'

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export {createPlayer} from './src/player'
    export {motions} from './src/survival/motion'
  `},
  plugins:[{name:'three',setup(b){
    b.onResolve({filter:/^three([/]|$)/},({path})=>({path:import.meta.resolve(path),external:true}))
  }}],
  bundle:true,write:false,platform:'node',format:'esm'
})
const {createPlayer,motions}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const player=createPlayer(new Scene()),motion=motions(player)
const prop=id=>player.root.getObjectByName(id)
const end=(v,length=v.scale.z)=>new Vector3(0,0,length).applyQuaternion(v.quaternion).add(v.position)
const hand=i=>player.root.worldToLocal(player.legs[i].grip.getWorldPosition(new Vector3()))
let frames=0
for(const [water,hz] of [[-.32,30],[-1.1,60]]){
  const dt=1/hz
  const tick=tug=>motion.update(dt,0,0,()=>0,{warmth:90},{},false,'rod',water,tug)
  motion.reset()
  tick(0)
  assert(prop('stowed-rod').position.distanceTo(hand(0))<.003)
  const events=[]
  let dipped=false,rose=false
  for(const action of ['fish-cast','fish-watch','fish-bite','fish-haul','fish-land','fish-clean','roast-trout']){
    motion.start({action,onEvent:cue=>events.push(cue.name)})
    for(let i=1;motion.playing;i++){
      assert(i<8*hz,action+' did not finish')
      tick(action==='fish-watch'?Math.max(0,i*dt-2.02):0)
      assert(!prop('fish-pool')&&!prop('fish-winder'))
      if(action==='fish-clean'){
        assert(prop('fish-board')&&prop('fish-knife')&&prop('fish-trout'))
        continue
      }
      if(action==='roast-trout'){
        assert(prop('trout-spit')&&!prop('cookSpit'))
        continue
      }
      const shaft=prop('fish-shaft'),cork=prop('fish-cork'),trout=prop('fish-trout')
      if(action==='fish-watch'){
        assert(shaft.position.distanceTo(hand(0))<.003)
        assert(end(shaft,.171).distanceTo(hand(1))<.003)
        if(i*dt<2)assert(Math.abs(cork.position.y-water)<.06)
        dipped||=cork.position.y<water-.06&&prop('fish-ring').scale.x>.48
      }
      if(trout&&!rose){
        assert(Math.abs(trout.position.y-water)<.04&&trout.position.z>1.15)
        rose=true
      }
      if(trout&&events.includes('support')){
        const grip=new Vector3(.048,-.307,0).applyQuaternion(trout.quaternion).add(trout.position)
        assert(grip.distanceTo(hand(1))<.003)
      }
      // Walk each rendered segment in order, even as extra sections of
      // line appear while the angler passes it from hand to hand.
      const pieces=player.root.children.filter(v=>v.name==='fish-tip'||v.name==='fish-cord')
      let point=end(shaft,.31)
      while(pieces.length){
        const index=pieces.findIndex(v=>v.position.distanceTo(point)<.0001)
        assert(index>=0,action+' disconnected rig at frame '+i)
        point=end(pieces.splice(index,1)[0])
      }
      assert(point.distanceTo((trout??cork).position)<.0001)
      frames++
    }
  }
  assert(dipped&&rose)
  for(const cue of ['splash','set-hook','break-surface','support','check roast']){
    assert.equal(events.filter(name=>name===cue).length,1,cue)
  }
  motion.start({action:'fish-watch'})
  for(let i=0;i<hz;i++)tick(0)
  motion.cancel()
  for(let i=0;i<hz*.3;i++){
    tick(0)
    assert(prop('stowed-rod').position.distanceTo(hand(0))<.003,'rod slipped during recovery')
  }
}
console.log('Live rod, line, float, landing grip and trout props passed on both banks ·',frames,'frames')
