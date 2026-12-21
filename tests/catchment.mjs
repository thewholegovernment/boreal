// Shared clock, upstream weather and survival. No scene or browser is needed.
import {strict as assert} from 'node:assert'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export {Day} from './src/survival/day'
    export {ignite,refuel} from './src/survival/sim'
    export {floodsAt} from './src/crossing/land'`},
  platform:'node',format:'esm',bundle:true,write:false
})
const {Day,ignite,refuel,floodsAt}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const near=(a,b,tolerance=1e-7)=>assert(Math.abs(a-b)<tolerance,a+' differs from '+b)
function setup(region='crossing',weather='downpour'){
  const day=new Day()
  day.region=region
  day.env.setWeather(weather)
  day.env.temperature=9
  day.env.snow=0
  return day
}
function light(fire){
  assert(ignite(fire))
  assert(refuel(fire))
  assert(refuel(fire))
}

// Closing and reopening should lag the front in both locations. A single
// accelerated journey and repeated short steps must leave the same river.
function flood(region,slice){
  const d=setup(region)
  light(d.reach.fire)
  light(d.body.hearth)
  d.env.setHour(23.5)
  const advance=minutes=>{
    for(let t=0;t<minutes;t+=slice)near(d.advance(0,'idle',Math.min(slice,minutes-t)),Math.min(slice,minutes-t))
    near(d.env.hour,d.upstream.hour)
    assert.equal(d.env.day,d.upstream.day)
    return d.reach.level
  }
  const start=d.reach.level
  const rising=advance(15),peak=advance(60)
  assert(start<rising&&rising<floodsAt&&peak>floodsAt&&peak<=1)
  assert.equal(d.env.day,248)
  const fuel=d.reach.fire.fuel
  assert(fuel>0&&fuel<d.body.hearth.fuel)
  d.env.setWeather('clear')
  const falling=advance(20),low=advance(240)
  assert(peak>falling&&falling>floodsAt&&low<floodsAt&&low>=0)
  assert(!d.reach.fire.fuel&&!d.body.hearth.fuel)
  near(d.body.minutes,335)
  return {rising,peak,falling,low,fuel,room:d.body.indoorTemp}
}
const baseline=flood('crossing',60)
for(const [region,slice] of [['home',60],['home',1],['crossing',.25]]){
  const result=flood(region,slice)
  for(const key of ['rising','peak','falling','low'])near(result[key],baseline[key])
  near(result.fuel,baseline.fuel,.2)
  near(result.room,baseline.room,.15)
}

// The automatic front on June 1 reaches the upper river before the cabin.
// Two observers should see the same catchment and different personal exposure.
{
  const home=new Day(),upstream=new Day()
  upstream.region='crossing'
  for(const d of [home,upstream]){
    d.env.seek(152)
    d.env.setHour(13)
    near(d.advance(0,'idle',30),30)
  }
  assert(upstream.air.rain>home.air.rain)
  assert(upstream.body.wetness>home.body.wetness)
  near(home.body.indoorTemp,upstream.body.indoorTemp)
  near(home.reach.level,upstream.reach.level)
}

// The same thaw produces runoff even with no precipitation. Frozen snow
// in a cold catchment cannot raise the water level on its own.
{
  const melt=setup('home','clear'),frozen=setup('home','clear')
  frozen.env.temperature=-6
  for(const d of [melt,frozen]){
    d.env.snow=1
    d.advance(0,'idle',120)
  }
  assert(melt.reach.level>floodsAt&&frozen.reach.level<floodsAt)
}

{
  const open=setup(),dry=setup(),warm=setup()
  dry.sheltered=warm.sheltered=true
  warm.fireDistance=1
  light(warm.fire)
  assert.equal(warm.fire,warm.reach.fire)
  assert.equal(warm.body.camp.fuel,0)
  for(const d of [open,dry,warm]){
    d.body.wetness=55
    near(d.advance(0,'rest',60),60)
  }
  assert(open.body.wetness>55&&dry.body.wetness<55&&warm.body.wetness<dry.body.wetness)
  assert(open.body.warmth<dry.body.warmth&&dry.body.warmth<warm.body.warmth)
}

function wade(depth,hz){
  const d=setup('crossing','clear')
  d.wading=depth
  for(let i=0;i<hz*4;i++)d.advance(1/hz,'walk')
  return d.body.wetness
}
const shallow=wade(.1,30),deep=wade(.4,30)
assert.equal(wade(0,30),0)
assert(shallow>0&&deep>shallow)
near(wade(.4,15),wade(.4,120))

// Critical thirst interrupts a long walk. Only the elapsed portion of the
// route should affect time, runoff and both local and distant fires.
{
  const d=setup(),reference=setup()
  d.body.thirst=94
  for(const day of [d,reference]){
    light(day.body.hearth)
    light(day.reach.fire)
  }
  const elapsed=d.advance(0,'walk',90)
  assert(elapsed>0&&elapsed<90&&d.body.thirst>=95&&!d.body.cause)
  assert.equal(d.advance(0,'walk',90),0)
  assert.equal(d.env.speed,.45)
  assert.equal(d.air.speed,d.env.speed)
  near(reference.advance(0,'walk',elapsed),elapsed)
  near(d.body.minutes,elapsed)
  near(d.env.hour,reference.env.hour)
  near(d.reach.level,reference.reach.level)
  near(d.body.hearth.fuel,reference.body.hearth.fuel)
  near(d.reach.fire.fuel,reference.reach.fire.fuel)
}
console.log('Catchment passed: local and distant runoff, thaw, shelter, wading, time slicing and interrupted travel')
