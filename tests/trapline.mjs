// The unloaded woods, an attended line and the working frame use one clock.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export {Day} from './src/survival/day'
    export {runs} from './src/survival/runs'
    export {routes,recoverable,hunting} from './src/survival/hunt'
    export {lineChoices,frameChoices} from './src/survival/furwork'
    export {validLine,keeps} from './src/survival/trapline'
  `},platform:'node',format:'esm',bundle:true,write:false
})
const {Day,runs,routes,recoverable,hunting,lineChoices,frameChoices,validLine,keeps}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))

const falls=runs.find(r=>r.id==='falls'),ridge=runs.find(r=>r.id==='overlook')
const bank=runs.find(r=>r.id==='scree')
function day(){
  const d=new Day()
  d.stores.takeTrapKit()
  d.env.setWeather('clear')
  d.env.setHour(7)
  d.env.temperature=15
  d.body.rate=0
  d.observer={x:0,z:1}
  for(const r of routes)if(!r.deer)d.wildlife[r.range.id]=r.birth(0)
  return d
}
const wait=(d,m)=>{assert(Math.abs(d.advance(0,'idle',m)-m)<.001);valid(d)}
const valid=d=>assert(validLine(d.line,d.body.minutes,d.wildlife))
function choice(d,id,r){
  const job=(r?lineChoices(d,r):frameChoices(d)).find(c=>c.id===id)
  assert(job,id+' should be offered')
  return job
}
function finish(d,id,r){
  const job=choice(d,id,r)
  assert(!job.reason,job.reason)
  job.effect()
  const after=JSON.stringify([d.line,d.stores.pack])
  job.effect()
  assert.equal(JSON.stringify([d.line,d.stores.pack]),after)
  valid(d)
}
assert.equal(runs.length,routes.filter(r=>!r.deer).length)
assert.equal(new Set(runs.map(s=>s.id)).size,runs.length)
for(const run of runs){
  const route=routes.find(r=>r.range.id===run.id)
  assert(route&&!route.deer&&route.range.region===run.region)
  let nearest=Infinity
  for(let i=0;i<route.length;i+=.1){
    const p=route.point(i)
    nearest=Math.min(nearest,Math.hypot(p.x-run.x,p.z-run.z))
  }
  assert(nearest<2,run.name+' is off the trail')
}
{
  const d=day()
  d.observer=falls
  const stale=choice(d,'setBox',falls)
  finish(d,'setSnare',falls)
  stale.effect()
  assert.equal(d.line.sets.length,1)
  assert.equal(d.stores.pack.boxTrap,1)
  wait(d,600)
  assert.equal(d.line.sets[0].effort,0,'Attending a run suppresses activity')
  d.inside=true
  wait(d,600)
  const s=d.line.sets[0],game=d.wildlife.falls
  assert(s.status==='caught'&&s.caught===game.down&&!recoverable(game,d.body.minutes))
  assert(game.cleared)
  assert.equal(s.noted,'set','The journal must wait for the player')
  const {pack}=d.stores
  pack.knife=0
  assert.match(choice(d,'takeCatch',falls).reason,/knife/)
  pack.knife=1;pack.wood=22
  assert.match(choice(d,'takeCatch',falls).reason,/room/)
  pack.wood=1
  const take=choice(d,'takeCatch',falls)
  finish(d,'takeCatch',falls)
  assert(pack.pelt===1&&pack.hare===1)
  finish(d,'resetTrap',falls)
  take.effect()
  assert.equal(pack.hare,1)
  wait(d,1440)
  assert.equal(s.status,'armed','The harvested range needs two days')
  wait(d,1900)
  assert.equal(s.status,'caught')
  assert(s.caught>=game.down+2*1440)
  const late=choice(d,'takeCatch',falls)
  wait(d,keeps)
  late.effect()
  assert.equal(s.status,'spent')
  assert.equal(pack.pelt,1)
  // A spent trap must remain loadable even if the hunting area is revisited.
  d.inside=false
  wait(d,2*1440)
  d.observer={x:-44,z:-48}
  hunting(d,d.observer,{open:()=>true}).update(1/60,0,false)
  assert(d.wildlife.falls.down<0,'A forgotten trap must not empty the range forever')
  assert.equal(s.status,'spent')
  valid(d)
  finish(d,'packTrap',falls)
  assert(!d.line.sets.length&&pack.snare===2)
}
{
  const d=day()
  const {pack}=d.stores
  finish(d,'setSnare',falls)
  finish(d,'setBox',bank)
  finish(d,'setSnare',ridge)
  assert.equal(pack.snare+pack.boxTrap,0)
  assert(d.stores.addFood('berries',1,d.body.minutes))
  const extra=choice(d,'baitTrap',bank)
  finish(d,'baitTrap',bank)
  extra.effect()
  assert(!pack.berries)
  wait(d,620)
  const box=d.line.sets.find(s=>s.run===bank.id)
  assert(box.status==='caught'&&!box.bait&&d.wildlife[bank.id].cleared)
  assert.equal(box.noted,'baited')
  d.region='crossing'
  finish(d,'takeCatch',bank)
  finish(d,'packTrap',bank)
  assert.equal(pack.boxTrap,1)
  assert.equal(d.line.sets.length,2)
}
{
  const d=day(),a=d.wildlife.falls
  finish(d,'setSnare',falls)
  a.down=0
  wait(d,600)
  assert(!a.cleared&&recoverable(a,600),'A gun harvest belongs to the hunter')
  assert.equal(d.line.sets[0].effort,0)
  a.cleared=true
  wait(d,600)
  assert.equal(d.line.sets[0].status,'armed')
}
function cure(weather,temperature,steps){
  const d=day()
  d.env.setWeather(weather);d.env.temperature=temperature
  d.stores.pack.hide++
  finish(d,'prepareHide')
  for(let i=0;i<steps;i++)wait(d,240/steps)
  return d.line.rack.dry
}
const clear=cure('clear',16,1)
assert(clear>.2&&clear<.4)
assert(Math.abs(cure('clear',16,480)-clear)<.00001)
assert(cure('downpour',14,1)<.01)
assert(cure('clear',-8,1)<clear*.6)
{
  const d=day(),{pack}=d.stores
  pack.hide=1;pack.pelt=1
  finish(d,'preparePelt')
  assert.match(choice(d,'finishHide').reason,/Drying/)
  d.region='crossing'
  wait(d,730)
  d.region='home'
  pack.wood=0
  assert.match(choice(d,'finishHide').reason,/firewood/)
  pack.wood=2
  finish(d,'finishHide')
  assert(!d.line.rack&&pack.wood===1&&pack.fur===1)
  assert(choice(d,'sewLining').reason)
  finish(d,'prepareHide')
  wait(d,1440)
  finish(d,'finishHide')
  assert(!pack.wood&&pack.leather===1)
  finish(d,'sewLining')
  assert(!pack.leather&&!pack.fur&&pack.lining===1)
}
function cold(lined){
  const d=day()
  d.body.rate=1
  d.stores.pack.lining=1
  if(lined)d.stores.equip('lining')
  d.body.insulation=d.stores.insulation
  d.env.setWeather('clear');d.env.temperature=-9
  d.advance(0,'idle',80)
  return d.body.warmth
}
assert(cold(true)>cold(false))
function rate(hz){
  const d=day()
  finish(d,'setSnare',falls)
  d.inside=true;d.env.speed=60
  for(let i=0;i<hz*13;i++)d.advance(1/hz,'idle')
  return d.line.sets[0].caught
}
assert(rate(15)>0)
assert.equal(rate(15),rate(60))
assert.equal(rate(30),rate(120))
console.log('Six runs, unattended catches, gun exclusion, recovery, bait, spoilage, curing, insulation and 15–120 Hz passed')
