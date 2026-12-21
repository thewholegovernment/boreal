// The browser test drives actual animation cues and input. Here vary light,
// weather, frame rate and elapsed survival time without a WebGL context.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export {offset} from './src/survival/camp'
    export {floor,waterY} from './src/crossing/land'
    export {Day} from './src/survival/day'
    export {castChoice,drift,fishingSites,fishingSession,pool,strikeWindow} from './src/survival/fishing'
    export {cleanTrout,cookingOptions} from './src/survival/provisions'
    export {activities} from './src/survival/activities'
    export {ignite,refuel} from './src/survival/sim'`},
  platform:'node',format:'esm',bundle:true,write:false
})
const {Day,offset,floor,waterY,castChoice,drift,fishingSites,fishingSession,pool,strikeWindow,
  cleanTrout,cookingOptions,activities,ignite,refuel}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))

const home=fishingSites('home'),river=fishingSites('crossing')
const bridge=home[0]
function morning(){
  const day=new Day()
  day.env.setWeather('clear')
  day.env.setHour(day.env.sunrise+1)
  day.env.temperature=14
  day.env.ice=0
  day.stores.transfer('rod',1,false)
  return day
}

for(const site of [...home,...river]){
  const day=morning()
  day.region=site.bank.region
  day.advance(0,'idle')
  assert.equal(castChoice(day,site).reason,undefined)
  const {minutes,bite}=drift(day,site)
  assert(bite&&pool(day,site).rising)
  day.air.ice=day.away?.57:.47
  assert.match(castChoice(day,site).reason,/icebound/)
  day.air.ice=0
  day.air.wind=.8
  assert(drift(day,site).minutes>minutes&&!drift(day,site).bite)
  day.air.wind=.1
  if(day.away){
    // The cork must land in open water even in a dry spell.
    const fly=offset(site.bank,-.2,2)
    assert(floor(fly.x,fly.z)<waterY(0),site.id+' cast onto the bank')
    day.reach.level=.98
    assert(pool(day,site).difficult)
    day.reach.level=.2
  }
  const size=day.away?4:3
  const record=day.fishing[site.id]={attempts:0,returns:[]}
  for(let i=0;i<size;i++){
    record.attempts++
    assert(!castChoice(day,site).reason)
    castChoice(day,site).effect()
    assert.equal(day.stores.pack.trout,i+1)
    assert.equal(pool(day,site).available,size-i-1)
  }
  assert.match(castChoice(day,site).reason,/pool rest/)
  castChoice(day,site).effect()
  assert.equal(day.stores.pack.trout,size)
  const next=fishingSites(day.region).find(s=>s.id!==site.id)
  assert.equal(pool(day,next).available,size)
  day.body.rate=0
  day.inside=!day.away
  day.advance(0,'sleep',record.returns[0]+1)
  assert.equal(pool(day,site).available,1)
  assert.equal(day.spoiled,size)
  assert.equal(day.stores.pack.trout,0)
  day.advance(0,'sleep',300)
  assert.equal(pool(day,site).available,2)
}

function session(hz,interrupt=false){
  const day=morning(),plan=drift(day,bridge)
  let current,notice,saved=0
  const line=fishingSession(day,{
    start:req=>current=req,save:()=>saved++,land:()=>assert.fail('Unhooked fish'),
    end:reason=>{notice=reason;line.stop()}
  })
  line.begin(bridge)
  assert.equal(current.action,'fish-cast')
  assert.equal(day.fishing[bridge.id],undefined)
  current.onEvent({name:'splash'})
  assert.equal(saved,1)
  current.onComplete()
  assert.equal(current.action,'fish-watch')
  assert(!line.strike())
  if(interrupt)day.body.thirst=94.95
  for(let i=0;i<10*hz&&line.stage==='wait';i++)line.step(1/hz)
  const minutes=day.body.minutes
  if(interrupt){
    assert.equal(line.stage,'idle')
    assert.equal(notice,'Drink water')
    assert(minutes<plan.minutes)
  }else{
    assert.equal(line.stage,'bite')
    assert(Math.abs(minutes-plan.minutes)<1e-6)
    day.env.speed=3
    line.step(strikeWindow-.01)
    assert.equal(line.stage,'bite')
    line.step(.02)
    assert.equal(line.stage,'idle')
    assert.match(notice,/got away/)
  }
  assert.equal(day.fishing[bridge.id].attempts,1)
  assert.equal(pool(day,bridge).available,3)
  return minutes
}
for(const hz of [15,30,60,120]){
  assert(Math.abs(session(hz)-session(30))<1e-6)
  session(hz,true)
}

const day=morning(),s=day.stores
s.transfer('rod',1,true)
assert.match(castChoice(day,bridge).reason,/cabin chest/)
s.transfer('rod',1,false)
s.pack.wood=15
assert.match(castChoice(day,bridge).reason,/Make room/)
s.pack.wood=2
assert(s.addFish('trout',4,0))
const cook=id=>cookingOptions(day,day.fire).find(c=>c.id===id)
function finish(work){
  assert(!work.reason,work.reason)
  const n=day.advance(0,'idle',work.minutes)
  assert.equal(n,work.minutes)
  work.effect()
}
s.transfer('knife',1,true)
assert.match(cleanTrout(day).reason,/knife/)
s.transfer('knife',1,false)
for(let i=0;i<4;i++)finish(cleanTrout(day))
assert.equal(s.pack.trout,0)
assert.equal(s.pack.dressed,4)
assert(!cook('roast')||cook('roast').reason)
ignite(day.fire)
assert.match(cook('smoke').reason,/firewood/)
refuel(day.fire)
refuel(day.fire)
finish(cook('smoke'))
assert.equal(s.pack.smoked,3)
assert.equal(s.remaining(s.pack,'smoked',day.body.minutes),12*1440)
assert.equal(s.pack.dressed,1)
day.inside=true
assert(!cook('smoke'))
ignite(day.fire)
finish(cook('roast'))
assert.equal(s.pack.dressed,0)
assert.equal(s.pack.roastTrout,1)
const work=activities(day,{})
day.body.hunger=90
day.body.thirst=40
for(const item of ['roastTrout','smoked'])work.meal(item).effect()
assert.equal(day.body.hunger,14)
assert.equal(day.body.thirst,38)
assert.equal(s.pack.smoked,2)
assert.equal(s.pack.roastTrout,0)
assert(s.addFish('trout',1,day.body.minutes))
day.body.rate=0
day.advance(0,'sleep',718)
assert.match(cleanTrout(day).reason,/spoiling/)
day.advance(0,'walk',3,undefined,true)
assert.equal(s.pack.trout,0)
assert.equal(s.pack.smoked,2)
console.log(home.length+river.length,'pools, pressure and recovery, danger, 15–120 Hz drift and strike timing, cook, smoke, eat and spoil passed')
