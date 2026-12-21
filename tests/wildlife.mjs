// Wildlife, sign and shot timing in isolation. The browser test uses
// actual animation cues, collision and the satchel.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export {Day} from './src/survival/day'
    export * from './src/survival/wildlife'
    export * from './src/survival/hunt'
    export {cookingOptions} from './src/survival/provisions'
  `},platform:'node',format:'esm',bundle:true,write:false
})
const {Day,advanceAnimal,alarm,validWildlife,hunting,routes,sight,recoverable,cookingOptions}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const clear=()=>true,flat=()=>0
const air={rain:0,snowfall:0,fog:0,wind:.4,windX:.4,windZ:0}
const first=routes[0],hare=routes[1]
assert.equal(new Set(routes.map(r=>r.range.id)).size,routes.length)
for(const r of routes){
  const a=r.birth(0),p=r.point(a.s)
  assert(a.tracks.length&&validWildlife({[r.range.id]:a}))
  assert(a.tracks.every((t,i,ts)=>!i||t.age<ts[i-1].age))
  assert.equal(a.x,p.x)
  assert.equal(a.z,p.z)
  const f=r.point(0)
  const wander=r.birth(0)
  for(let i=0;i<600;i++)advanceAnimal(r,wander,i*.04,air,.1,{x:99,z:102},0,true,clear)
  if(r!==first)assert(wander.distance>2)
  alarm(a,r.deer)
  const wall=(x,z)=>x>=p.x-1&&z>=p.z-2&&z<=p.z+2
  for(let i=0;i<180;i++){
    advanceAnimal(r,a,i*.015,air,1/30,{x:p.x+3,z:p.z},0,false,wall)
    assert(wall(a.x,a.z))
  }
  assert(a.tracks.some(t=>t.dash))
  assert(validWildlife({[r.range.id]:a}))
  // Once the disturbance is over, return via known clear turns.
  for(let i=0;i<6300;i++)advanceAnimal(r,a,3+i*.015,air,1/30,{x:103,z:103},0,true,clear)
  assert.equal(a.flight.length,0)
  assert(a.tracks.length<=14)
  assert(Number.isFinite(f.yaw))
}
function warned(hz,quiet,speed,windX){
  const a=first.birth(0)
  const player={x:a.x+7,z:a.z}
  let clock=0
  while(clock<3&&!a.flee){
    advanceAnimal(first,a,clock*.45,{...air,windX},1/hz,player,speed,quiet,clear)
    clock+=1/hz
  }
  return {a,clock}
}
for(const hz of [15,30,60,120]){
  assert(!warned(hz,true,.8,.5).a.flee)
  assert(warned(hz,false,4,.5).a.flee)
  assert(warned(hz,true,.8,-.65).a.flee)
  assert(Math.abs(warned(hz,false,4,.5).clock-warned(60,false,4,.5).clock)<.075)
}
for(const weather of [{rain:1},{snowfall:1},{}]){
  const a=first.birth(0),old=a.tracks.at(-1)
  advanceAnimal(first,a,30,{...air,...weather},1/30,{x:104,z:105},0,false,clear)
  assert.equal(a.tracks.includes(old),!Object.keys(weather).length)
}
const here={x:0,z:0},there={x:7,z:0}
assert(sight(here,there,clear,flat,true))
assert(!sight(here,there,x=>Math.abs(x-4)>.17,flat,true))
assert(!sight(here,there,clear,x=>Math.abs(x-4)<.3?2:0,false))
assert(!sight(here,{x:1,z:0},clear,flat,true))

function outing(r=first){
  const d=new Day()
  d.env.setWeather('clear');d.env.setHour(10)
  d.stores.takeHuntingKit()
  d.stores.loaded=true;d.stores.pack.shot--
  const origin=r.birth(0),p={x:origin.x+6,z:origin.z}
  let clip,report=0
  const h=hunting(d,p,{height:flat,turn(){},open:clear,start(req){clip=req},save(){report++},
    end(){h.stop()},notify(){},fall(){}})
  h.reset();h.toggle()
  const sites=[]
  h.find(sites)
  const site=sites.find(s=>s.kind==='animal'&&s.quarry===r)
  assert(site)
  h.begin(site)
  clip.onComplete();clip.onComplete()
  assert.equal(h.stage,'aim')
  return {d,h,p,a:d.wildlife[r.range.id],fire(){
    assert(h.fire())
    assert(d.stores.loaded)
    clip.onEvent({name:'pan-flash'})
    assert(d.stores.loaded)
    clip.onEvent({name:'muzzle-flash'})
    clip.onEvent({name:'muzzle-flash'})
    assert(!d.stores.loaded)
    assert.equal(report,1)
    h.stop()
  }}
}
{
  const {a,h,fire}=outing()
  h.update(.02,0,false)
  assert(!h.steady)
  fire()
  assert(a.flee>0&&a.down<0)
}
for(const r of [first,hare]){
  const {d,h,a,p,fire}=outing(r)
  for(let i=0;i<36;i++)h.update(1/30,0,false)
  assert(h.steady)
  fire()
  assert(recoverable(a,0)&&!recoverable(a,1080))
  Object.assign(p,{x:a.x+1,z:a.z})
  const sites=[]
  h.find(sites)
  const carcass=sites.find(s=>s.kind==='carcass')
  assert(carcass)
  const {pack}=d.stores
  pack.knife=0
  assert.match(h.choices(carcass)[0].reason,/knife/)
  pack.knife=1;pack.wood=18
  assert.match(h.choices(carcass)[0].reason,/room/)
  pack.wood=1
  const dress=h.choices(carcass)[0]
  assert(!dress.reason)
  dress.effect();dress.effect()
  assert(a.cleared)
  if(r.deer)assert(pack.hide===1&&pack.raw===5)
  else {
    assert(pack.hare===1&&pack.pelt===1)
    const cook=cookingOptions(d,{intensity:.6,fuel:70,embers:1}).find(c=>c.id==='roastHareMeat')
    assert(!cook.reason)
    cook.effect();cook.effect()
    assert(!pack.hare&&pack.roastHare===1)
  }
  p.x+=21
  d.body.minutes=1440
  h.update(.1,0,false)
  assert.equal(d.wildlife[r.range.id],a)
  assert.equal(a.tracks.length,0)
  d.body.minutes=r.deer?5760:2880
  h.update(.1,0,false)
  assert(d.wildlife[r.range.id].down<0)
}
console.log('Range traversal, alarm, wind, sign weathering, 15–120 Hz, obstruction, miss, shot, recovery and replenishment passed')
