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
function addRodToExpected(stores,caches=[]){
  const stocks=[stores.pack,stores.chest,...caches]
  for(const stock of stocks)Object.assign(stock,{rod:0,trout:0,dressed:0,roastTrout:0,smoked:0})
  stores.chest.rod=1
  stores.equipped.rod=false
  stores.durability.rod=100
  return stocks.map(()=>({trout:[],dressed:[],roastTrout:[],smoked:[]}))
}
const original=readFileSync(new URL('fixtures/cabin-v1.json',import.meta.url),'utf8')
records.set(key,original)
const migrated=boot()
assert.ok(migrated.j.resume(),migrated.j.error)
assert.equal(records.get(key+'.v1'),original)
const updated=JSON.parse(records.get(key))
assert.equal(updated.version,4)
assert.equal(updated.position.region,'home')
const cabinStores=addKitToExpected(JSON.parse(original).stores)
addRodToExpected(cabinStores)
assert.deepEqual(updated.stores,cabinStores)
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
const empty=addRodToExpected(expected.stores,[expected.reach.fork,expected.reach.landing])
assert.deepEqual(JSON.parse(records.get(key)),{...expected,version:4,camps:[],drops:[],fishing:{},freshness:empty})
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

function rejectsEdits(base,edits){
  for(const corrupt of edits){
    const invalid=JSON.parse(base)
    corrupt(invalid)
    const raw=JSON.stringify(invalid)
    records.set(key,raw)
    const failed=boot()
    assert(!failed.j.resume(),String(corrupt))
    assert.equal(failed.restored,0)
    assert.equal(records.get(key),raw)
  }
}
rejectsEdits(withCamp,[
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
])
const oldLog=JSON.parse(previous)
oldLog.stores.pack.log=1
records.set(key,JSON.stringify(oldLog))
assert(!boot().j.resume(),'v2 could not carry logs away from the cabin woods')
// A v3 journey from e3a9d5c. The wool bedroll and canvas are pitched,
// the hatchet is cached in that camp, and a loose log lies by the river.
const campSave=readFileSync(new URL('fixtures/camp-v3.json',import.meta.url),'utf8')
rejectsEdits(campSave,[
  p=>p.camps[0].stock.rod=1,
  p=>p.stores.pack.trout=1,
  p=>p.fishing={}
])
records.set(key,campSave)
const upgraded=boot()
assert(upgraded.j.resume(),upgraded.j.error)
assert.equal(records.get(key+'.v3'),campSave)
const old=JSON.parse(campSave)
const freshness=addRodToExpected(old.stores,[old.reach.fork,old.reach.landing,old.camps[0].stock])
assert.deepEqual(JSON.parse(records.get(key)),{...old,version:4,fishing:{},freshness})
const river=upgraded.d,p=river.stores
p.transfer('rod',1,false)
p.equip('rod')
river.fishing['fish-elm-bend']={attempts:3,returns:[320.5,1440]}
river.fishing['fish-reach']={attempts:1,returns:[]}
// Place a fish in each cache. Keep two different ages in the pack.
assert(p.addFish('trout',2,river.body.minutes))
p.transfer('trout',1,true,river.camps[0].stock,true)
for(const [item,stock] of [['roastTrout',p.chest],['smoked',river.reach.landing],['dressed',river.reach.fork]]){
  assert(p.addFish(item,1,river.body.minutes))
  p.transfer(item,1,true,stock)
}
assert.equal(river.advance(0,'idle',30),30)
assert(p.addFish('trout',1,river.body.minutes))
assert(upgraded.j.save(),upgraded.j.error)
const withFish=records.get(key)
const fisher=boot()
assert(fisher.j.resume(),fisher.j.error)
const q=fisher.d.stores
assert(q.equipped.rod&&q.pack.rod&&!q.chest.rod)
assert.deepEqual(fisher.d.fishing,river.fishing)
const time=fisher.d.body.minutes
assert.equal(q.remaining(q.pack,'trout',time),690)
assert.equal(q.remaining(fisher.d.camps[0].stock,'trout',time),690)
assert.equal(q.remaining(q.chest,'roastTrout',time),2130)
assert.equal(q.remaining(fisher.d.reach.landing,'smoked',time),17250)
assert.equal(q.remaining(fisher.d.reach.fork,'dressed',time),1410)
assert(fisher.j.save())
assert.deepEqual(JSON.parse(records.get(key)),JSON.parse(withFish))
fisher.d.body.invulnerable=true
assert.equal(fisher.d.advance(0,'idle',690),690)
assert.equal(q.pack.trout,1)
assert.equal(fisher.d.camps[0].stock.trout,0)
assert.equal(fisher.d.spoiled,1)
assert.equal(q.remaining(q.pack,'trout',fisher.d.body.minutes),30)
q.transfer('rod',1,true,fisher.d.camps[0].stock,true)
assert(fisher.j.save())
assert(fisher.j.resume())
assert.equal(fisher.d.camps[0].stock.rod,1)
assert(!q.equipped.rod&&!q.pack.rod&&!q.chest.rod)
assert.equal(fisher.d.spoiled,0)
assert(fisher.j.begin())
assert.deepEqual(fisher.d.fishing,{})
assert.equal(q.chest.rod,1)
assert.equal(q.pack.trout,0)
assert.equal(q.remaining(q.pack,'trout',0),0)

rejectsEdits(withFish,[
  p=>p.stores.chest.rod=1,
  p=>p.stores.pack.rod=0,
  p=>p.camps[0].stock.rod=1,
  p=>p.camps[0].stock.trout++,
  p=>p.stores.pack.smoked=1,
  p=>p.freshness.pop(),
  p=>p.freshness[0].trout.reverse(),
  p=>p.freshness[0].trout[0]=720.2,
  p=>p.freshness[0].trout[1]++,
  p=>p.freshness[2].dressed[0]=-1,
  p=>p.freshness[3].smoked=null,
  p=>p.fishing['bad name']={attempts:1,returns:[]},
  p=>p.fishing.constructor={attempts:0,returns:[]},
  p=>p.fishing['fish-reach'].attempts=.5,
  p=>p.fishing['fish-reach'].returns=Array(7).fill(123),
  p=>p.fishing['fish-elm-bend'].returns=[-1],
  p=>p.fishing['fish-elm-bend'].returns=['123']
])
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
console.log('v1–3 migrations, gear, camps, loose loads, remote fires, fishing, spoilage, backups and invalid storage passed')
