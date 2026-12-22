import assert from 'node:assert/strict'
import {build} from 'esbuild'
const {outputFiles}=await build({
  stdin:{resolveDir:process.cwd(),contents:`
    export {Day} from './src/survival/day'
    export {hunting,routes} from './src/survival/hunt'
    export {advanceAnimal,validWildlife} from './src/survival/wildlife'
    export {bank} from './src/high/land'
  `},bundle:true,platform:'node',format:'esm',write:false
})
const {Day,hunting,routes,advanceAnimal,validWildlife,bank}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const d=new Day(),e=d.env,far={x:0,z:0}
e.automatic=false;e.seek(190);e.setWeather('clear');e.setHour(e.sunrise+.42)
const water=routes.filter(r=>r.range.drink)
assert(water.length>=2)
const stock={}
for(const r of routes)stock[r.range.id]=r.birth(0,e)
assert(validWildlife(structuredClone(stock)))
for(const r of water){
  const a=stock[r.range.id]
  assert.equal(a.s,r.length)
  assert(bank(a.x,a.z)>.2&&bank(a.x,a.z)<.5)
  assert(bank(a.x+.6*Math.sin(a.yaw),a.z+.6*Math.cos(a.yaw))<0)
  e.setHour(12.6)
  // At midday the tile is unloaded. No mesh lookup is available.
  advanceAnimal(r,a,390,e,1/30,far,0,true,()=>{throw Error('sampled unloaded habitat')})
  assert(a.s<r.length*.42)
  e.setHour(e.sunset-.42)
  advanceAnimal(r,a,790,e,1/30,far,0,true,()=>false)
  assert.equal(a.s,r.length)
  assert(a.tracks.length>2&&a.tracks.length<=14)
  e.ice=.8;assert(r.feeding(e)<1);e.ice=0
  e.setWeather('storm');assert(r.feeding(e)<.5);e.setWeather('clear')
  e.setHour(e.sunrise+.42)
}
assert(validWildlife(stock))
e.setHour(12.6)
const doe=routes.find(r=>r.range.id==='flax')
const rest=doe.birth(0,e)
assert(rest.bed)
assert(!validWildlife({flax:{...rest,bed:-1}}))
const watcher={x:rest.x+.5,z:rest.z}
for(let i=0;i<35;i++){
  advanceAnimal(doe,rest,i/60,e,1/30,watcher,0,true,()=>true)
  if(rest.bed>0)assert.equal(rest.speed,0)
}
assert.equal(rest.bed,0)
assert(rest.flee>0)

d.region='crossing'
e.setHour(9)
d.sampleAir()
const anchor=routes.find(r=>r.range.id==='albion').birth(0)
const h=hunting(d,{x:anchor.x-.65,z:anchor.z},{open:()=>true,height:()=>0})
h.reset()
const family=routes.filter(r=>r.range.herd==='albion').map(r=>d.wildlife[r.range.id])
assert.equal(family.length,3)
for(let i=0;i<45;i++)h.update(1/30,0,false)
assert(family.every(a=>a.flee>0))
assert.equal(d.wildlife['vale-east'].flee,0)
assert(validWildlife(d.wildlife))
console.log(routes.length,'persistent ranges. Drinking, midday retreat, ice, alarm propagation and remote sign passed.')
