// Upper bounds assume a player who finds every new fall. The cabin-only
// case gets no such credit, even if the player sleeps through a blizzard.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export {Scene} from 'three'
    export {Day} from './src/survival/day'
    export {activities} from './src/survival/activities'
    export {homeHarvests} from './src/survival/homeHarvests'
    export {windfallSites} from './src/survival/windfallSites'
    export {newWoodland,validWoodland} from './src/survival/woodland'
    export {resources} from './src/survival/resources'
    export {ignite,refuel} from './src/survival/sim'`},
  platform:'node',format:'esm',bundle:true,write:false
})
const {Scene,Day,activities,homeHarvests,windfallSites,newWoodland,validWoodland,resources,ignite,refuel}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const day=1440
function start(weather,temp=12){
  const d=new Day()
  // Only the isolated long waits suspend personal needs.
  d.body.rate=0
  if(weather){d.env.setWeather(weather);d.env.temperature=temp}
  return d
}
const wait=(d,m)=>assert.equal(d.advance(0,'rest',m),m)
const home=windfallSites.filter(s=>s.region==='home')
const upper=windfallSites.filter(s=>s.region==='crossing')
const radius=p=>Math.hypot(p.x+4.17,p.z-.05)
const buildWoods=d=>resources(new Scene(),()=>true,d.stores.records,homeHarvests,()=>0,d.env,{day:d,region:'home'})
assert.equal(new Set(windfallSites.map(s=>s.id)).size,windfallSites.length)
assert(home.every(s=>radius(s)>=35))
assert(home.filter(s=>radius(s)>50).length>home.length*.7)
const count=(d,map=home)=>map.filter(s=>d.woodland.falls[s.id]?.stage==='fallen').length

// A v7 tree pointing into a clearing blocks a new default placement.
const remains={'tree-58':4,'tree-58-yaw':Math.PI/2,'tree-58-side':1,'tree-58-a':1}
assert(!newWoodland(remains).falls[2001])
assert(newWoodland({...remains,'tree-58-b':1}).falls[2001])

// At a new fire indoors, four billets really do cover an eight-hour night.
function burn(n){
  const d=new Day()
  d.inside=true
  assert(ignite(d.fire))
  for(let i=0;i<n;i++)assert(refuel(d.fire))
  while(d.fire.fuel)assert.equal(d.advance(0,'sleep',1),1)
  return d.body.minutes
}
const fire=Array.from({length:5},(_,i)=>burn(i))
console.log('Hearth minutes after kindling plus 0–4 billets',fire)
assert(fire[3]<480&&fire[4]>=480&&fire[4]<540)

{
  const d=start('blizzard',-14),w=buildWoods(d),s=d.stores
  const actions=activities(d,{harvest:site=>w.hit(site,0)})
  const get=id=>w.sites.find(site=>site.id===id)
  const how=(site,id)=>actions.choices(site).find(c=>c.id===id)
  const top=get('fall-2001'),log=get('fall-2001-log')
  assert(!top.disabled&&log.disabled)
  s.transfer('hatchet',1,true)
  assert.match(how(top,'limb').reason,/hatchet/)
  s.transfer('hatchet',1,false)
  const trim=how(top,'limb')
  trim.effect()
  assert(top.disabled&&!log.disabled)
  assert.match(trim.effect(),/already/)
  s.pack.wood=9
  assert.match(how(log,'hew').reason,/room/)
  s.pack.wood=2
  const cut=how(log,'hew')
  cut.effect()
  assert.equal(s.pack.wood,9)
  assert(log.disabled&&top.disabled)
  s.transfer('wood',7,true)
  assert.match(cut.effect(),/unavailable/)
  assert.equal(s.pack.wood,2)
  s.transfer('wood',7,false)
  const other=get('fall-2002')
  w.hit(other,0)
  for(const id of ['branches-4','branches-79','branches-100'])w.hit(get(id),0)
  for(let i=0;i<4;i++){w.hit(get('tree-0'),0);w.advance(2)}
  w.hit(get('tree-0-a'),0)
  const trees=()=>Object.entries(s.records).filter(([id])=>id.startsWith('tree-'))
  const before=trees()
  d.env.seek(365)
  d.inside=true
  wait(d,44*day)
  w.advance(0)
  assert(top.disabled&&log.disabled)
  assert(get('branches-4').disabled&&get('branches-79').disabled)
  assert(!get('branches-100').disabled)
  assert.equal(count(d),12)
  assert.equal(count(d,upper),2)
  wait(d,60*day)
  w.restore()
  assert(!get('fall-2002-log').disabled)
  assert(!get('branches-4').disabled)
  assert.deepEqual(trees(),before)
  assert(get('tree-0-a').disabled&&!get('tree-0-b').disabled)
  assert.equal(s.pack.wood,9)
  assert.equal(s.pile,3)
  assert.equal(s.chest.wood,3)
}

{
  // The forest has no stored avalanche of falls once it fills up.
  const d=start('blizzard',-14)
  wait(d,60*day)
  assert.equal(count(d),12)
  for(const f of Object.values(d.woodland.falls))Object.assign(f,{stage:'spent',at:d.body.minutes})
  wait(d,6*60)
  assert(count(d)<=1)
  // Leave only one remote opening. Nothing may appear over a camp,
  // dropped load or the player's feet, or be created by a clock edit.
  const target=home[17]
  delete d.woodland.falls[target.id]
  for(const p of home)if(p!==target)d.woodland.falls[p.id]={stage:'spent',at:d.body.minutes}
  d.observer=target
  d.env.seek(1)
  d.env.speed=0
  d.advance(100,'idle')
  assert.equal(count(d),0)
  wait(d,day)
  assert.equal(count(d),0)
  d.observer=undefined
  d.camps.push({...target,stock:new Day().stores.larder,ring:false})
  wait(d,day)
  assert.equal(count(d),0)
  d.camps.length=0
  d.drops.push({...target,item:'wood',count:2})
  wait(d,day)
  assert.equal(count(d),0)
  d.drops.length=0
  d.region='crossing'
  wait(d,day)
  assert.equal(count(d),1)
  assert.equal(d.woodland.falls[target.id].stage,'fallen')
}

function replay(hz){
  const d=start('blizzard',-15)
  d.env.speed=60
  for(let i=0;i<48*hz;i++)d.advance(1/hz,'idle')
  return d.woodland
}
for(const hz of [30,60,120])assert.deepEqual(replay(hz),replay(15))
{
  const calm=start('clear',16),storm=start('storm')
  wait(calm,4*day);wait(storm,4*day)
  assert(count(storm)>count(calm)&&count(storm)<=11)
  const fast=start('blizzard',-15)
  wait(fast,2*day)
  assert.deepEqual(replay(60),fast.woodland)
}

// Harvest all sound tops as soon as they appear, even on the far
// side of the map. Exclude the first five on the ground from renewal.
function harvestYear(){
  const d=start()
  const {records}=d.stores
  for(const [k,id] of homeHarvests)if(k==='branches')records[k+'-'+id]=1
  d.woodland=newWoodland(records)
  const logbook=new Map()
  const tally=[]
  for(let n=0;n<=365;n++){
    let found=0,close=0
    for(const p of home){
      const f=d.woodland.falls[p.id]
      if(f?.stage!=='fallen')continue
      const last=logbook.get(p.id)
      if(last!==undefined)assert(f.at-last>=52*day)
      logbook.set(p.id,d.body.minutes)
      f.stage='spent'
      f.at=d.body.minutes
      found++
      if(radius(p)<=50)close++
    }
    if(n)tally.push({found,close})
    assert(validWoodland(d.woodland,d.body.minutes,records))
    if(n<365)wait(d,day)
  }
  const total=span=>span.reduce((s,v)=>s+v.found,0)
  const winter=total(tally.slice(88,178)),annual=total(tally)
  console.log('New logs in the cabin region, assuming immediate collection',{winter,annual,
    within50:tally.reduce((s,v)=>s+v.close,0),uniqueSites:logbook.size})
  assert(winter>=55&&winter<=90)
  assert(annual>=165&&annual<=230)
  assert(logbook.size>home.length*.9)
  assert(tally.every(v=>v.found<=2))
  return winter*7
}
const winterBillets=harvestYear()
console.log('Woodland scarcity, site clearance, permanent stumps, clocks, supply ceilings and clean harvests passed')

// Independent demand trial. Supply meals, drinks and fuel as required to
// measure wood used by two routines with the ordinary wool coat. Run the
// actual weather, hunger, exposure, indoor temperature and burn curves.
function winterUse(threshold,nightLoad){
  const d=new Day(),b=d.body
  d.env.seek(335)
  d.env.setHour(6)
  b.indoorTemp=d.env.temperature+3
  let billets=0
  function feed(){
    if(b.hunger>38)b.eat(36,-4)
    if(b.thirst>44)b.eat(0,44)
  }
  function light(n){
    if(!d.fire.fuel&&!d.fire.embers)assert(ignite(d.fire))
    for(let i=0;i<n;i++)if(refuel(d.fire))billets++
  }
  for(let i=0;i<90;i++){
    for(let j=0;j<64;j++){
      d.inside=d.env.hour<9||d.env.hour>=15||b.warmth<35
      d.fireDistance=d.inside?1.65:Infinity
      feed()
      if(d.inside&&b.warmth<threshold&&d.fire.fuel<10)light(1)
      assert.equal(d.advance(0,d.inside?'idle':'walk',15),15)
    }
    d.inside=true
    d.fireDistance=Math.hypot(.56+2.8,-2.12+.2)
    light(nightLoad)
    feed()
    assert.equal(d.advance(0,'sleep',480),480)
  }
  assert(!b.cause)
  return billets
}
const modest=winterUse(45,3),comfortable=winterUse(55,4)
console.log('Hearth billets over 90 winter days',{modest,comfortable})
assert(modest>winterBillets&&comfortable>modest)
