// Production controller, animation clock, terrain worker and local journal.
// Staging the stops keeps this focused on the harvest ledger while
// high-walk.mjs covers continuous journeys between distant windows.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {setup} from './high-browser.mjs'

const {page,at,ready,close}=await setup(844,390,true)
// Three off-trail sites east of the cut road across two 24 m cells.
const tree='tree-111055',stick='branches-111311',cap='mushrooms-211055'
const first=tree+'-a',second=tree+'-b'
const ids=[tree,stick,cap,first,second]
const read=()=>page.evaluate(ids=>{
  const {play,day,player:p}=window.boreal
  const {supplies,stream}=play.crossing().outer
  const sites=supplies.sites.filter(s=>ids.includes(s.id))
  return {x:p.x,z:p.z,pack:day.stores.pack,ledger:day.stores.records,
    sites:Object.fromEntries(sites.map(({id,kind,x,z,disabled,stand})=>[id,{kind,x,z,disabled,stand}])),
    evicted:stream.evicted,count:stream.count}
},ids)
async function face(id){
  await page.evaluate(id=>{
    const {play}=window.boreal,c=play.crossing()
    const site=c.outer.supplies.sites.find(s=>s.id===id)
    if(!site||site.disabled)throw Error('Missing available '+id)
    const {x,z,yaw}=site.stand??{x:site.x,z:site.z-(site.kind==='tree'?1.4:.64),yaw:0}
    if(!c.passable(x,z))throw Error('Blocked stance at '+id)
    play.relocate(false,{x,z},yaw,'crossing')
  },id)
  await ready()
}
// Do not invoke effects or edit the ledger. Inspect the real contact cue
// and ensure each action changes the record exactly once during playback.
async function use(id,verb,stop=false){
  const result=await page.evaluate(({id,verb,stop})=>{
    const {day,play,step}=window.boreal
    const site=play.nearby().find(s=>s.id===id)
    if(!site)throw Error('Missing '+id+' from contextual actions')
    const action=play.tools.choices(site).find(c=>c.id===verb)
    if(!action?.cue||!play.start(action,site))throw Error(verb+' failed · '+(action?.reason??'unavailable'))
    const changes=[]
    let stage=day.stores.records[id]??0
    for(let frame=0;frame<420&&play.active;frame++){
      step(1/30)
      const next=day.stores.records[id]??0
      if(next!==stage){
        changes.push({at:play.progress,stage:next})
        stage=next
      }
      if(stop&&play.progress>.16){play.cancel();break}
    }
    if(play.active)throw Error('Unfinished '+verb)
    return {verb,cue:action.cue,changes}
  },{id,verb,stop})
  console.log(id,result)
  assert.equal(result.changes.length,stop?0:1)
  if(!stop)assert(result.changes[0].at>0&&result.changes[0].at<1,'Expected a mid-clip change')
}
async function shoot(name){
  if(!process.env.OUT)return
  mkdirSync(process.env.OUT,{recursive:true})
  await page.evaluate(()=>window.boreal.draw())
  await page.screenshot({path:process.env.OUT+'/'+name+'.jpg',quality:94})
}
async function save(){
  await page.evaluate(()=>{
    const {saves}=window.boreal
    if(!saves.save())throw Error(saves.error)
  })
}
async function restore(expected){
  const loaded=await page.evaluate(()=>{
    const {ui,saves,player:p,day}=window.boreal
    if(!saves.resume())throw Error(saves.error)
    ui.close()
    return [p.x,p.z,day.region]
  })
  assert.deepEqual(loaded,[expected.x,expected.z,'crossing'],'Restored in the wrong place')
  await ready()
}
try{
  await at(-484,-396)
  const before=await read()
  assert.equal(Object.keys(before.sites).length,ids.length)
  await face(stick)
  await use(stick,'branches',true)
  assert.deepEqual((await read()).pack,before.pack)
  await use(stick,'branches')
  await face(cap)
  await use(cap,'mushrooms')
  const harvested=await read()
  assert.deepEqual(harvested.pack,{...before.pack,branches:before.pack.branches+3,
    tinder:before.pack.tinder+1,mushrooms:before.pack.mushrooms+2})
  for(const k of [stick,cap])assert(harvested.sites[k].disabled)
  await face(tree)
  await use(tree,'chop',true)
  for(let n=1;n<=3;n++){
    await use(tree,'chop')
    const state=await read()
    assert.equal(state.ledger[tree],n)
    assert(state.sites[first].disabled&&state.sites[second].disabled)
    assert.equal(state.sites[tree].disabled,n===3)
  }
  await page.evaluate(()=>{for(let i=0;i<90;i++)window.boreal.step(1/30)})
  assert.equal((await read()).sites[tree].kind,'trunk')
  await face(tree)
  await page.evaluate(()=>{for(let i=0;i<18;i++)window.boreal.step(.04)})
  await shoot('trunk')
  await use(tree,'buck',true)
  assert.equal((await read()).ledger[tree],3)
  await use(tree,'buck')
  const timber=await read()
  assert.equal(timber.ledger[tree],4)
  assert(timber.sites[tree].disabled&&!timber.sites[first].disabled&&!timber.sites[second].disabled)
  await save()
  await shoot('two-logs')
  await at(390,116)
  const across=await read()
  assert.equal(Object.keys(across.sites).length,0)
  assert(across.evicted-timber.evicted>=timber.count)
  // Relocating auto-saves. Return from that distant save, then revisit
  // the cut itself. A local hare should leave fresh running prints.
  const hare=await page.evaluate(()=>{
    const {day,step}=window.boreal
    const a=day.wildlife.hazel
    if(!a)throw Error('Missing Hazel gap hare')
    const x=a.x,z=a.z
    for(let i=0;i<120;i++)step(1/30)
    return {x:a.x,z:a.z,moved:Math.hypot(a.x-x,a.z-z),tracks:a.tracks.filter(t=>t.dash).length}
  })
  console.log('Hare at Hazel gap',hare)
  assert(hare.moved>1&&hare.tracks>=1)
  await save()
  await restore(across)
  const restored=await read()
  assert.deepEqual(restored.ledger,timber.ledger)
  const animal=await page.evaluate(()=>window.boreal.day.wildlife.hazel)
  assert.deepEqual([animal.x,animal.z],[hare.x,hare.z])
  assert.equal(animal.tracks.filter(t=>t.dash).length,hare.tracks)
  await at(timber.x,timber.z)
  const back=await read()
  assert.deepEqual(back.sites,timber.sites)
  assert.deepEqual(back.ledger,timber.ledger)
  assert.deepEqual(back.pack,harvested.pack)
  await face(first)
  await use(first,'log')
  await shoot('carried')
  const lifted=await read()
  assert.equal(lifted.pack.log,1)
  assert(lifted.sites[first].disabled&&!lifted.sites[second].disabled)
  await save()
  // Rebuild the scene and journal in a fresh document. The title flag
  // prevents the test harness from creating a new save on startup.
  await page.goto(page.url()+'&title')
  await page.waitForFunction(()=>window.boreal?.ui)
  await restore(lifted)
  const loaded=await read()
  assert.deepEqual(loaded.ledger,lifted.ledger)
  assert.deepEqual(loaded.sites,lifted.sites)
  assert.deepEqual(loaded.pack,lifted.pack)
  console.log('Gathering, interruption, timber, eviction and reload passed')
}finally{await close()}
