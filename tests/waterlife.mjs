import assert from 'node:assert/strict'
import {build} from 'esbuild'
const result=await build({
  stdin:{resolveDir:process.cwd(),contents:`
    export {bank as byHome} from './src/land'
    export {bank as upstream} from './src/crossing/land'
    export {Day} from "./src/survival/day"
    export {Group,Vector3} from "three"
    export {waterLife} from "./src/living/water"
    export {home,river} from './src/living/waterCourses'
  `},platform:'node',format:'esm',bundle:true,write:false
})
const {byHome,upstream,home,river,Day,Group,Vector3,waterLife}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
for(const [list,bank] of [[home,byHome],[river,upstream]])for(const [kind,x,z,w,d] of list){
  let worst=-Infinity
  for(let i=0;i<360;i++){
    const a=i*Math.PI/180
    for(const bias of [1,1.12])worst=Math.max(worst,bank(x+bias*w*Math.sin(a),z+bias*d*Math.cos(a)))
  }
  assert(worst<-.95,kind+" by "+[x,z]+" would run aground")
}

const day=new Day(),group=new Group(),update=waterLife(group)
day.env.seek(210)
day.env.setWeather('clear')
day.env.setHour(7)
const sounds=[]
const f={day,trees:[],height:()=>0,player:new Vector3(),dt:.05,speed:0,shot:false,casting:false,
  call:(kind,x,z,strength)=>sounds.push({kind,x,z,strength})}
const visible=(name)=>group.children.filter(a=>a.visible&&a.name===name)
function draw(t,reset=false){
  update({...f,t,reset})
  group.updateMatrixWorld()
  for(const mesh of group.children)if(mesh.visible){
    if(mesh.isInstancedMesh)assert(mesh.count<=mesh.instanceMatrix.count)
    mesh.traverse(a=>assert(a.matrixWorld.elements.every(Number.isFinite)))
  }
}

f.player.set(5.35,0,-17.4)
draw(0,true)
assert(visible('hen').length&&visible('drake').length)
f.speed=3
for(let i=1;i<=28;i++)draw(i*.05)
assert(visible('hen')[0].position.y>1.2)
assert(visible('drake')[0].position.y>2)
assert.equal(sounds.filter(s=>s.kind==='duck').length,1)
assert.equal(sounds.filter(s=>s.kind==='wings').length,1)
draw(9)
assert.equal(visible('hen').length,0)
day.region='crossing'
day.sampleAir()
f.speed=0
f.player.set(-23.6,0,-63)
draw(0,true)
assert.equal(visible('loon').length,2)
let diving=false,fish=false
for(let i=1;i<1400;i++){
  draw(i*.05)
  if(visible('loon').length<2)diving=true
  if(visible('trout').length)fish=true
}
assert(diving&&fish)
assert(sounds.some(s=>s.kind==='loon'))
day.fishing['fish-long-west']={attempts:4,returns:[45,65,76,80]}
for(let i=0;i<480;i++){
  draw(i*.05)
  assert.equal(visible('trout').length,0)
}
f.player.set(-14.78,0,50)
draw(0,true)
assert.equal(visible('beaver').length,1)
f.shot=true
draw(.5)
f.shot=false
for(let i=11;i<36;i++)draw(i*.05)
assert.equal(visible('beaver').length,0)
assert(sounds.some(s=>s.kind==='beaver'))
day.air.ice=.88
for(const [,x,z] of river){
  f.player.set(x,0,z)
  draw(5,true)
  assert(!group.children.some(a=>a.visible))
}
console.log(home.length+river.length,'water courses clear · takeoff, dive, breach, depleted pools, alarm and freeze passed')
