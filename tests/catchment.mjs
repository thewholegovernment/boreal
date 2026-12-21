// Shared clock, upstream weather and survival. No scene or browser is needed.
import {strict as assert} from 'node:assert'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export {prepare,stage} from './src/crossing/build'
    export {Day} from './src/survival/day'
    export {stock,barter} from "./src/survival/barter"
    export {assessJourney} from './src/survival/journey'
    export {ignite,refuel} from './src/survival/sim'
    export {floodsAt} from './src/crossing/land'`},
  platform:'node',format:'esm',bundle:true,write:false
})
const {prepare,stage,Day,stock,barter,assessJourney,ignite,refuel,floodsAt}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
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
// Day nine, noon at the west sign. Even without an immediate warning,
// the last few minutes of the walk would have crossed the hunger limit.
{
  const d=new Day()
  d.region='crossing'
  d.env.seek(255)
  d.env.setHour(12)
  d.body.hunger=92.131
  for(const f of [d.body.camp,d.body.hearth,d.reach.fire])light(f)
  const before=structuredClone(d)
  assert.equal(d.body.danger,'')
  assert.deepEqual(assessJourney(d,105),{risks:['hunger'],lethal:false,injury:false})
  assert.deepEqual(structuredClone(d),before,'Reading the sign changed the world')
  near(d.advance(0,'walk',105,'return'),105)
  near(d.env.hour,13.75)
  assert.equal(d.body.danger,'Eat something')
  for(const f of [d.body.camp,d.body.hearth,d.reach.fire])assert(f.fuel<200)
  assert.equal(d.advance(0,'walk',10),0,'No lasting override')
  assert.equal(d.advance(0,'sleep',10,'return'),0,'Only on foot')
  d.region='home'
  assert.equal(d.advance(0,'walk',10,'return'),0,'Only homeward')
  d.body.eat(28)
  assert.deepEqual(assessJourney(d,105).risks,[])
}

// A longer walk and the effort of carrying more can turn a safe trip into
// a hazardous one. Thirst, cold and exhaustion all count before departure.
{
  const d=setup('crossing','clear')
  d.body.thirst=85
  const read=()=>assessJourney(d,Math.round(105/d.stores.slow)).risks
  assert.deepEqual(read(),[])
  d.stores.pack.wood+=8
  assert.deepEqual(read(),['thirst'])
  d.body.fatigue=93
  assert(read().includes('fatigue'))
}
{
  const d=setup('crossing','blizzard')
  d.env.temperature=-20
  d.body.wetness=80
  d.body.health=4
  assert.equal(d.body.danger,'')
  const result=assessJourney(d,105)
  assert(result.lethal&&result.injury&&result.risks.includes('warmth'))
  const elapsed=d.advance(0,'walk',105,'return')
  assert(elapsed>0&&elapsed<105)
  assert.equal(d.body.cause,'Hypothermia')
  assert.equal(d.body.health,0)
}
{
  const d=setup('crossing','clear')
  d.body.thirst=97
  const result=assessJourney(d,105)
  assert(result.injury&&!result.lethal)
  near(d.advance(0,'walk',105,'return'),105)
  assert(d.body.health>0&&d.body.health<95)
  assert.equal(d.body.danger,'Drink water')
}
console.log('Catchment passed: weather, exposure, time slicing, travel warnings and risky returns')

// Compare two travellers under the same weather front. Visiting the
// exposed route must never cool the other caches or change river stage.
function bivouac(x,z,step){
  const d=setup('crossing','overcast')
  d.observer={x,z}
  d.env.wind=.56
  d.env.temperature=2
  d.body.wetness=34
  for(let t=0;t<90;t+=step)near(d.advance(0,'rest',step),step)
  return d
}
{
  const high=bivouac(46,-12,90),low=bivouac(55,18,90),fork=bivouac(-11,1,90)
  assert(low.body.warmth>fork.body.warmth&&fork.body.warmth>high.body.warmth)
  assert(low.air.wind<fork.air.wind&&fork.air.wind<high.air.wind)
  assert(high.air.temperature<low.air.temperature)
  for(const d of [high,low]){
    near(d.upstream.wind,fork.upstream.wind)
    near(d.upstream.temperature,fork.upstream.temperature)
    near(d.reach.level,fork.reach.level)
  }
  near(high.body.warmth,bivouac(46,-12,1).body.warmth)
  console.log('90 min resting, initial wetness 34%, ambient 2 C',
    [high,fork,low].map(d=>({wind:d.air.windSpeed.toFixed(1),warmth:d.body.warmth.toFixed(1)})))
}

// Prebuilding scenery is a one-time operation independent of gameplay.
// A cancelled trip must neither start the work over nor expose a partial scene.
{
  let count=0
  function* build(){
    for(let i=0;i<8;i++){yield i/8;count++}
    return {complete:true}
  }
  const scene=prepare(stage(.25,.75,build()))
  scene.advance(.1)
  assert.equal(count,0)
  scene.advance(.5)
  assert.equal(count,4)
  scene.advance(.2)
  assert.equal(count,4)
  const ready=scene.finish()
  assert(ready.complete)
  assert.equal(count,8)
  scene.advance(1)
  assert.equal(scene.finish(),ready)
  assert.deepEqual(prepare(build()).finish(),ready)
}

{
  const day=new Day(),s=day.stores
  s.pack.leather=3
  const exchange=id=>barter(day).find(o=>o.id==='trade-'+id)
  const stale=exchange('leather')
  stale.effect()
  exchange('leather').effect()
  stale.effect()
  assert.equal(s.pack.leather,1)
  assert.equal(stock(day).shot,0)
  day.body.minutes+=200
  s.addFood('smoked',1,day.body.minutes)
  const bread=s.pack.bread
  exchange('smoked').effect()
  assert.equal(s.pack.smoked,0)
  assert.equal(s.pack.bread,bread+2)
  assert.equal(stock(day).bread,4)
  day.body.minutes+=9880
  assert.deepEqual(stock(day),{shot:12,bread:6,left:0})
}
