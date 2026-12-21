// Reload by constructing a new day, journal and scene against the same
// local storage. Browser integration is exercised in tests/survival.mjs.
import {strict as assert} from 'node:assert'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export {Day} from './src/survival/day'
    export {emptyStock} from './src/survival/supplies'
    export {journal} from './src/survival/save'`},
  platform:'node',format:'esm',bundle:true,write:false
})
globalThis.location={search:'?test&survival'}
const {Day,emptyStock,journal}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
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
    crossing:()=>({passable:()=>true}),
    relocate(inside,{x,z},yaw,region='home'){
      d.region=region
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
function addKitToExpected(stores){
  Object.assign(stores.pack,{bedroll:0,canvas:0})
  Object.assign(stores.chest,{bedroll:1,canvas:1})
  return stores
}
const original=readFileSync(new URL('fixtures/cabin-v1.json',import.meta.url),'utf8')
records.set(key,original)
const migrated=boot()
assert.ok(migrated.j.resume(),migrated.j.error)
assert.equal(records.get(key+'.v1'),original)
const updated=JSON.parse(records.get(key))
assert.equal(updated.version,3)
assert.equal(updated.position.region,'home')
assert.deepEqual(updated.stores,addKitToExpected(JSON.parse(original).stores))
assert.deepEqual(updated.body,JSON.parse(original).body)
migrated.d.region='crossing'
migrated.d.inside=false
migrated.d.reach.level=.91
migrated.d.stores.transfer('axe',1,true,migrated.d.reach.landing)
assert(migrated.j.save())
const second=boot()
assert(second.j.resume())
assert.equal(second.d.away,true)
assert.equal(second.d.reach.level,.91)
assert.equal(second.d.reach.landing.axe,1)
assert.equal(second.d.stores.pack.axe,0)
const badCache=JSON.parse(records.get(key))
badCache.reach.fork.axe=1
records.set(key,JSON.stringify(badCache))
assert(!boot().j.resume())
// A real v2 snapshot from 420cb3a. The hatchet is at the landing and
// cooking supplies are in the fork cache. Repeated loads add no more kit.
const previous=readFileSync(new URL('fixtures/high-water-v2.json',import.meta.url),'utf8')
records.set(key,previous)
const high=boot()
assert.equal(high.j.description,'Day 1 · 09:45 · High Water')
assert.equal(records.get(key),previous,'Reading the title must not migrate')
assert(high.j.resume(),high.j.error)
assert.equal(records.get(key+'.v2'),previous)
assert.equal(records.get(key+'.v1'),original)
const expected=JSON.parse(previous)
addKitToExpected(expected.stores)
for(const stock of [expected.reach.fork,expected.reach.landing])Object.assign(stock,{bedroll:0,canvas:0})
assert.deepEqual(JSON.parse(records.get(key)),{...expected,version:3,camps:[],drops:[]})
const h=high.d
h.stores.takeCampKit()
h.stores.pack.bedroll=h.stores.pack.canvas=0
const camp={id:1,region:'crossing',x:-16,z:2.6,yaw:.25,bed:true,cover:true,ring:true,
  fire:{fuel:170,embers:1,intensity:.5},stock:emptyStock()}
const ring={...camp,id:2,region:'home',x:-23,bed:false,cover:false,
  fire:{fuel:62,embers:1,intensity:.39},stock:emptyStock()}
h.camps.push(camp,ring)
h.stores.transfer('pot',1,true,camp.stock,true)
h.stores.transfer('dried',2,true,ring.stock,true)
assert(h.storage.includes(camp.stock))
h.drops.push({id:1,region:'crossing',x:-12,z:8,yaw:1,item:'log',count:1},
             {id:2,region:'home',x:10,z:-11,yaw:-1,item:'wood',count:4})
Object.assign(h.stores.records,{'tree-1100':4,'tree-1100-yaw':.47,'tree-1100-side':-1,'tree-1100-a':1,'tree-1100-b':1})
h.stores.pack.log=1
const elapsed=h.advance(0,'idle',30)
assert.equal(elapsed,30)
assert(camp.fire.fuel<170&&ring.fire.fuel<62)
assert(high.j.save(),high.j.error)
const withCamp=records.get(key)
const recovered=boot()
assert(recovered.j.resume(),recovered.j.error)
assert.deepEqual(recovered.d.drops,h.drops)
assert.deepEqual(recovered.d.camps,h.camps)
assert.deepEqual(recovered.d.stores,h.stores)
assert.equal(recovered.d.body.minutes,h.body.minutes)
assert.equal(recovered.d.camps[0].stock.pot,1)
assert.equal(recovered.d.stores.pack.pot,0)
assert.equal(recovered.d.camps[1].stock.dried,2)
assert.equal(recovered.d.stores.chest.bedroll,0)
assert.equal(recovered.d.stores.chest.canvas,0)
assert.equal(records.get(key+'.v2'),previous)
recovered.d.stores.pack.canvas=1
assert(!recovered.j.save(),'A duplicate must not overwrite a good save')
assert.equal(records.get(key),withCamp)
recovered.d.nearCamp=recovered.d.camps[0]
assert(recovered.j.begin())
assert.equal(recovered.d.nearCamp,undefined)
assert.deepEqual(recovered.d.camps,[])
assert.deepEqual(recovered.d.drops,[])
assert.equal(recovered.d.stores.chest.canvas,1)

for(const corrupt of [
  p=>p.camps.push(p.camps[1]),
  p=>p.camps[1].fire.fuel=-1,
  p=>p.camps[1].fire.intensity=2,
  p=>p.camps[1].stock.knife=1,
  p=>p.camps[1].stock.bread=1.5,
  p=>p.camps[0].ring=false,
  p=>p.camps[0].z=99,
  p=>p.camps[0].cover=false,
  p=>p.camps[0].bed=false,
  p=>p.reach.landing.bedroll=1,
  p=>p.drops[0].item='hatchet',
  p=>p.drops[0].count=2,
  p=>p.drops[1].count=0,
  p=>p.drops[1].id=1,
  p=>p.drops[1].region='missing',
  p=>p.drops=Array.from({length:49},(_,i)=>({...p.drops[0],id:i+1}))
]){
  const invalid=JSON.parse(withCamp)
  corrupt(invalid)
  const raw=JSON.stringify(invalid)
  records.set(key,raw)
  const failed=boot()
  assert(!failed.j.resume(),String(corrupt))
  assert.equal(failed.restored,0)
  assert.equal(records.get(key),raw)
}
const oldLog=JSON.parse(previous)
oldLog.stores.pack.log=1
records.set(key,JSON.stringify(oldLog))
assert(!boot().j.resume(),'v2 could not carry logs away from the cabin woods')
records.set(key,original)
const full=boot()
const write=localStorage.setItem
localStorage.setItem=()=>{throw Error('quota')}
assert(!full.j.resume())
assert.equal(records.get(key),original)
records.set(key,previous)
const almostFull=boot()
localStorage.setItem=(k,v)=>{if(k===key)throw Error('quota');write(k,v)}
assert(!almostFull.j.resume())
assert.equal(records.get(key),previous)
assert.equal(almostFull.restored,0)
localStorage.setItem=write
localStorage.getItem=()=>{throw Error()}
const denied=boot()
assert.equal(denied.j.begin(),false)
assert.match(denied.j.error,/unavailable/)
assert.equal(denied.restored,1)
console.log('v1 and v2 migration, gear conservation, camp and drop reload, remote fires, backups and invalid storage passed')
