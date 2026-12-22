// A two-night field integration fixture. Stage named sites and a mild
// forecast, then use the survival controller, clock and saves. The separate
// high-walk test covers long-distance navigation between sites.
import assert from 'node:assert/strict'
import {setup} from './high-browser.mjs'
import {mkdirSync} from 'node:fs'
const {page,at,ready,close}=await setup(900,506,true)
const dir=process.env.OUT
async function capture(name){
  if(!dir)return
  mkdirSync(dir,{recursive:true})
  await page.evaluate(()=>window.boreal.draw())
  await page.screenshot({path:dir+'/'+name+'.jpg',quality:91})
}
async function act(id){
  const result=await page.evaluate(id=>{
    const {day,play,step,ui,player:p}=window.boreal
    const {stores,body}=day
    const ensure=(v,label)=>{if(!v)throw Error(id+' '+label+' '+[p.x,p.z,body.danger,document.querySelector('#message').textContent])}
    function finish(){
      for(let k=0;k<1550&&play.active;k++){
        if(play.fishing.stage==='bite')play.fishing.strike()
        step(.05)
      }
      ensure(!play.active&&!body.cause,'work failed')
    }
    ui.close()
    function start(s,verb){
      const c=s&&play.tools.choices(s).find(c=>c.id===verb)
      ensure(c&&!c.reason&&play.start(c,s),c?.reason||'missing action')
    }
    const near=play.nearby()
    if(id==='fish'){
      for(let i=0;i<6&&!stores.pack.trout;i++){
        start(near.find(s=>s.bank),'fish');finish()
      }
      ensure(stores.pack.trout===1,'trout')
    }else if(id==='pitch'){
      const pitch=play.scout('canvas')[0]
      ensure(pitch&&play.pitch(pitch),'siting')
    }else if(id==='sleep'){
      const site=near.find(s=>s.kind==='bed')
      ensure(site&&play.start(play.tools.sleep(480),site),'bedroll')
    }else if(id==='clean')ensure(play.start(play.tools.clean()),'board')
    else if(id==='sip')ensure(play.start(play.tools.sip()),'water')
    else if(['bread','roastTrout','dried'].includes(id))ensure(play.start(play.tools.meal(id)),'meal')
    else {
      const target=near.find(s=>play.tools.choices(s).some(c=>c.id===id))
      start(target,id)
    }
    finish()
    return [Math.round(body.minutes),stores.pack.trout,stores.pack.roastTrout,day.days,body.health]
  },id)
  console.log(id,...result)
  return result
}
try{
  await at(-188.37,-408,17,213)
  await page.evaluate(()=>{
    const {day}=window.boreal
    day.stores.takeCampKit()
    day.stores.transfer('rod',1,false)
    day.env.temperature=16;day.env.speed=.45
  })
  await act('fill')
  await act('fish')
  await at(-197,-402,18,213)
  await page.evaluate(()=>{const e=window.boreal.day.env;e.temperature=16;e.speed=.45})
  await act('clean')
  await act('pitch')
  await act('light')
  await act('fuel')
  await act('boil')
  const cooked=await act('roast')
  assert.equal(cooked[2],1)
  await page.evaluate(()=>{
    const {day,saves}=window.boreal
    day.stores.transfer('bread',1,true,day.camps[0].stock,true)
    if(!day.camps[0].stock.bread||!saves.save())throw Error(saves.error||'no cache')
  })
  await capture('lake-camp')
  await act('roastTrout');await act('sip');await act('sleep')
  await capture('first-light')
  const night=await page.evaluate(()=>{
    const {day,saves}=window.boreal
    if(!saves.save())throw Error(saves.error)
    return [day.camps[0].x,day.camps[0].z,day.body.minutes]
  })
  await page.evaluate(()=>{
    const {play,day}=window.boreal
    play.relocate(false,{x:653,z:-323},0,'crossing')
    if(!day.camps[0].stock.bread)throw Error('Cache lost on departure')
  })
  await ready()
  await page.evaluate(()=>{
    const {play,day}=window.boreal
    play.relocate(false,day.camps[0],0,'crossing')
    history.replaceState(null,'','?test&survival&title')
  })
  await page.reload()
  await page.waitForFunction(()=>window.boreal?.ui)
  await page.evaluate(()=>{
    const {day,saves,ui}=window.boreal
    if(!saves.resume())throw Error(saves.error)
    ui.close();day.env.temperature=17
  })
  await ready()
  const next=await page.evaluate(()=>{
    const {day,player:p}=window.boreal
    const c=day.camps[0]
    if(!c.stock.bread||Math.hypot(p.x-c.x,p.z-c.z)>1||!c.cover)throw Error('Camp lost')
    day.stores.transfer('bread',1,false,c.stock,true)
    return [c.x,c.z,day.body.minutes]
  })
  assert.deepEqual(next,night)
  for(let i=0;i<3;i++){
    await page.evaluate(()=>window.boreal.day.advance(0,'rest',300))
    if(i===1){await act('bread');await act('sip')}
  }
  await act('dried')
  const later=await act('sleep')
  assert(later[0]-night[2]>=1379&&later[4]>90)
  await act('pack')
  assert(await page.evaluate(()=>{
    const {day,saves}=window.boreal
    return !day.camps.length&&day.stores.pack.canvas&&day.stores.pack.bedroll&&saves.save()&&saves.resume()&&!day.camps.length
  }))
  await at(164,516,10,210,'downpour',.98)
  await page.evaluate(()=>{
    const {play,player:p,saves}=window.boreal
    const c=play.crossing()
    c.move(.12,0)
    if(p.x!==164||!saves.save()||!saves.resume())throw Error('Dangerous wade')
    for(let i=0;i<120;i++)c.move(-.1,0)
    if(p.x>157.6)throw Error('Could not back out')
  })
  console.log('Remote camp, dated food, cache, crossing and reload passed')
}finally{await close()}
