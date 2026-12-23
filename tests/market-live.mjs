import assert from 'node:assert/strict'
import {setup} from './high-browser.mjs'
const {page,at,close}=await setup(844,390,true)
page.setDefaultTimeout(90000)
const tap=q=>page.tap(q)
const run=()=>page.evaluate(()=>{
  const {step,play,day,ui}=window.boreal
  for(let n=0;play.active&&n<800;n++)step(1/30)
  if(play.active)throw Error('Still '+play.active.id)
  return {screen:ui.screen,...day.market,hunger:day.body.hunger,warmth:day.body.warmth,
    minutes:day.body.minutes,pack:day.stores.pack,condition:day.stores.durability}
})
async function visit(x,z,h=10){
  await at(x,z,h)
  await page.evaluate(()=>{const {ui,step}=window.boreal;step(0);ui.action()})
  if(await page.locator('[data-action=market]').count())await tap('[data-action=market]')
  const s=await run()
  assert.equal(s.screen,'market')
  const clipped=await page.evaluate(()=>['[data-confirm]','[data-leave]'].map(q=>{
    const r=document.querySelector(q).getBoundingClientRect()
    return !r.width||!r.height||r.top<0||r.left<0||r.right>innerWidth||r.bottom>innerHeight
  }))
  assert.deepEqual(clipped,[false,false])
  return s
}
const picture=async id=>{
  if(process.env.GALLERY)await page.evaluate(()=>window.boreal.draw())
  if(process.env.GALLERY)await page.screenshot({path:process.env.GALLERY+'/'+id+'.jpg',quality:87})
}
const offer=async id=>{await tap('[data-offer='+id+']');await tap('[data-confirm]');return run()}
try{
  await visit(369.38,976.84)
  await tap('[data-offer=buy-bread]')
  await tap('[data-quantity=more]')
  await picture('store')
  await tap('[data-confirm]')
  assert.equal((await run()).pack.bread,4)
  assert.equal((await run()).purse,16)
  await tap('[data-leave]')
  const entry=await page.evaluate(()=>JSON.parse(localStorage.getItem('boreal.survival.test')))
  assert.equal(entry.market.purse,16)
  assert.equal(entry.market.lots['store/buy-bread'].used,2)
  assert.equal(entry.stores.pack.bread,4)
  await page.goto(page.url()+'&title')
  await page.waitForFunction(()=>window.boreal?.saves)
  await page.evaluate(()=>{
    const {saves,ui}=window.boreal
    if(!saves.resume())throw Error(saves.error)
    ui.close()
  })
  const restored=await run()
  assert.equal(restored.purse,16)
  assert.equal(restored.pack.bread,4)
  await page.setViewportSize({width:390,height:844})
  await page.evaluate(()=>{window.boreal.day.stores.pack.pelt=1})
  await visit(378,987.05)
  await picture('wharf')
  await tap('[data-leave]')
  await page.evaluate(()=>{window.boreal.day.stores.pack.pelt=0})
  await page.setViewportSize({width:960,height:540})
  const moon=()=>visit(356.52,969.48,19)
  await moon()
  await page.evaluate(()=>Object.assign(window.boreal.day.body,{hunger:72,warmth:30,wetness:70}))
  await tap('[data-offer=stew]')
  await picture('tavern')
  await tap('[data-confirm]')
  const meal=await run()
  assert(meal.hunger<=19&&meal.purse===11,JSON.stringify(meal))
  await picture('common-room')
  await moon()
  const room=await offer('bed')
  assert(room.purse===2&&room.bedUntil>room.minutes)
  await moon()
  const stove=await offer('warm')
  assert(stove.minutes-room.minutes>=29.9&&stove.warmth>55,JSON.stringify(stove))
  await at(350.6,968.3,21)
  await page.evaluate(()=>{const {ui,step}=window.boreal;step(0);ui.action()})
  await tap('[data-action=bed]')
  assert.equal((await run()).screen,'sleep')
  assert.match(await page.locator('#folio').innerText(),/Bed paid/i)
  await page.locator('.menu-choice').filter({hasText:'Sleep until'}).tap()
  const dawn=await run()
  assert.equal(dawn.purse,2)
  assert.equal(dawn.bedUntil,0)
  await page.evaluate(()=>{
    const {day}=window.boreal
    day.stores.durability.axe=26
    day.stores.durability.knife=47
    day.market.purse=86
  })
  await visit(338.33,985.1)
  await tap('[data-offer=repair-axe]')
  await picture('smith')
  const done=await offer('repair-axe')
  assert.equal(done.condition.axe,100)
  assert.equal(done.purse,83)
  await tap('#satchelBtn')
  await tap('[data-item=knife]')
  await picture('satchel')
  await tap('[data-do=care]')
  await page.evaluate(()=>{
    const {step,play}=window.boreal
    for(let i=0;i<42;i++)step(1/30)
    if(!play.active)throw Error('Care finished early')
  })
  await picture('care')
  await page.evaluate(()=>window.boreal.play.cancel(true))
  const interrupted=await run()
  assert.equal(interrupted.condition.knife,47)
  assert(interrupted.minutes>done.minutes&&interrupted.minutes<done.minutes+20)
  await tap('#satchelBtn')
  await tap('[data-item=knife]')
  await tap('[data-do=care]')
  const repaired=await run()
  assert.equal(repaired.condition.knife,100)
  assert.equal(repaired.purse,83)
  assert(Math.abs(repaired.minutes-interrupted.minutes-20)<.01)
  await page.setViewportSize({width:844,height:390})
  await page.evaluate(()=>{const {day,ui}=window.boreal;day.env.speed=.45;ui.open('chart')})
  await tap('.atlas-page [data-prev]')
  await page.waitForTimeout(410)
  assert.match(await page.locator('.atlas-note').innerText(),/Wanted/i)
  await picture('orders')
  console.log('Smith, interrupted field work and free satchel repair passed')
  console.log('Touch trade, portrait stall, tavern meal, stove and prepaid overnight stay passed')
}finally{await close()}
