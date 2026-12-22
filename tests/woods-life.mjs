import assert from 'node:assert/strict'
import {build} from 'esbuild'

const result=await build({
  stdin:{resolveDir:process.cwd(),contents:`
    export {woodsLife} from './src/living/woods'
    export {Day} from './src/survival/day'
    export {Group,Vector3} from 'three'
  `},platform:'node',format:'esm',bundle:true,write:false,
})
const {woodsLife,Day,Group,Vector3}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
const group=new Group(),update=woodsLife(group),day=new Day()
day.env.setWeather('clear')
day.env.setHour(9)
const calls=[]
const f={day,t:0,dt:1/30,player:new Vector3(),shot:false,speed:0,casting:false,
  trees:[],height:()=>0,open:()=>true,call:(kind,x,z)=>calls.push({kind,x,z})}
const get=name=>group.getObjectByName(name)
function tick(n=1){
  for(let i=0;i<n;i++){
    f.t+=f.dt
    update(f)
    group.updateMatrixWorld()
    for(const model of group.children)if(model.visible){
      model.traverse(obj=>assert(obj.matrixWorld.elements.every(Number.isFinite)))
    }
    f.reset=false
  }
}
function stage(x,z,trees=[]){
  calls.length=0;f.reset=true;f.player.set(x,0,z);f.trees=trees
  tick()
}
const squirrel=get('Red squirrel'),bird=get('Pileated woodpecker'),fox=get('Red fox'),crow=get('Crow')
const pine={x:7.8,z:2.4,y:0,kind:'pine',seed:151,height:9}
const birch={x:2,z:-5.2,y:0,kind:'birch',seed:144,height:8}
stage(0,0,[pine,birch])
assert(squirrel.visible&&bird.visible)
tick(100)
assert.equal(calls.filter(c=>c.kind==='knock').length,1)
assert(bird.position.y>1.3&&bird.position.y<1.45)
f.player.copy(squirrel.position)
tick(34)
assert(squirrel.visible&&squirrel.position.y>.66)
assert(Math.hypot(pine.x-squirrel.position.x,pine.z-squirrel.position.z)<.23)
tick(75)
assert(!squirrel.visible)
assert.equal(calls.filter(c=>c.kind==='chatter').length,1)
f.shot=true;tick();f.shot=false;tick(14)
assert(bird.position.y>3)
tick(150)
assert(!bird.visible)
stage(3,0,[pine,birch])
f.chop=true;tick();f.chop=false
tick(35)
assert(bird.position.y>3&&calls.some(c=>c.kind==='chatter'))
day.env.setHour(0)
stage(0,0,[pine,birch]);tick(12)
assert(!bird.visible&&!squirrel.visible)
day.env.setHour(9)
day.env.setWeather('blizzard')
stage(0,0,[pine,birch]);tick(12)
assert(!bird.visible&&!squirrel.visible)
day.env.setWeather('clear')
stage(11,24,[{...pine,x:18.7,z:24.5}])
assert(fox.visible)
f.player.copy(fox.position);f.player.x-=2
tick(60)
assert(fox.position.distanceTo(f.player)>6)
assert(calls.some(c=>c.kind==='rustle'))
const a=day.wildlife.meadow={x:6,z:0,yaw:0,down:0,cleared:false}
day.body.minutes=1
stage(0,0)
assert(!crow.visible)
day.body.minutes=3
tick(150)
assert(crow.visible&&calls.some(c=>c.kind==='crow'))
assert.deepEqual(a,{x:6,z:0,yaw:0,down:0,cleared:false})
a.cleared=true
tick(16)
assert(crow.position.y>1.5)
tick(145)
assert(!crow.visible)
a.cleared=false;day.body.minutes=1080
stage(0,0)
assert(!crow.visible)
day.region='crossing';day.sampleAir()
stage(12.8,7.3,[{...pine,x:16,z:3}])
assert(fox.visible)
stage(-8,-.5,[{...birch,kind:'snag',x:-5.8,z:-3.7}])
assert(bird.visible)
stage(-20,2,[{...pine,x:-23,z:-1.3}])
assert(squirrel.visible)
console.log('Woodland motion, sheltering, alarms and scavenger cues passed')
