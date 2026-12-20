// Reload by constructing a new day, journal and scene against the same
// local storage. Browser integration is exercised in tests/survival.mjs.
import {strict as assert} from 'node:assert'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export {Day} from './src/survival/day'
    export {journal} from './src/survival/save'`},
  platform:'node',format:'esm',bundle:true,write:false
})
globalThis.location={search:'?test&survival'}
const {Day,journal}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const records=new Map()
const key='boreal.survival.test'
globalThis.localStorage={
  getItem:k=>records.get(k)??null,
  setItem:(k,v)=>records.set(k,v)
}
function boot(){
  globalThis.window=new EventTarget()
  globalThis.document=new EventTarget()
  const d=new Day(),ledger=d.stores.records
  const root={position:{x:0,z:1},rotation:{y:.3}}
  let restored=0
  const scene={
    root,events:{},room:{open:()=>true},nav:{open:()=>true},
    wild:{restore(){
      restored++
      assert.strictEqual(ledger,d.stores.records)
    }},
    relocate(inside,{x,z},yaw){
      d.inside=inside
      root.position={x,z}
      root.rotation.y=yaw
      scene.events.changed()
    }
  }
  const j=journal(d,scene)
  return {d,j,root,scene,get restored(){return restored}}
}
const first=boot()
assert.equal(first.j.pending,false)
assert.equal(first.j.resume(),false)
first.scene.events.changed()
assert.equal(records.size,0)
assert.ok(first.j.begin())
assert.ok(first.j.pending)
assert.equal(records.has('boreal.survival'),false)
assert.ok(records.has(key))
const {d}=first
d.env.seek(365)
d.env.setHour(22.5)
d.env.setWeather('blizzard')
d.env.temperature=-19
d.env.snow=.83
d.body.invulnerable=true
d.body.hunger=68
d.body.hearth={fuel:180,intensity:.6,embers:1}
d.stores.pile=14
d.stores.equip('axe')
d.stores.transfer('hatchet',1,true)
d.stores.chest.wood=7
d.stores.pack.raw=1
d.stores.round=true
Object.assign(d.stores.records,{'tree-0':4,'tree-0-yaw':.7,'tree-0-side':1,'tree-0-a':1,'berries-11':1})
d.fill()
first.scene.relocate(true,{x:.5,z:-1.2},1.5)
assert.equal(first.j.description,'Day 1 · 22:30 · Cabin')
const intact=records.get(key)
d.stores.pile=17
first.j.tick(14)
assert.equal(records.get(key),intact)
first.j.tick(1)
assert.notEqual(records.get(key),intact)
d.body.thirst=42
window.dispatchEvent(new Event('pagehide'))
const live=records.get(key)
d.body.health=0
d.body.cause='Hypothermia'
window.dispatchEvent(new Event('pagehide'))
assert.equal(first.j.save(),false)
assert.equal(records.get(key),live)
const again=boot()
assert.ok(again.j.resume(),again.j.error)
assert.equal(again.restored,1)
assert.equal(again.j.inspect(),JSON.stringify(JSON.parse(live),null,2))
assert.deepEqual(again.root,first.root)
assert.equal(again.d.inside,true)
assert.equal(again.d.body.thirst,42)
assert.equal(again.d.body.invulnerable,false)
assert.equal(again.d.body.health,100)
assert.equal(again.d.water,3)
assert.equal(again.d.boiled,false)
assert.deepEqual(again.d.stores,d.stores)
assert.deepEqual(again.d.body.hearth,d.body.hearth)
assert.equal(again.d.env.weather,'blizzard')
assert.equal(again.d.env.temperature,-19)
assert.equal(again.d.env.snow,.83)
assert.ok(again.j.begin())
assert.equal(records.get(key+'.previous'),live)
assert.equal(again.d.inside,false)
assert.deepEqual(again.d.stores.records,{})
assert.equal(again.d.stores.pile,3)
const broken=JSON.parse(live)
broken.stores.pack.wood=-1
const duplicate=JSON.parse(live)
duplicate.stores.chest.axe=1
for(const value of ['{','{}','{"version":2}',JSON.stringify(broken),JSON.stringify(duplicate)]){
  records.set(key,value)
  const failed=boot()
  assert.equal(failed.j.pending,true)
  assert.equal(failed.j.resume(),false)
  assert.equal(failed.restored,0)
  window.dispatchEvent(new Event('pagehide'))
  assert.equal(records.get(key),value)
}
localStorage.getItem=()=>{throw Error()}
const denied=boot()
assert.equal(denied.j.begin(),false)
assert.match(denied.j.error,/unavailable/)
assert.equal(denied.restored,1)
console.log('Versioned save, overwrite backup, autosave, reload, death protection and invalid storage passed')
