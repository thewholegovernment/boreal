// Reload by constructing a new day, journal and scene against the same
// local storage. Browser integration is exercised in tests/survival.mjs.
import {strict as assert} from 'node:assert'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export {prepare} from './src/survival/expedition'
    export {Day} from './src/survival/day'
    export {roster} from './src/folk/roster'
    export {newWoodland} from './src/survival/woodland'
    export {windfallSites} from './src/survival/windfallSites'
    export {emptyStock,foodDates,foodLife,isFish} from './src/survival/supplies'
    export {route,alarm,advanceAnimal} from './src/survival/wildlife'
    export {ranges} from './src/survival/ranges'
    export {journal} from './src/survival/save'`},
  platform:'node',format:'esm',bundle:true,write:false
})
globalThis.location={search:'?test&survival'}
const {Day,roster,prepare,newWoodland,windfallSites,emptyStock,foodDates,foodLife,isFish,journal,route,alarm,advanceAnimal,ranges}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const records=new Map()
const key='boreal.survival.test'
globalThis.localStorage={
  getItem:k=>records.get(k)??null,
  setItem:(k,v)=>records.set(k,v)
}
function boot(){
  globalThis.window=new EventTarget()
  globalThis.document=new EventTarget()
  const d=new Day(),ledger=d.stores.records,woodland=d.woodland
  const root={position:{x:0,z:1},rotation:{y:.3}}
  let restored=0
  const scene={
    root,events:{},room:{open:()=>true},nav:{open:()=>true},
    wild:{restore(){
      restored++
      assert.strictEqual(ledger,d.stores.records)
      assert.strictEqual(woodland,d.woodland)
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
assert(d.stores.addFood('raw',1,d.body.minutes))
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
assert.deepEqual(again.d.woodland,newWoodland())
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
function addGunToExpected(stores,caches=[]){
  for(const stock of [stores.pack,stores.chest,...caches])
    Object.assign(stock,{gun:0,shot:0,hide:0,pelt:0,hare:0,roastHare:0})
  stores.chest.gun=1
  stores.chest.shot=12
  stores.loaded=false
  stores.equipped.gun=false
  stores.durability.gun=100
}
function addTrapsToExpected(stores,caches=[]){
  for(const stock of [stores.pack,stores.chest,...caches])
    Object.assign(stock,{snare:0,boxTrap:0,leather:0,fur:0,lining:0})
  stores.chest.snare=2
  stores.chest.boxTrap=1
  stores.equipped.lining=false
}
function addFoodToExpected(stores,caches=[]){
  const stocks=[stores.pack,stores.chest,...caches]
  for(const stock of stocks){
    Object.assign(stock,{driedHare:0,driedBerries:0,driedMushrooms:0})
  }
  stores.larder=emptyStock()
  return [...stocks,stores.larder]
}
function expectedV7(page){
  const caches=[page.reach.fork,page.reach.landing,...page.camps.map(c=>c.stock)]
  if(page.version<5){
    addGunToExpected(page.stores,caches)
    page.wildlife={}
  }
  if(page.version<6){
    addTrapsToExpected(page.stores,caches)
    page.line={sets:[],rack:null}
  }
  const stocks=addFoodToExpected(page.stores,caches)
  const now=Math.ceil(page.body.minutes)
  const freshness=stocks.map((stock,i)=>Object.fromEntries(Object.entries(foodLife).map(([k,life])=>
    [k,isFish(k)?page.freshness[i]?.[k]??[]:Array(stock[k]).fill(now+life)])))
  return {...page,version:7,freshness}
}
function expectedCurrent(page){
  const prior=page.version<7?expectedV7(page):page
  const woodland=prior.version===8?prior.woodland:newWoodland(prior.stores.records,prior.body.minutes,prior)
  const winterPost={...emptyStock(),shot:5,bread:1,tinder:1}
  const freshness=[...prior.freshness.slice(0,-1),foodDates(winterPost),prior.freshness.at(-1)]
  return {...prior,stores:{...prior.stores,quality:new Day().stores.quality},version:13,market:new Day().market,conversations:{},changes:new Day().changes,expedition:new Day().expedition,woodland,freshness,reach:{...prior.reach,winterPost}}
}
const original=readFileSync(new URL('fixtures/cabin-v1.json',import.meta.url),'utf8')
records.set(key,original)
const migrated=boot()
assert.ok(migrated.j.resume(),migrated.j.error)
assert.equal(records.get(key+'.v1'),original)
const updated=JSON.parse(records.get(key))
const cabin=JSON.parse(original)
cabin.position.region='home'
cabin.reach=new Day().reach
addKitToExpected(cabin.stores)
const firstQueues=addRodToExpected(cabin.stores,[cabin.reach.fork,cabin.reach.landing])
assert.deepEqual(updated,expectedCurrent({...cabin,camps:[],drops:[],fishing:{},freshness:firstQueues}))
assert.deepEqual(updated.woodland.brush,{4:Math.floor(cabin.body.minutes)})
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
assert.deepEqual(JSON.parse(records.get(key)),expectedCurrent({...expected,camps:[],drops:[],fishing:{},freshness:empty}))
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
  p=>p.camps[0].z=1201,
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
assert.deepEqual(JSON.parse(records.get(key)),expectedCurrent({...old,fishing:{},freshness}))
const river=upgraded.d,p=river.stores
// Use mild temperatures to keep the original minute-for-minute trout test.
river.env.setWeather('clear')
river.env.temperature=12
river.body.indoorTemp=12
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
  p=>p.freshness[0].trout[0]=0,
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

// Shipped v4 journal from 8e83f97 with separate expiry dates in the
// pack, landing and camp. A migration must leave all three clocks running.
const fishingSave=readFileSync(new URL('fixtures/fishing-v4.json',import.meta.url),'utf8')
rejectsEdits(fishingSave,[
  p=>p.stores.loaded=false,
  p=>p.stores.equipped.gun=true,
  p=>p.stores.chest.shot=12,
  p=>p.camps[0].stock.gun=1,
  p=>p.reach.fork.hide=1,
  p=>p.wildlife={}
])
records.set(key,fishingSave)
const woods=boot()
assert.equal(woods.j.description,'Day 1 · 10:09 · High Water')
assert.equal(records.get(key),fishingSave)
assert(woods.j.resume(),woods.j.error)
assert.equal(records.get(key+'.v4'),fishingSave)
assert.deepEqual(JSON.parse(records.get(key)),expectedCurrent(JSON.parse(fishingSave)))
const kit=woods.d.stores
assert.equal(kit.remaining(kit.pack,'trout',woods.d.body.minutes),696)
assert.equal(kit.remaining(woods.d.camps[0].stock,'trout',woods.d.body.minutes),696)
assert.equal(kit.remaining(woods.d.reach.landing,'smoked',woods.d.body.minutes),17256)
kit.takeHuntingKit()
kit.equip('gun')
assert(!kit.equipped.rod)
kit.pack.shot--
kit.loaded=true
kit.durability.gun=93
assert(kit.addFood('hare',2,woods.d.body.minutes))
assert(kit.addFood('roastHare',1,woods.d.body.minutes))
kit.pack.pelt=1
kit.pack.hide=1
kit.transfer('shot',5,true,woods.d.reach.fork)
kit.transfer('hide',1,true,woods.d.camps[0].stock,true)
// Spawn on a simple route and save partway through a real escape.
const meadow=route({species:'deer',path:[[-6,-2],[-6,24]]},0)
const deer=meadow.birth(woods.d.body.minutes)
woods.d.wildlife.meadow=deer
alarm(deer,true)
for(let i=0;i<40;i++)
  advanceAnimal(meadow,deer,woods.d.body.minutes,woods.d.air,1/30,{x:-6,z:12},1,false,()=>true)
assert(deer.flight.length&&deer.tracks.some(t=>t.dash))
assert(woods.j.save(),woods.j.error)
const withHunt=records.get(key)
const hunter=boot()
assert(hunter.j.resume(),hunter.j.error)
const gun=hunter.d.stores
assert.deepEqual(gun,kit)
assert.deepEqual(hunter.d.reach,woods.d.reach)
assert.deepEqual(hunter.d.camps,woods.d.camps)
assert.deepEqual(hunter.d.wildlife,woods.d.wildlife)
assert.notStrictEqual(hunter.d.wildlife,woods.d.wildlife)
assert(gun.loaded&&gun.equipped.gun&&gun.pack.gun)
assert.equal(gun.pack.shot,6)
assert.equal(gun.chest.shot,0)
assert.equal(gun.chest.gun,0)
assert(hunter.j.save(),hunter.j.error)
assert.deepEqual(JSON.parse(records.get(key)),JSON.parse(withHunt))
gun.transfer('gun',1,true,hunter.d.camps[0].stock,true)
hunter.d.wildlife.meadow.down=hunter.d.body.minutes
assert(hunter.j.save())
assert(hunter.j.resume())
assert(gun.loaded&&!gun.equipped.gun&&!gun.pack.gun)
assert.equal(hunter.d.camps[0].stock.gun,1)
assert.equal(gun.durability.gun,93)
assert.equal(hunter.d.wildlife.meadow.down,hunter.d.body.minutes)
assert(!hunter.d.wildlife.meadow.cleared)
hunter.d.wildlife.meadow.cleared=true
assert(hunter.j.save())
assert(hunter.j.resume())
assert(hunter.d.wildlife.meadow.cleared)
assert(hunter.j.begin())
assert(!gun.loaded)
assert.equal(gun.chest.gun,1)
assert.equal(gun.chest.shot,12)
assert.deepEqual(hunter.d.wildlife,{})
rejectsEdits(withHunt,[
  p=>p.stores.chest.gun=1,
  p=>p.stores.pack.gun=0,
  p=>p.camps[0].stock.gun=1,
  p=>p.stores.loaded=1,
  p=>p.stores.pack.shot=-1,
  p=>p.reach.fork.shot=1.2,
  p=>p.camps[0].stock.hide=-1,
  p=>p.stores.chest.hare=-2,
  p=>p.wildlife=null,
  p=>p.wildlife=[],
  p=>p.wildlife['unknown']=42,
  p=>p.wildlife.meadow.dir=0,
  p=>p.wildlife.meadow.cleared=true,
  p=>p.wildlife.meadow.flight[0].z=200,
  p=>p.wildlife.meadow.tracks[0].x=null,
  p=>p.wildlife.meadow.tracks[0].age=-1
])

// Snapshot from 49fbfa2. Preserve the loaded gun, a fleeing deer, a
// pitched camp with a deer hide and the ages of the stored trout.
const huntingSave=readFileSync(new URL('fixtures/hunt-v5.json',import.meta.url),'utf8')
rejectsEdits(huntingSave,[
  p=>p.line={sets:[],rack:null},
  p=>p.stores.chest.snare=1,
  p=>p.stores.pack.boxTrap=1,
  p=>p.stores.equipped.lining=false,
  p=>p.reach.fork.leather=1,
  p=>p.camps[0].stock.fur=1
])
records.set(key,huntingSave)
const trapper=boot()
assert(trapper.j.resume(),trapper.j.error)
assert.equal(records.get(key+'.v5'),huntingSave)
assert.deepEqual(JSON.parse(records.get(key)),expectedCurrent(JSON.parse(huntingSave)))
const supplies=trapper.d.stores
assert.equal(supplies.takeTrapKit(),'Took 2 snares and a box trap')
supplies.transfer('snare',1,true,trapper.d.camps[0].stock,true)
supplies.transfer('boxTrap',1,true,trapper.d.reach.fork)
supplies.pack.lining=2
supplies.equip('lining')
supplies.transfer('lining',1,true,trapper.d.reach.landing)
supplies.pack.leather=1
supplies.chest.fur=2
assert(trapper.j.save(),trapper.j.error)
const stocked=records.get(key)
const resumed=boot()
assert(resumed.j.resume(),resumed.j.error)
assert.deepEqual(resumed.d.stores,supplies)
assert.deepEqual(resumed.d.storage,trapper.d.storage)
assert(resumed.d.stores.equipped.lining)
assert.equal(resumed.d.camps[0].stock.snare,1)
assert.equal(resumed.d.reach.fork.boxTrap,1)
assert(resumed.j.save())
assert.equal(records.get(key),stocked)
assert.equal(records.get(key+'.v5'),huntingSave)
rejectsEdits(stocked,[
  p=>p.stores.chest.snare=1,
  p=>p.stores.pack.snare=0,
  p=>p.camps[0].stock.boxTrap=1,
  p=>p.reach.fork.boxTrap=0,
  p=>p.stores.pack.lining=0,
  p=>p.reach.landing.lining=-1,
  p=>p.stores.chest.fur=.5,
  p=>p.stores.pack.leather=-1,
  p=>p.line=null,
  p=>p.line={},
  p=>p.line.sets=[{}],
  p=>p.line.rack={},
  p=>delete p.line.rack
])
// Every trap must be either in a stock or out on its run. The fallen
// hare belongs to the snare until retrieved and cannot be dressed twice.
records.set(key,stocked)
const trip=resumed.d
const now=trip.body.minutes
trip.stores.pack.snare--
trip.camps[0].stock.snare--
trip.reach.fork.boxTrap--
trip.camps[0].stock.hide--
trip.line.rack={kind:'hide',dry:.46,started:now-30}
for(const run of ['falls','fen','ledge']){
  const i=ranges.findIndex(r=>r.id===run)
  trip.wildlife[run]=route(ranges[i],i).birth(now)
  trip.line.sets.push({run,kind:run==='ledge'?'boxTrap':'snare',status:'armed',
    checked:0,bait:false,noted:'set',effort:0,caught:-1})
}
Object.assign(trip.wildlife.falls,{down:now,cleared:true})
Object.assign(trip.line.sets[0],{status:'caught',caught:now,effort:336.15})
assert(resumed.j.save(),resumed.j.error)
const trapline=records.get(key)
const homecoming=boot()
assert(homecoming.j.resume(),homecoming.j.error)
assert.deepEqual(homecoming.d.line,trip.line)
assert.notStrictEqual(homecoming.d.line,trip.line)
assert.deepEqual(homecoming.d.wildlife,trip.wildlife)
assert.equal(homecoming.d.stores.chest.snare,0)
assert.equal(homecoming.d.stores.pack.boxTrap,0)
homecoming.d.stores.pack.snare++
assert(!homecoming.j.save(),'Placing a second copy in the pack must fail')
assert.equal(records.get(key),trapline)
rejectsEdits(trapline,[
  p=>p.camps[0].stock.snare++,
  p=>p.line.sets.pop(),
  p=>p.line.sets[0].kind='boxTrap',
  p=>p.line.sets[0].checked=now+1,
  p=>p.line.sets[0].status='spent',
  p=>p.line.sets[0].bait=true,
  p=>p.line.sets[1].run='falls',
  p=>p.line.sets[1].run='meadow',
  p=>p.line.sets[1].effort=-1,
  p=>p.line.sets[1].status='broken',
  p=>p.line.sets[2].run='unknown',
  p=>delete p.wildlife.falls,
  p=>p.wildlife.falls.cleared=false,
  p=>p.wildlife.falls.down=now-1,
  p=>p.line.rack.kind='trout',
  p=>p.line.rack.dry=1.1,
  p=>p.line.rack.started=now+1
])
records.set(key,trapline)
assert(homecoming.j.resume())
homecoming.d.body.rate=0
assert.equal(homecoming.d.advance(0,'rest',1439),1439)
assert.equal(homecoming.d.line.sets[0].status,'caught')
assert(homecoming.j.save(),homecoming.j.error)
assert(homecoming.j.resume())
assert.equal(homecoming.d.advance(0,'rest',1),1)
assert.equal(homecoming.d.line.sets[0].status,'spent')
assert(homecoming.j.save(),homecoming.j.error)
const spent=records.get(key)
assert(homecoming.j.resume())
assert.equal(homecoming.d.line.sets[0].status,'spent')
assert(homecoming.d.line.rack.dry>.46)
assert.equal(homecoming.d.wildlife.falls.down,now)
assert(homecoming.j.begin())
assert.equal(records.get(key+'.previous'),spent)
assert.deepEqual(homecoming.d.line,{sets:[],rack:null})
assert.deepEqual([homecoming.d.stores.chest.snare,homecoming.d.stores.chest.boxTrap],[2,1])

// A v6 snapshot from a6ddf2a contains all three traps, a partly dried
// hide and trout of two ages. The new larder comes after the camp cache.
const trappingSave=readFileSync(new URL('fixtures/trapping-v6.json',import.meta.url),'utf8')
rejectsEdits(trappingSave,[
  p=>p.stores.larder=emptyStock(),
  p=>p.stores.pack.driedHare=1,
  p=>p.camps[0].stock.driedMushrooms=1,
  p=>p.stores.chest.berries=Number.MAX_SAFE_INTEGER,
  p=>p.reach.landing.raw=-1,
  p=>p.stores.chest.raw=.5,
  p=>p.freshness.push({}),
  p=>p.freshness[0].trout[0]=720.25,
  p=>p.freshness[0].berries=[],
  p=>p.freshness[4].trout=[]
])
records.set(key,trappingSave)
const provisioner=boot()
assert(provisioner.j.resume(),provisioner.j.error)
assert.equal(records.get(key+'.v6'),trappingSave)
assert.deepEqual(JSON.parse(records.get(key)),expectedCurrent(JSON.parse(trappingSave)))
const cellar=provisioner.d.stores
assert.deepEqual(foodDates(cellar.pack).trout,[825,849])
assert.deepEqual(foodDates(cellar.pack).hare,[1569,1569])
assert.deepEqual(foodDates(provisioner.d.camps[0].stock).trout,[825])
assert.equal(provisioner.d.storage.at(-1),cellar.larder)
cellar.putBy('raw')
cellar.putBy('bread')
assert(cellar.addFood('driedHare',1,129))
assert(cellar.addFood('driedBerries',1,129))
assert(cellar.addFood('driedMushrooms',1,129))
cellar.transfer('driedBerries',1,true,cellar.larder)
cellar.transfer('driedMushrooms',1,true,provisioner.d.camps[0].stock,true)
cellar.transfer('driedHare',1,true,provisioner.d.reach.fork)
assert.equal(cellar.larder.raw,3)
assert.equal(cellar.larder.bread,2)
// Ageing accrues at minute boundaries. A reload during the final
// fraction of a minute must leave the portions exactly as they were.
provisioner.d.body.minutes=129.5
foodDates(cellar.pack).hare[0]=129.25
foodDates(cellar.larder).raw[0]-=.75
assert(provisioner.j.save(),provisioner.j.error)
const provisions=records.get(key)
const winter=boot()
assert(winter.j.resume(),winter.j.error)
assert.deepEqual(winter.d.stores,cellar)
assert.deepEqual(winter.d.storage,provisioner.d.storage)
assert.equal(winter.d.spoiled,0)
assert.equal(winter.d.stores.remaining(winter.d.stores.pack,'hare',129.5),1)
assert(winter.j.save(),winter.j.error)
assert.equal(records.get(key),provisions)
assert.equal(records.get(key+'.v6'),trappingSave)
winter.d.env.setWeather('clear')
winter.d.env.temperature=12
assert.equal(winter.d.advance(0,'idle',.5),.5)
assert.equal(winter.d.stores.pack.hare,1)
assert.equal(winter.d.spoiled,1)
rejectsEdits(provisions,[
  p=>p.stores.larder.wood=1,
  p=>p.stores.larder.driedBerries++,
  p=>p.freshness.at(-1).raw.reverse(),
  p=>p.freshness.at(-1).raw[0]=0,
  p=>p.freshness.at(-1).raw[0]='1000',
  p=>p.freshness.at(-1).raw[2]=2160+131,
  p=>p.freshness.at(-1).bread=[],
  p=>p.freshness.at(-1).driedBerries=[],
  p=>p.freshness[4].driedMushrooms=[],
  p=>p.freshness[2].driedHare=[],
  p=>delete p.freshness[1].raw
])
// Saved by de5ce23 after collecting branches in both regions. A stump
// still has one log beside it, and the second tree has one axe mark.
const oldStores=readFileSync(new URL('fixtures/provisions-v7.json',import.meta.url),'utf8')
rejectsEdits(oldStores,[p=>p.woodland=newWoodland()])
records.set(key,oldStores)
const woodcutter=boot(),earlier=JSON.parse(oldStores)
assert.match(woodcutter.j.description,/Woodland/)
assert.equal(records.get(key),oldStores)
assert(woodcutter.j.resume(),woodcutter.j.error)
assert.equal(records.get(key+'.v7'),oldStores)
assert.deepEqual(JSON.parse(records.get(key)),expectedCurrent(earlier))
const {woodland}=woodcutter.d,stamp=Math.floor(earlier.body.minutes)
assert.deepEqual(woodland.brush,{4:stamp,79:stamp,101:stamp,1000:stamp})
const sites=Object.keys(woodland.falls)
assert(sites.length>=2)
for(const fall of Object.values(woodland.falls))assert.deepEqual(fall,{stage:'fallen',at:stamp})
// Save a partially worked site, a depleted one and some wind exposure.
woodland.falls[sites[0]].stage='log'
woodland.falls[sites[1]].stage='spent'
assert.equal(woodcutter.d.advance(0,'rest',150),150)
assert(woodcutter.j.save(),woodcutter.j.error)
const timber=records.get(key)
const woodsman=boot()
assert(woodsman.j.resume(),woodsman.j.error)
assert.deepEqual(woodsman.d.woodland,woodland)
assert.deepEqual(woodsman.d.stores.records,earlier.stores.records)
assert(woodsman.j.save(),woodsman.j.error)
assert.equal(records.get(key),timber)
assert.equal(records.get(key+'.v7'),oldStores)
assert(woodsman.j.begin())
assert.deepEqual(woodsman.d.woodland,newWoodland())
assert.deepEqual(woodsman.d.stores.records,{})
rejectsEdits(timber,[
  p=>delete p.woodland,
  p=>p.woodland=null,
  p=>p.woodland.home.timber=-1,
  p=>p.woodland.crossing.twigs='1',
  p=>p.woodland.brush[4]=p.body.minutes+1,
  p=>p.woodland.brush[4]=.5,
  p=>p.woodland.brush[99999]=0,
  p=>delete p.woodland.brush[79],
  p=>p.woodland.falls[99999]={stage:'log',at:0},
  p=>p.woodland.falls[sites[0]].stage='tree',
  p=>p.woodland.falls[sites[1]].at=-1,
  p=>p.woodland.falls[sites[1]].at=Math.ceil(p.body.minutes)+1
])
// A v7 camp and its loose log may occupy two of the initial clearings.
// Upgrade those coordinates without dropping fresh timber on top of them.
const occupied=JSON.parse(oldStores)
const reserved=['home','crossing'].map(r=>windfallSites.find(p=>p.region===r&&woodland.falls[p.id]))
assert(reserved.every(Boolean))
for(const [i,target] of [occupied.camps[0],occupied.drops[0]].entries()){
  const {x,z,region}=reserved[i]
  Object.assign(target,{x,z,region})
}
records.set(key,JSON.stringify(occupied))
const camper=boot()
assert(camper.j.resume(),camper.j.error)
for(const site of reserved)assert(!camper.d.woodland.falls[site.id])
assert.deepEqual(camper.d.camps,occupied.camps)
assert.deepEqual(camper.d.drops,occupied.drops)
// A v8 journey saved at the canoe from 38a7640, with berries at camp
// and at the landing, dated food on the cool shelf and a trimmed windfall.
const v8=readFileSync(new URL('fixtures/woodland-v8.json',import.meta.url),'utf8')
rejectsEdits(v8,[
  p=>p.reach.winterPost=emptyStock(),
  p=>p.freshness.splice(-1,0,foodDates(emptyStock()))
])
records.set(key,v8)
const expedition=boot()
assert.match(expedition.j.description,/High Water/)
assert.equal(records.get(key),v8)
assert(expedition.j.resume(),expedition.j.error)
assert.equal(records.get(key+'.v8'),v8)
assert.deepEqual(JSON.parse(records.get(key)),expectedCurrent(JSON.parse(v8)))
const {reach:upper,stores:gear,camps,drops}=expedition.d
assert.deepEqual(foodDates(camps[0].stock).berries,[8785])
assert.deepEqual(foodDates(upper.landing).berries,[8785])
assert.deepEqual(foodDates(gear.larder).driedBerries,[90584.57424])
assert.deepEqual(upper.winterPost,{...emptyStock(),shot:5,bread:1,tinder:1})
const carried=gear.pack.shot
gear.transfer('shot',5,false,upper.winterPost)
gear.transfer('shot',5,false,upper.winterPost)
assert.equal(gear.pack.shot,carried+5)
assert.equal(upper.winterPost.shot,0)
gear.transfer('rod',1,true,upper.winterPost)
gear.transfer('berries',1,false,upper.landing)
gear.transfer('berries',1,true,upper.winterPost)
assert.deepEqual(foodDates(upper.winterPost).berries,[8785])
// A camp and loose load beyond the former crossing bounds.
Object.assign(camps[0],{region:'crossing',x:64,z:-45})
Object.assign(drops[0],{region:'crossing',x:-55,z:68})
expedition.scene.relocate(false,{x:76,z:-37},Math.PI,'crossing')
assert(expedition.j.save(),expedition.j.error)
const extended=records.get(key)
const revisit=boot()
assert(revisit.j.resume(),revisit.j.error)
assert.deepEqual(revisit.root,expedition.root)
assert.deepEqual(revisit.d.camps,camps)
assert.deepEqual(revisit.d.drops,drops)
assert.equal(revisit.d.stores.pack.shot,carried+5)
assert.equal(revisit.d.reach.winterPost.shot,0)
assert.equal(revisit.d.reach.winterPost.rod,1)
assert.deepEqual(foodDates(revisit.d.reach.winterPost).berries,[8785])
assert.equal(revisit.d.reach.landing.berries,0)
assert.equal(records.get(key+'.v8'),v8)
assert(revisit.j.save(),revisit.j.error)
assert.equal(records.get(key),extended)
rejectsEdits(extended,[
  p=>delete p.reach.winterPost,
  p=>p.stores.pack.rod=1,
  p=>p.reach.winterPost.shot=-1,
  p=>p.freshness.at(-2).berries=[],
  p=>p.position.x=1001,
  p=>p.drops[0].x=-1001,
  p=>p.camps[0].z=1201
])
// Version ten knows every harvested tree but has no weather history.
// Keep the old site ledger and the original bytes in case of a rollback.
const ten=JSON.parse(extended)
ten.version=10
delete ten.changes
delete ten.conversations
delete ten.market
delete ten.stores.quality
records.set(key,JSON.stringify(ten))
const fromTen=boot()
assert(fromTen.j.resume(),fromTen.j.error)
assert.equal(records.get(key+'.v10'),JSON.stringify(ten))
assert.deepEqual(JSON.parse(records.get(key)),JSON.parse(extended))
rejectsEdits(JSON.stringify(ten),[p=>p.changes=new Day().changes])
rejectsEdits(extended,[
  p=>delete p.changes,
  p=>p.changes.home.stress=-1,
  p=>p.changes.home.soak=1.1,
  p=>p.changes.home.flush=p.body.minutes+1,
  p=>p.changes.crossing.gale={at:0,seed:-1,bearing:0,force:1},
  p=>p.changes.crossing.gale={at:p.body.minutes+1,seed:5,bearing:0,force:1},
  p=>p.changes.cuts['tree-999999999']=0,
  p=>p.changes.picked['mushrooms-999999999']=0,
  p=>p.changes.banks.collected=[]
])
// Upgrading a lived-in region must preserve its history. Looking at the
// Continue entry alone leaves the old file and its backups untouched.
const eleven=JSON.parse(extended)
eleven.version=11
delete eleven.conversations
delete eleven.market
delete eleven.stores.quality
eleven.changes.home.stress=.37
const priorJourney=JSON.stringify(eleven)
records.set(key,priorJourney)
const village=boot()
assert.match(village.j.description,/High Water/)
assert.equal(records.get(key),priorJourney)
assert(!records.has(key+'.v11'))
assert(village.j.resume(),village.j.error)
assert.equal(records.get(key+'.v11'),priorJourney)
assert.deepEqual(JSON.parse(records.get(key)),{...eleven,stores:{...eleven.stores,quality:new Day().stores.quality},version:13,market:new Day().market,conversations:{}})
assert.deepEqual(village.d.conversations,{})

// Include winter's full roster, zero and fractional minutes, all topics,
// and a repeat visit. A bad live update leaves the last good save intact.
const subjects=['hello','personal','road','river','shelter','weather','work','fish','woods','neighbour']
const visits=village.d.conversations
for(const [i,person] of roster(1,true).entries()){
  visits[person.name]={at:i?village.d.body.minutes:0,topic:subjects[i%subjects.length]}
}
visits['Ruth Moss']={at:.375,topic:'fish'}
assert(village.j.save(),village.j.error)
const withVisits=records.get(key)
assert.deepEqual(JSON.parse(withVisits).conversations,visits)
visits['Ruth Moss'].at=NaN
assert.equal(village.j.save(),false)
assert.equal(records.get(key),withVisits)
const remembered=boot()
assert(remembered.j.resume(),remembered.j.error)
assert.deepEqual(remembered.d.conversations,JSON.parse(withVisits).conversations)
assert.deepEqual(remembered.d.changes,eleven.changes)
assert(remembered.j.begin(),remembered.j.error)
assert.deepEqual(remembered.d.conversations,{})
assert.deepEqual(JSON.parse(records.get(key)).conversations,{})
assert.equal(records.get(key+'.previous'),withVisits)
assert.equal(records.get(key+'.v11'),priorJourney)
rejectsEdits(priorJourney,[p=>p.conversations={}])
rejectsEdits(withVisits,[
  p=>delete p.conversations,
  p=>p.conversations=[],
  p=>p.conversations=null,
  p=>p.conversations={Ruth:{at:0,topic:'fish'}},
  p=>p.conversations={['__proto__']:{at:0,topic:'fish'}},
  p=>p.conversations['Ruth Moss']=null,
  p=>p.conversations['Ruth Moss'].at=-1,
  p=>p.conversations['Ruth Moss'].at=p.body.minutes+.01,
  p=>p.conversations['Ruth Moss'].at='0',
  p=>p.conversations['Ruth Moss'].topic='unknown',
  p=>p.conversations['Ruth Moss'].topic=['fish'],
  p=>p.conversations['Ruth Moss'].text='yesterday'
])
// Upgrade a journey with a real High Water camp, partially depleted
// wintering post and perishable queues. Never seed East Hollow twice.
const previousNine=JSON.parse(extended)
previousNine.version=9
delete previousNine.changes
delete previousNine.conversations
delete previousNine.market
delete previousNine.stores.quality
delete previousNine.expedition
records.set(key,JSON.stringify(previousNine))
const trek=boot()
assert(trek.j.resume(),trek.j.error)
assert.equal(records.get(key+'.v9'),JSON.stringify(previousNine))
assert.deepEqual(JSON.parse(records.get(key)),JSON.parse(extended))
trek.scene.relocate(true,{x:.3,z:1.1},1.2,'home')
prepare(trek.d)
const trekRoute=trek.d.expedition
assert.equal(trekRoute.camps.length,4)
assert.equal(trekRoute.camps[3].stock.hide,3)
assert(trek.j.save(),trek.j.error)
const trail=new Day(),book=journal(trail)
assert(book.resume(),book.error)
assert(!trail.inside)
const path=trail.expedition,cache=path.camps[0],east=path.camps[3]
path.x=cache.x;path.z=cache.z
trail.stores.transfer('hide',1,false,east.stock,true)
assert.equal(east.stock.hide,2)
assert(trail.stores.addFood('berries',1,trail.body.minutes))
trail.stores.transfer('berries',1,true,cache.stock,true)
assert.equal(cache.stock.berries,1)
cache.fire={fuel:70,embers:1,intensity:.5}
path.out=false
assert(book.save(),book.error)
const returned=records.get(key),unpacked=boot()
assert(unpacked.j.resume(),unpacked.j.error)
assert(unpacked.d.inside)
assert.deepEqual(unpacked.root,trek.root)
assert.equal(unpacked.d.expedition.camps[3].stock.hide,2)
assert.deepEqual(foodDates(unpacked.d.expedition.camps[0].stock),foodDates(cache.stock))
unpacked.d.advance(1,'idle',2)
assert(unpacked.d.expedition.camps[0].fire.fuel<70)
prepare(unpacked.d)
assert.equal(unpacked.d.expedition.camps[3].stock.hide,2)
rejectsEdits(returned,[
  p=>p.expedition.camps.pop(),
  p=>p.expedition.camps[1].x++,
  p=>p.expedition.camps[0].stock.gun++,
  p=>p.expedition.camps[0].stock.berries++,
  p=>p.expedition.camps[1].bed=true,
  p=>p.expedition.camps[2].cover=true,
  p=>p.expedition.camps[1].fire.intensity=2,
  p=>p.expedition.x=1001,
  p=>p.expedition.brush=16,
  p=>p.expedition.heading=0,
  p=>p.expedition.started=-1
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
console.log('v1–11 migrations, conversation history, expedition caches, gear, camps, wintering post, fishing, trapping, larder, woodland, fractional spoilage, backups and invalid storage passed')

// The currency, stock ledger and bed pass did not exist before version 13.
localStorage.getItem=k=>records.get(k)??null
const v12=JSON.parse(extended)
v12.version=12
delete v12.market
delete v12.stores.quality
const oldBytes=JSON.stringify(v12)
records.set(key,oldBytes)
const migrant=boot()
assert(migrant.j.resume(),migrant.j.error)
assert.equal(records.get(key+'.v12'),oldBytes)
assert.deepEqual(migrant.d.market,new Day().market)
migrant.d.stores.quality.straps=true
migrant.d.market.purse=39
migrant.d.market.lots['store/buy-shot']={used:4,at:0}
migrant.d.market.bedUntil=migrant.d.body.minutes+120
assert(migrant.j.save(),migrant.j.error)
const reopened=boot()
assert(reopened.j.resume(),reopened.j.error)
assert(reopened.d.stores.quality.straps)
assert.deepEqual(reopened.d.market,migrant.d.market)
rejectsEdits(records.get(key),[
  p=>delete p.market,
  p=>p.stores.durability.axe=-1,
  p=>p.stores.quality.wool=1,
  p=>p.market.purse=-1,
  p=>p.market.lots['store/buy-shot'].used=999,
  p=>p.market.bedUntil=p.body.minutes+5000
])
console.log('Version 12 backup, purse, stock, lodging and invalid ledgers passed')
