// Exercise the public controls with a fresh journey. Walk to the first
// blowdown, try both ways to bring wood home, then work in High Water.
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {walkRoute} from './walk-route.mjs'

const out=process.env.OUT
if(out)await mkdir(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
page.setDefaultTimeout(120000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const tap=selector=>page.locator(selector).tap()
const capture=async name=>{
  if(!out)return
  await page.waitForTimeout(100)
  await page.evaluate(()=>{
    window.boreal.ui.update()
    window.boreal.draw()
  })
  await page.waitForTimeout(350)
  await page.screenshot({path:out+'/'+name+'.jpg',quality:94,scale:'css'})
}
const state=()=>page.evaluate(()=>{
  const {day,play,ui}=window.boreal
  const {stores,body,woodland}=day
  return {pack:stores.pack,minutes:body.minutes,falls:woodland.falls,
    active:play.active?.id,screen:ui.screen,nearby:play.nearby().map(s=>s.id)}
})
const resume=async()=>{
  await page.evaluate(()=>{
    const {saves,ui,step}=window.boreal
    if(!saves.resume())throw Error(saves.error)
    ui.close()
    step(1/30)
  })
  return state()
}
const start=async id=>{
  await page.keyboard.press('e')
  if((await state()).screen==='action'){
    const pick=page.locator('[data-action='+id+']')
    const next=page.locator('#verbs .another')
    for(let i=0;i<6&&!await pick.count()&&await next.count();i++)await next.tap()
    assert.equal(await pick.count(),1,id+' missing from '+await page.locator('#verbs').innerText())
    assert(!await pick.evaluate(b=>b.classList.contains('blocked')),await pick.innerText())
    await pick.tap()
  }
  assert.equal((await state()).active,id)
}
const run=async(until=1)=>{
  await page.evaluate(until=>{
    const {play,step}=window.boreal
    if(!play.active)throw Error('Action did not start')
    for(let i=0;i<600&&play.active;i++){
      if(until<1&&play.progress>=until)return
      step(1/30)
    }
    if(until<1||play.active)throw Error('Failed to reach '+until)
  },until)
  return state()
}
const visit=async(id,region='home')=>page.evaluate(({id,region})=>{
  const {play,ui,step}=window.boreal
  ui.close()
  const p=(region==='home'?play.wild:play.crossing().wild).sites.find(s=>s.id==='fall-'+id)
  play.relocate(false,p.stand,p.stand.yaw,region)
  // Allow ordinary stamina recovery between the compressed outings.
  for(let i=0;i<360;i++)step(1/30)
},{id,region})
try{
  await page.goto((process.env.URL||'http://localhost:4173/')+'?test&survival')
  await page.waitForFunction(()=>window.boreal?.ui)
  await page.evaluate(()=>{
    const {env}=window.boreal.day
    env.setWeather('clear');env.setHour(10)
  })
  const before=await state()
  await walkRoute(page,[[-8,0],[-16.5,-.5],[-19.5,-.44],[-22.5,-.45],[-28,.5],[-35.5,.5],[-40.5264,-.192]])
  assert((await state()).nearby.includes('fall-2001'))
  await capture('west')
  await start('limb')
  const midway=await run(.69)
  assert.equal(midway.falls[2001].stage,'fallen')
  assert(midway.minutes>before.minutes+4)
  await tap('#interact')
  assert(!(await state()).active)
  await page.evaluate(()=>window.boreal.saves.save())
  const stopped=await resume()
  assert.deepEqual(stopped.pack,before.pack)
  assert.equal(stopped.falls[2001].stage,'fallen')
  if(out)await page.mouse.wheel(0,-580)
  await start('limb')
  await run(.49)
  await capture('trim')
  const cut=await run()
  assert.equal(cut.falls[2001].stage,'log')
  assert(cut.minutes-stopped.minutes>=7)
  assert.deepEqual(cut.pack,before.pack)
  assert.deepEqual((await resume()).falls,cut.falls)
  await capture('log')
  await start('hew')
  await run(.7)
  await tap('#interact')
  assert.deepEqual((await state()).pack,before.pack)
  await start('hew')
  const split=await run()
  assert.equal(split.falls[2001].stage,'spent')
  assert(!split.nearby.some(id=>id.startsWith('fall-2001')))
  assert.deepEqual(split.pack,{...before.pack,wood:before.pack.wood+7,branches:before.pack.branches+1,tinder:before.pack.tinder+1})
  assert.deepEqual((await resume()).pack,split.pack)
  console.log('Cabin walk, interrupted trimming, log recovery and interrupted field split passed')

  await page.evaluate(()=>{
    const {play,step}=window.boreal
    const chest=play.room.sites.find(s=>s.id==='chest')
    play.relocate(true,chest.stand,chest.stand.yaw)
    step(1/30)
  })
  await start('chest')
  await run()
  await tap('[data-source="pack"]')
  await tap('[data-item="wood"]')
  await tap('[data-do="all"]')
  await tap('[data-do="winter"]')
  const reserve=page.locator('.bk-hearth')
  assert.match(await reserve.innerText(),/Chest 12.*Outdoor pile 3/)
  await capture('winter-stores')
  await reserve.tap()
  assert.equal(await page.locator('[data-item=wood]').getAttribute('aria-pressed'),'true')
  await tap('.bk-close')
  await page.evaluate(()=>{
    const {env}=window.boreal.day
    env.seek(12);env.setHour(14);env.setWeather('partly');env.snow=.9;env.temperature=-9
  })
  await visit(2002)
  await capture('ridge')
  await start('limb')
  await run()
  await start('log')
  const loaded=await run()
  assert.equal(loaded.pack.log,1)
  assert.equal(loaded.falls[2002].stage,'spent')
  assert.equal((await resume()).pack.log,1)
  await capture('carry')
  await page.evaluate(()=>window.boreal.play.relocate(false,{x:-.28,z:-.31},Math.PI))
  await start('place')
  await run()
  await start('split')
  const home=await run()
  assert.equal(home.pack.wood,7)
  assert.equal(home.pack.log,0)
  assert.deepEqual((await resume()).pack,home.pack)

  await visit(2100,'crossing')
  await capture('high-water')
  await start('limb')
  const upstream=await run()
  assert.equal(upstream.falls[2100].stage,'log')
  assert.equal(upstream.falls[2001].stage,'spent')
  assert.equal(upstream.falls[2002].stage,'spent')
  assert.deepEqual((await resume()).falls,upstream.falls)
  // Leave the home region unloaded for a day of severe weather. Check
  // the new site is usable after changing regions and restoring again.
  const next=await page.evaluate(()=>{
    const {day,play,saves}=window.boreal
    const before=new Set(Object.keys(day.woodland.falls))
    day.env.setWeather('blizzard')
    day.body.rate=0
    if(day.advance(0,'rest',1440)!==1440)throw Error('Weather trial interrupted')
    play.relocate(false)
    const added=play.wild.sites.filter(s=>s.kind==='windfall'&&!s.disabled&&!before.has(String(s.windfall)))
    if(added.length!==1||!saves.save())throw Error('Expected one fresh windfall. '+saves.error)
    return added[0].windfall
  })
  const after=await resume()
  assert.equal(after.falls[2001].stage,'spent')
  assert.equal(after.falls[2002].stage,'spent')
  assert.equal(after.falls[next].stage,'fallen')
  await visit(next)
  assert((await state()).nearby.includes('fall-'+next))
  assert.deepEqual(errors,[])
  console.log('Wood reserve, winter shoulder load, block splitting, High Water and saves passed')
}finally{await browser.close()}
