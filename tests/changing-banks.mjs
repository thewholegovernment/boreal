import assert from 'node:assert/strict'
import {build} from 'esbuild'

const {outputFiles}=await build({
  stdin:{resolveDir:process.cwd(),contents:`
    export {Day} from './src/survival/day'
    export {floor} from './src/crossing/land'
    export {Group} from 'three'
    export * from './src/changing/banks'
    export {bankView} from './src/changing/bankArt'
  `},bundle:true,platform:'node',format:'esm',write:false
})
const {Day,floor,Group,newBanks,tendBanks,validBanks,bankView,bankChoice}=await import(
  'data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const day=new Day(),root=new Group(),view=bankView(root)
const start={x:-4.21,z:1.63},flats={x:156.25,z:516.65}
const sites=player=>{const out=[];view.nearby(day,player,out);return out}
const draw=player=>view.draw({day,player,height:floor})
const advance=(water,n=1)=>{
  day.reach.level=water
  for(let i=0;i<n;i++)tendBanks(day,++day.body.minutes)
}
const flood=()=>{advance(.9,38);advance(.51,2);advance(.12)}
const valid=b=>validBanks(b,day.body.minutes)
const initial=newBanks()
assert.deepEqual(day.changes.banks,initial)
assert(valid(initial))
for(const b of [null,false,[],{...initial,peak:.8},{...initial,crest:1},{...initial,collected:[]},{...initial,other:1}])
  assert(!valid(b))
advance(.83,29);advance(.12)
assert.deepEqual(day.changes.banks,initial)
advance(.91,30);advance(.4,20)
assert.equal(day.changes.banks.left,0)
const peak=structuredClone(day.changes.banks)
assert(valid(peak))
day.changes.banks=peak
advance(.16)
assert(peak.left>0&&peak.peak===.91)
assert(!sites(start).length) // home
day.region='crossing'
assert.equal(sites(start).length,1)
draw(start)
const [reeds,sticks]=root.children[0].children
assert(reeds.visible&&sticks.visible)
const fresh=reeds.material.color.clone()
const stock=day.stores.pack,n=stock.branches
const a=bankChoice(day,sites(start)[0])
assert.equal(a.cue,'Lift fork')
assert.equal(stock.branches,n) // abandoned during approach
day.reach.level=.74
a.effect()
assert.equal(stock.branches,n)
day.reach.level=.16
const saved=structuredClone(day.changes.banks)
day.changes.banks=saved
a.effect() // stale cue after a load
assert.equal(stock.branches,n)
const b=bankChoice(day,sites(start)[0])
const wood=stock.wood
stock.wood=80
b.effect()
assert.equal(stock.branches,n)
stock.wood=wood
const c=bankChoice(day,sites(start)[0])
b.effect();c.effect();b.effect()
assert.equal(stock.branches,n+1)
assert(!sites(start).length)
draw(start)
assert(reeds.visible&&!sticks.visible)
assert.deepEqual(day.stores.records,{})
day.changes.banks=JSON.parse(JSON.stringify(saved))
assert(valid(day.changes.banks))
for(const bad of [{left:Infinity},{peak:1.1},{peak:NaN},{high:1,crest:.91},{left:-1},
    {collected:saved.collected.map(()=>day.body.minutes+1)},{collected:new Array(saved.collected.length)}])
  assert(!valid({...saved,...bad}))
assert(!sites(start).length)
advance(.1,3*1440)
draw(start)
assert(reeds.material.color.r>fresh.r)
draw(flats)
assert.equal(root.children.length,1)
assert.equal(sites(flats).length,1)
const old=bankChoice(day,sites(flats)[0])
flood()
old.effect()
assert.equal(stock.branches,n+1)
assert(!sites(start).length) // second rise too soon
advance(.1,4*1440)
assert(!sites(start).length) // no resurrection on the same wash
flood()
assert.equal(sites(start).length,1)
advance(.12,6*1440)
draw(start)
assert(!sites(start).length&&root.children.length===1) // weathered litter only
advance(.12,3*1440)
draw(start)
assert.equal(root.children.length,0)
assert(valid(day.changes.banks))
advance(.65,44);advance(.12)
assert.equal(sites(start).length,1)
assert.equal(sites(flats).length,0) // the higher shelf missed the new rise
assert.equal(bankChoice(day,{x:0,z:0,id:'branches-12',kind:'branches'}),undefined)
console.log('Flood dwell, recession, dry bank harvest, interrupted/stale cues, restock and weathering passed')

// A summer storm while at the cabin. The stream, its banks and the
// character must not need to be loaded into the same scene.
function summer(step){
  const d=new Day()
  d.inside=true
  d.env.speed=1;d.env.automatic=false;d.env.seek(207)
  d.env.setWeather('storm')
  for(let i=0;i<150/step;i++)d.advance(step,'rest')
  const b=d.changes.banks
  assert(b.high>0&&b.crest>.9&&!b.left)
  d.env.setWeather('clear')
  for(let i=0;i<500/step;i++)d.advance(step,'rest')
  assert(!b.high&&b.peak>.9&&b.left>150&&b.left<650)
  return b
}
const slow=summer(.25),fast=summer(10)
assert.equal(slow.left,fast.left)
assert(Math.abs(slow.peak-fast.peak)<1e-9)
console.log('Offscreen catchment, variable frame step',slow.left,slow.peak.toFixed(3))
