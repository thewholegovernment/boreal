// The clock is the only driver. A sleeping observer at home can come back
// to different conditions upstream without ever allocating the river scene.
import {strict as assert} from 'node:assert'
import {build} from 'esbuild'

const {outputFiles}=await build({stdin:{resolveDir:process.cwd(),contents:`
  export {Day} from './src/survival/day'
  export {Scene} from 'three'
  export {resources} from './src/survival/resources'
  export {activities} from './src/survival/activities'
  export {validChanges} from './src/changing/history'
`},bundle:true,platform:'node',format:'esm',write:false})
const {Day,Scene,resources,activities,validChanges}=await import(
  'data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))

function dry(){
  const d=new Day(),e=d.env
  d.inside=true;d.body.rate=0
  e.automatic=false;e.seek(196);e.setHour(6);e.setWeather('clear');e.temperature=18
  return d
}
function wait(d,m,work='rest'){
  assert.equal(d.advance(0,work,m),m)
  assert(validChanges(d.changes,d.body.minutes,d.stores.records))
}
const d=dry(),home=d.changes.home
d.env.setWeather('storm')
d.env.speed=0
d.advance(300,'idle')
assert.deepEqual(d.changes,dry().changes)
wait(d,15)
assert.equal(home.gale,null)
d.env.setWeather('clear')
wait(d,120)
assert.equal(home.stress,0)
assert.equal(d.changes.banks.left,0)
d.env.bearing=97;d.env.setWeather('storm')
wait(d,180,'sleep')
assert(home.gale&&home.gale.bearing===97)
assert(home.pools>.99&&home.soak>.8)
const gale=home.gale
wait(d,90)
assert.equal(home.gale,gale)
assert.notEqual(d.changes.crossing.gale.seed,gale.seed)
assert(d.changes.banks.crest>.85)
d.env.setWeather('partly')
wait(d,60)
assert(home.pools>.8&&home.pools<1)
assert.equal(d.changes.banks.left,0)
wait(d,420)
assert(d.changes.banks.left>0)
assert.equal(d.changes.home.gale,gale)
wait(d,1440*10)
assert.deepEqual(d.changes.home,dry().changes.home)

function replay(hz){
  const d=dry()
  d.env.setWeather('storm')
  d.env.speed=6
  const tick=seconds=>{
    if(!hz)wait(d,6*seconds)
    else for(let i=0;i<seconds*hz;i++)d.advance(1/hz,'idle')
  }
  tick(30)
  d.env.setWeather('clear')
  tick(80)
  return d.changes
}
for(const hz of [15,30,60]){
  const a=replay(0),b=replay(hz)
  assert(Math.abs(a.banks.peak-b.banks.peak)<1e-10)
  a.banks.peak=b.banks.peak
  assert.deepEqual(a,b)
}

// A patch holds the first crop all season. Once picked it can fruit one
// more time, only in a qualifying window. Stream it out and back twice.
for(const streamed of [false,true]){
  const day=dry()
  const rows=[['mushrooms',15,1,1,0],['mushrooms',16,0,0,0]]
  const w=resources(new Scene(),()=>true,day.stores.records,rows,()=>0,day.env,
    {day,region:streamed?'crossing':'home'},streamed?4:0)
  const tools=activities(day,{harvest:s=>w.hit(s,0)})
  const returnTrip=()=>{
    if(streamed){w.replace([]);w.replace(rows)}
    else w.restore()
  }
  const pick=site=>tools.choices(site)[0]
  const before=day.stores.pack.mushrooms
  assert.equal(pick(w.sites[0]).cue,'pluck')
  pick(w.sites[0]).effect()
  pick(w.sites[1]).effect()
  assert.equal(day.stores.pack.mushrooms,before+4)
  day.env.setWeather('storm')
  wait(day,190)
  day.env.setWeather('clear')
  wait(day,1200)
  returnTrip()
  assert(w.sites.slice(0,2).every(s=>s.disabled))
  wait(day,1440*7)
  day.env.setWeather('downpour')
  wait(day,200)
  day.env.setWeather('clear')
  returnTrip()
  assert(w.sites.slice(0,2).every(s=>s.disabled))
  wait(day,1200)
  w.advance(0)
  assert(w.sites.slice(0,2).every(s=>s.afterRain&&!s.disabled))
  const later=day.stores.pack.mushrooms
  const old=pick(w.sites[1])
  returnTrip()
  if(streamed){
    old.effect()
    assert.equal(day.stores.pack.mushrooms,later,'Retired sites cannot award a crop')
  }
  const one=pick(w.sites[0])
  assert.equal(one.name,'Gather new growth')
  one.effect();one.effect()
  assert.equal(day.stores.pack.mushrooms,later+1)
  returnTrip()
  assert(w.sites[0].disabled&&!w.sites[1].disabled)
  wait(day,1440*5)
  w.advance(0)
  assert(w.sites.slice(0,2).every(s=>s.disabled))
  day.env.seek(365);day.env.setHour(23.75)
  wait(day,30)
  assert.deepEqual(day.changes.picked,{})
  assert.deepEqual(day.stores.records,{})
  assert.equal(day.env.day,1)
  day.env.seek(196)
  w.advance(0)
  assert(w.sites.slice(0,2).every(s=>!s.disabled&&!s.afterRain))
}

const year=dry()
year.env.automatic=true
year.env.seek(1);year.env.setHour(0)
const counts={home:new Set(),crossing:new Set(),rain:new Set(),banks:new Set()}
for(let n=0;n<365;n++){
  // Restore personal comfort before long periods of unattended weather.
  year.body.warmth=100
  for(let h=0;h<24;h++){
    year.body.warmth=100
    wait(year,60)
    const {home,crossing,banks}=year.changes
    if(home.gale)counts.home.add(home.gale.at)
    if(crossing.gale)counts.crossing.add(crossing.gale.at)
    if(home.flush)counts.rain.add(home.flush)
    if(banks.left)counts.banks.add(banks.left)
  }
}
console.log('Automatic calendar events',Object.fromEntries(Object.entries(counts).map(([k,v])=>[k,v.size])))
for(const s of Object.values(counts))assert(s.size>0&&s.size<100)
console.log('Storm exposure, drying, recession, secondary harvest, annual reset and clock agreement passed')
