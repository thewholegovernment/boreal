// Exercise the same calendar and thermal model as the live camps without
// building either scene. All measurements are simulated minutes or points.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export {Day} from './src/survival/day'
    export {assessJourney} from './src/survival/journey'
    export {emptyStock} from './src/survival/supplies'
    export {canvasExposure,ignite,refuel} from './src/survival/sim'`},
  platform:'node',format:'esm',bundle:true,write:false
})
const {Day,assessJourney,emptyStock,canvasExposure,ignite,refuel}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
function ring(day,region=day.region){
  const site={region,id:day.camps.length+1,x:0,z:0,yaw:0,bed:false,cover:false,
    ring:true,fire:{fuel:0,intensity:0,embers:0},stock:emptyStock()}
  day.camps.push(site)
  return site
}
function light(f,n=2){
  assert(ignite(f))
  for(let i=0;i<n;i++)assert(refuel(f))
}
function overnight({temperature=8,bed=true,cover=false,yaw=Math.PI,windbreak=0,inside=false,logs=0}={}){
  const d=new Day()
  d.env.seek(365)
  d.env.setHour(22)
  d.env.setWeather(temperature<0?'blizzard':'downpour')
  d.env.bearing=0 // Wind blows toward -Z.
  d.env.temperature=temperature
  d.body.fatigue=88
  d.body.indoorTemp=temperature+3
  d.inside=inside
  d.fireDistance=1.95
  if(!inside){
    d.region='crossing'
    d.nearCamp=Object.assign(ring(d),{bed,cover,yaw})
    d.sheltered=cover
    d.windbreak=windbreak
    d.inBedroll=bed
  }
  if(logs)light(d.fire,logs)
  const minutes=d.advance(0,'sleep',480)
  if(minutes===480){
    assert.equal(d.env.year,1766)
    assert.equal(d.env.day,1)
    assert(Math.abs(d.env.hour-6)<1e-6)
  }else assert.equal(d.body.danger,'Seek warmth')
  return d.body
}

// Wet wool still insulates a little. Wind shelter reduces chill, canvas
// keeps out rain, and the cabin offers the most restful night.
{
  const bare=overnight({bed:false}),roll=overnight(),lee=overnight({windbreak:1})
  const headwind=overnight({cover:true,yaw:0}),fly=overnight({cover:true})
  const room=overnight({inside:true})
  assert(bare.minutes<roll.minutes&&roll.minutes<lee.minutes&&lee.minutes===480)
  assert(roll.wetness>60&&fly.wetness===0)
  assert.equal(headwind.minutes,480)
  assert.equal(fly.minutes,480)
  assert(lee.warmth<headwind.warmth&&headwind.warmth<fly.warmth&&fly.warmth<room.warmth)
  assert(lee.fatigue>fly.fatigue&&fly.fatigue>room.fatigue)
  assert.equal(room.minutes,480)
  console.log('8°C downpour, minutes slept (bedroll, canvas, cabin)',roll.minutes,fly.minutes,room.minutes)
}
{
  const cold={temperature:-10,cover:true}
  const facing=overnight({...cold,yaw:0}),sheltered=overnight(cold),heated=overnight({...cold,logs:5})
  const room=overnight({...cold,inside:true,logs:5})
  assert(facing.minutes<480&&sheltered.minutes===480)
  assert(heated.warmth>sheltered.warmth&&heated.fatigue<sheltered.fatigue)
  assert(room.warmth>heated.warmth&&room.fatigue<heated.fatigue)
  const e=new Day().env
  e.bearing=90 // Wind blows toward +X.
  assert(canvasExposure(Math.PI/2,e)<canvasExposure(-Math.PI/2,e))
}

// Dawn in the higher watershed can be wet while the home ring is dry.
// Both burn once per elapsed minute regardless of which one is visible.
{
  const d=new Day()
  const home=ring(d),away=ring(d,'crossing')
  for(const f of [home.fire,away.fire,d.body.camp])light(f)
  d.env.seek(152)
  d.env.setHour(13)
  d.env.speed=0
  d.nearCamp=home
  assert.equal(d.fire,home.fire)
  const frozen=structuredClone(d.camps)
  assert.equal(d.advance(10,'idle'),0)
  assert.deepEqual(d.camps,frozen)
  const before=structuredClone(d)
  assessJourney(d,105)
  assert.deepEqual(structuredClone(d),before)
  d.nearCamp=undefined
  d.advance(0,'walk',30)
  assert.deepEqual(home.fire,d.body.camp)
  assert(away.fire.fuel<home.fire.fuel)
  d.region='crossing'
  d.nearCamp=away
  assert.equal(d.fire,away.fire)
  d.advance(0,'idle',360)
  assert(!home.fire.fuel&&!away.fire.fuel&&!home.fire.embers&&!away.fire.embers)
}

// Fires cannot be borrowed across camps or regions. Emergency cooking,
// boiling and warming work at a field ring while unrelated danger interrupts.
{
  const d=new Day()
  d.nearCamp=ring(d)
  const camp=d.nearCamp
  d.fireDistance=1
  light(d.body.camp)
  d.body.hunger=100
  assert.equal(d.advance(0,'idle',15,'cook'),0)
  light(camp.fire)
  assert.equal(d.advance(0,'idle',15,'cook'),15)
  d.body.eat(52)
  d.body.thirst=97
  assert.equal(d.advance(0,'idle',10,'boil'),10)
  d.body.warmth=10
  assert.equal(d.advance(0,'warm',20),0)
  d.drink(true)
  assert.equal(d.advance(0,'warm',20),20)
  assert(d.body.warmth>50)
  d.inside=true
  assert.equal(d.fire,d.body.hearth)
  d.inside=false
  d.region='crossing'
  assert.equal(d.fire,d.reach.fire)
}

console.log('Camp weather passed: wind, wool, canvas, sleep interruption, regional fire clocks and remedies')
