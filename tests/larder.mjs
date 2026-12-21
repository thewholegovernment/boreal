// Exercise dates, the two climates, delayed cues and the change of year
// without a display. The companion browser test walks through the menus.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export {Scene} from 'three'
    export {Day} from './src/survival/day'
    export {activities} from './src/survival/activities'
    export {cleanTrout,cookingOptions} from './src/survival/provisions'
    export {lifeLeft,stockReport} from './src/survival/larder'
    export {resources} from './src/survival/resources'
    export {lineChoices} from './src/survival/furwork'
    export {runs} from './src/survival/runs'
    export {emptyStock,foodDates,foodLife} from './src/survival/supplies'
    export {ignite,refuel} from './src/survival/sim'`},
  platform:'node',format:'esm',bundle:true,write:false
})
const {Day,Scene,activities,cleanTrout,cookingOptions,lifeLeft,stockReport,
  resources,lineChoices,runs,emptyStock,foodDates,foodLife,ignite,refuel}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const start=(temp=14)=>{
  const d=new Day()
  d.env.setWeather('clear')
  d.env.temperature=d.body.indoorTemp=temp
  d.body.rate=0
  return d
}
const rest=(d,n)=>assert(Math.abs(d.advance(0,'rest',n)-n)<1e-6)
const cook=(d,id)=>cookingOptions(d,d.fire).find(c=>c.id===id)
function finish(d,job){
  assert(!job.reason,job.reason)
  rest(d,job.minutes)
  job.effect()
  const after=JSON.stringify([d.stores.pack,foodDates(d.stores.pack)])
  job.effect()
  assert.equal(JSON.stringify([d.stores.pack,foodDates(d.stores.pack)]),after)
}
{
  const d=start(),s=d.stores
  const cache=emptyStock()
  d.camps.push({id:1,stock:cache,region:'home',ring:false})
  assert(s.addFood('berries',7,0))
  for(const stock of [s.chest,d.reach.fork,d.reach.landing,d.reach.winterPost,cache,s.larder])
    s.transfer('berries',1,true,stock)
  assert.equal(lifeLeft(d,s.pack,'berries'),2880)
  assert.equal(lifeLeft(d,s.larder,'berries'),7200)
  const t=stockReport(d,s.larder)
  assert.equal(t.ready,1)
  assert.equal(t.raw,0)
  assert.equal(t.soon.item,'berries')
  assert.equal(t.days,10/65)
  d.region='crossing'
  assert.equal(d.advance(0,'walk',105,undefined,true),105)
  rest(d,2880-105)
  for(const stock of [s.pack,s.chest,d.reach.fork,d.reach.landing,d.reach.winterPost,cache])assert.equal(stock.berries,0)
  assert.equal(s.larder.berries,1)
  assert.equal(d.spoiled,1)
  s.transfer('berries',1,false,s.larder)
  assert(Math.abs(lifeLeft(d,s.pack,'berries')-1728)<=1)
  rest(d,1730)
  assert.equal(s.pack.berries,0)
  assert.equal(s.pack.bread,2)
}
{
  const d=start(),s=d.stores
  s.addFood('hare',1,0)
  rest(d,1440-35)
  s.addFood('hare',1,d.body.minutes)
  ignite(d.fire);refuel(d.fire);refuel(d.fire)
  assert.match(cook(d,'smokeHare').reason,/spoil/)
  const old=cook(d,'roastHareMeat')
  assert(!old.reason)
  rest(d,36)
  old.effect()
  assert.equal(s.pack.hare,1)
  assert(!s.pack.roastHare)
  const fresh=cook(d,'smokeHare')
  d.fire.intensity=0
  fresh.effect()
  assert(!s.pack.driedHare&&s.pack.hare===1)
  d.fire.intensity=.8
  finish(d,cook(d,'smokeHare'))
  assert.equal(s.pack.driedHare,1)
  d.body.hunger=70
  activities(d,{}).meal('driedHare').effect()
  assert.equal(d.body.hunger,43)
  assert(!s.pack.driedHare&&!foodDates(s.pack).driedHare.length)
}
{
  // Cleaning a fish close to spoilage cannot grant a whole new day.
  const d=start(),s=d.stores
  assert(s.addFood('trout',1,0))
  rest(d,680)
  finish(d,cleanTrout(d))
  assert.equal(lifeLeft(d,s.pack,'dressed'),70)
  assert(s.addFood('mushrooms',3,d.body.minutes))
  rest(d,1000)
  s.addFood('mushrooms',4,d.body.minutes)
  ignite(d.fire);refuel(d.fire);refuel(d.fire)
  finish(d,cook(d,'dryMushrooms'))
  const dried=foodDates(s.pack).driedMushrooms
  assert.equal(dried.length,6)
  assert.equal(s.pack.mushrooms,1)
  assert(dried[2]<dried[3]&&dried[3]===d.body.minutes+foodLife.driedMushrooms)
  assert.equal(d.spoiled,1)
}
{
  const d=start(15),s=d.stores
  s.addFood('driedBerries',1,0)
  s.takeTrapKit()
  const work=id=>lineChoices(d,runs[0]).find(c=>c.id===id)
  finish(d,work('setBox'))
  finish(d,work('baitTrap'))
  assert(!s.pack.driedBerries&&!foodDates(s.pack).driedBerries.length)
  assert(d.line.sets[0].bait)
}
function held(temp,steps){
  const d=start(temp),s=d.stores
  s.addFood('raw',2,0)
  s.transfer('raw',1,true,s.larder)
  for(let j=0;j<steps;j++)rest(d,300/steps)
  return [s.pack,s.larder].map(stock=>s.remaining(stock,'raw',d.body.minutes))
}
assert(held(-12,1)[0]>held(14,1)[0]&&held(14,1)[0]>held(32,1)[0])
assert.deepEqual(held(-12,1),held(-12,3000))
assert.deepEqual(held(32,1),held(32,3000))
for(const hz of [15,30,60,120]){
  const d=start(14),s=d.stores
  s.addFood('mushrooms',1,0)
  d.env.speed=60
  for(let i=0;i<25*hz;i++)d.advance(1/hz,'idle')
  assert(!s.pack.mushrooms&&d.spoiled===1)
}
{
  const d=start(),s=d.stores
  const w=resources(new Scene(),()=>true,s.records,[
    ['berries',11,0,0,0],['mushrooms',22,3,0,0],['branches',77,0,2,0]
  ],()=>0,d.env)
  for(const site of w.sites)w.hit(site,0)
  w.restore()
  assert(w.sites.every(s=>s.disabled))
  d.env.seek(365);d.env.setHour(23.5)
  rest(d,60)
  w.advance(0)
  assert.equal(d.env.year,1766)
  assert(w.sites.every(s=>s.disabled))
  d.env.seek(247)
  w.advance(0)
  assert.deepEqual(w.sites.map(s=>s.disabled),[false,false,true])
}
{
  // Let the actual forecast drive the entire early-autumn to winter interval.
  // Only suppress personal needs to isolate shelf wear during the 88 days.
  const d=new Day(),s=d.stores
  d.body.rate=0
  for(const item of ['smoked','raw','driedHare','driedBerries','driedMushrooms']){
    assert(s.addFood(item,2,0))
    s.transfer(item,1,true,s.larder)
  }
  s.putBy('dried')
  rest(d,88*1440)
  assert.equal(d.env.day,335)
  assert(!s.pack.smoked&&!s.pack.driedHare&&!s.pack.dried&&!s.pack.raw)
  assert(!s.larder.raw)
  const report=stockReport(d,s.larder)
  assert.equal(report.ready,6)
  assert.equal(report.raw,0)
  console.log('Dec 1 after 88 days',report)
}
console.log('Perishable stacks, transfers, climate, mixed batches, yearly harvest and winter provisions passed')
