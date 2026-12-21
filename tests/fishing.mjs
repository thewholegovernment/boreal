// Check the playable chain from the cabin chest through a cast, a missed
// strike, a landed catch and the smoking fire. Only approach travel is skipped.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(120000)
const tap=selector=>page.locator(selector).tap()
// A sole action starts directly. Fishing and fire menus may share a bank
// with drinking water, a bench or another nearby interaction.
const start=async verb=>{
  await page.evaluate(()=>window.boreal.ui.close())
  await page.keyboard.press('e')
  if(await page.evaluate(()=>window.boreal.ui.screen==='action')){
    const action=page.locator('[data-action='+verb+']')
    const next=page.locator('#verbs .another')
    for(let i=0;i<3&&!await action.count()&&await next.count();i++)await next.tap()
    assert.equal(await action.count(),1,verb+' missing')
    assert(!await action.evaluate(b=>b.classList.contains('blocked')),await action.innerText())
    await action.tap()
  }
  assert.equal((await until('now')).active,verb)
}
// The test clock only runs on step(). Stop on the exact frame of a bite,
// independent of the wall time it takes Chromium to deliver the input.
const until=(stage='done')=>page.evaluate(stage=>{
  const {play,day,step,ui}=window.boreal
  if(stage!=='now'){
    if(!play.active)throw Error('No active action before '+stage)
    ui.close()
    for(let i=0;i<1200&&play.active;i++){
      if(typeof stage==='number'?play.progress>=stage:play.fishing.stage===stage)break
      step(1/30)
    }
    if(play.active&&stage==='done')throw Error(play.active.id+' never finished')
  }
  if(day.body.cause)throw Error(day.body.cause)
  const {pack,chest}=day.stores
  const site=play.sites.find(s=>s.kind==='fish')
  return {pack,chest,minutes:day.body.minutes,fuel:day.fire.fuel,screen:ui.screen,
    fresh:day.stores.remaining(pack,'trout',day.body.minutes),
    smoked:day.stores.remaining(pack,'smoked',day.body.minutes),
    blocked:site&&play.tools.choices(site).find(c=>c.id==='fish')?.reason,
    pool:site&&day.fishing[site.id],active:play.active?.id,stage:play.fishing.stage}
},stage)
const cancel=async()=>{
  await page.evaluate(()=>window.boreal.play.cancel(true))
  const state=await until('now')
  assert(!state.active)
  return state
}
const bite=async()=>{
  for(let n=0;n<4;n++){
    await start('fish')
    const line=await until('bite')
    if(line.stage==='bite')return line
    assert(!line.active,'Line never settled')
  }
  assert.fail('No bite in four casts')
}
try{
  await page.goto((process.env.URL||'http://localhost:4173/')+'?test&survival')
  await page.waitForFunction(()=>window.boreal?.ui)
  await page.evaluate(()=>{
    const {day,play}=window.boreal
    day.env.setWeather('clear')
    day.env.temperature=16
    play.relocate(true,play.room.sites.find(s=>s.kind==='chest').stand)
  })
  await start('chest')
  assert.equal((await until()).screen,'chest')
  await tap('[data-item=rod]')
  await tap('[data-do=one]')
  await tap('[data-item=raw]')
  await tap('[data-do=one]')
  await tap('[data-item=wood]')
  await tap('[data-do=one]')
  await tap('.bk-close')
  const kit=await until('now')
  assert(kit.pack.rod===1&&!kit.chest.rod)
  const frozen=await page.evaluate(()=>{
    const {day,play,ui}=window.boreal
    play.relocate(false)
    const site=play.sites.find(s=>s.kind==='fish')
    // From the path at the near end of the bridge, driftwood and the
    // river share the action menu. Cast from here to test the approach.
    const start={x:11.32,z:-2.48}
    if(!play.nav.open(start.x,start.z))throw Error('Blocked bridge approach')
    play.relocate(false,start,site.stand.yaw)
    if(play.nearby()[0]?.id!==site.id)throw Error('Fishing hidden behind driftwood')
    ui.close()
    day.env.ice=1
    const blocked=play.tools.choices(site).find(c=>c.id==='fish')
    day.env.ice=0
    return blocked.reason
  })
  assert.match(frozen,/ice|frozen/i)
  await start('fish')
  const waiting=await until('wait')
  assert.equal(waiting.stage,'wait')
  assert.equal(waiting.pool.attempts,1)
  const drift=await until(.25)
  assert(drift.minutes>waiting.minutes)
  assert.deepEqual((await cancel()).pack,kit.pack)

  await bite()
  const missed=await until()
  assert(!missed.pack.trout&&!missed.pool.returns.length,'Missed the window')
  await bite()
  await page.keyboard.press('e')
  assert.equal((await until('haul')).stage,'haul')
  const lost=await cancel()
  assert(!lost.pack.trout&&!lost.pool.returns.length,'Released before landing')
  await bite()
  await tap('#interact')
  const landing=await until('land')
  assert(landing.stage==='land'&&!landing.pack.trout,'Catch awarded before the landing cue')
  const caught=await until()
  assert.equal(caught.pack.trout,1)
  assert.equal(caught.pool.returns.length,1)
  assert(caught.fresh>0)
  let full=caught
  for(let n=2;n<=3;n++){
    await bite()
    await page.keyboard.press('e')
    full=await until()
    assert.equal(full.pack.trout,n)
    assert.equal(full.pool.returns.length,n)
  }
  assert.match(full.blocked,/pool rest/i)
  assert(await page.evaluate(()=>window.boreal.saves.resume()))
  const restored=await until('now')
  assert.deepEqual(restored.pool,full.pool)
  assert.deepEqual(restored.pack,full.pack)
  assert.match(restored.blocked,/pool rest/i)
  console.log('Ice, missed strike, release, touch and keyboard catches, pool limit and restore passed')

  const clean=async()=>{
    await tap('#satchelBtn')
    await tap('[data-item=trout]')
    await tap('[data-do=clean]')
    return until()
  }
  const dressed=await clean()
  assert(dressed.pack.trout===full.pack.trout-1&&dressed.pack.dressed===1)
  await page.evaluate(()=>window.boreal.play.relocate(false,{x:3,z:.58}))
  await start('light')
  const lit=await until()
  assert(lit.fuel>0)
  for(let i=0;i<3;i++){
    await start('fuel')
    await until()
  }
  const fed=await until('now')
  assert(fed.fuel>100)
  await start('smoke')
  await until(.42)
  const stopped=await cancel()
  assert.deepEqual(stopped.pack,fed.pack)
  assert(stopped.minutes>fed.minutes&&stopped.fuel<fed.fuel)
  await start('smoke')
  const saved=await until()
  assert(saved.pack.smoked===1&&!saved.pack.dressed)
  assert(saved.minutes-stopped.minutes>=89.99&&saved.minutes-stopped.minutes<95)
  await clean()
  await start('roast')
  const roast=await until()
  assert(roast.pack.roastTrout===1&&!roast.pack.dressed)
  await start('dry')
  const cured=await until()
  assert(!cured.pack.raw&&cured.pack.dried===kit.pack.dried+1)
  assert(await page.evaluate(()=>window.boreal.saves.resume()))
  const pantry=await until('now')
  assert.deepEqual(pantry.pack,cured.pack)
  assert(pantry.fresh>0&&pantry.smoked>pantry.fresh)
  await page.evaluate(minutes=>{
    const {day,ui,step}=window.boreal
    ui.close()
    day.advance(0,'idle',minutes)
    step(1/30)
  },pantry.fresh+1)
  const expired=await until('now')
  assert(!expired.pack.trout&&!expired.fresh)
  assert(expired.pack.roastTrout===1&&expired.pack.smoked===1&&expired.smoked<pantry.smoked)
  assert.deepEqual(errors,[])
  console.log('Cleaning, interrupted smoking, smoked fish, roast, dried venison, restore and spoilage passed')
}finally{await browser.close()}
