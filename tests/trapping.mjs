// Exercise the real controls and animation completions on the stepped clock.
// Skip long walks, sleep indoors for unattended intervals, and supply a
// berry and deer hide. The hunting test obtains the latter from a buck.
import {walkRoute} from './walk-route.mjs'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright-core'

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
  // Location changes in stepped mode can take less wall time than the
  // HUD's 70 ms scan interval. Let the same prompt as live play render.
  await page.waitForTimeout(90)
  await page.evaluate(()=>{
    window.boreal.ui.update()
    window.boreal.draw()
  })
  await page.waitForTimeout(350)
  await page.screenshot({path:out+'/'+name+'.jpg',quality:93,scale:'css'})
}
const state=()=>page.evaluate(()=>{
  const {day,play,ui}=window.boreal
  const {pack,chest,equipped}=day.stores
  return {pack,chest,equipped,insulation:day.body.insulation,screen:ui.screen,active:play.active?.id,
    minutes:day.body.minutes,sets:day.line.sets,rack:day.line.rack}
})
const resume=async()=>{
  await page.evaluate(()=>{
    const {saves,ui}=window.boreal
    if(!saves.resume())throw Error(saves.error)
    ui.close()
  })
  const result=await state()
  assert(!result.active)
  return result
}
const visit=id=>page.evaluate(({id,zoom})=>{
  const {play,ui,day,step}=window.boreal
  ui.close()
  if(day.inside)play.relocate(false)
  const site=play.sites.find(s=>s.id===id)
  if(!site?.stand)throw Error('Missing stance for '+id)
  play.relocate(false,site.stand,site.stand.yaw)
  if(zoom)document.querySelector('canvas').dispatchEvent(new WheelEvent('wheel',{deltaY:-610}))
  for(let i=0;i<12;i++)step(1/30)
  if(!play.nearby().some(s=>s.id===id))throw Error('Site unavailable at '+id)
},{id,zoom:!!out})
const sleep=hours=>page.evaluate(hours=>{
  const {day,play}=window.boreal
  play.relocate(true)
  // Isolate the passage of time from the need to eat and drink between
  // consecutive nights. Still run the real clock, weather and fires.
  Object.assign(day.body,{rate:0,unlimited:true,invulnerable:true})
  const elapsed=day.advance(0,'sleep',hours*60)
  if(elapsed<hours*60-.001)throw Error('Sleep interrupted by '+day.body.danger)
},hours)
const start=async verb=>{
  await page.evaluate(()=>window.boreal.ui.close())
  await page.keyboard.press('e')
  if((await state()).screen==='action'){
    const option=page.locator('[data-action='+verb+']')
    const next=page.locator('#verbs .another')
    for(let i=0;i<5&&!await option.count()&&await next.count();i++)await next.tap()
    assert.equal(await option.count(),1,verb+' missing from '+await page.locator('#verbs').innerText())
    assert(!await option.evaluate(b=>b.classList.contains('blocked')),await option.innerText())
    await option.tap()
  }
  assert.equal((await state()).active,verb)
}
const advance=async(progress=1)=>{
  await page.evaluate(progress=>{
    const {day,play,step}=window.boreal
    if(!play.active)throw Error('Expected an action')
    for(let i=0;i<900&&play.active;i++){
      if(progress<1&&play.progress>=progress)return
      step(1/30)
    }
    if(day.body.cause)throw Error(day.body.cause)
    if(play.active||progress<1)throw Error('Did not reach '+progress+' on '+play.active?.id)
  },progress)
  return state()
}
const perform=async(verb,shot='',at=.5)=>{
  await start(verb)
  if(shot&&(out||verb==='setSnare'||verb==='checkTrap'||verb==='prepareHide')){
    await advance(at)
    if(out)await capture(shot)
    else await page.evaluate(()=>window.boreal.draw())
  }
  return advance()
}

try{
  await page.goto((process.env.URL||'http://localhost:4173/')+'?test&survival')
  await page.waitForFunction(()=>window.boreal?.ui)
  await page.evaluate(()=>{
    const {day,play}=window.boreal
    day.env.setWeather('clear')
    day.env.setHour(7)
    day.env.temperature=18
    play.relocate(true,play.room.sites.find(s=>s.kind==='chest').stand)
  })
  assert.equal((await perform('chest')).screen,'chest')
  await tap('[data-item=snare]')
  await capture('trap-kit')
  await tap('[data-do=trapKit]')
  await tap('.bk-close')
  const kit=await state()
  assert(kit.pack.snare===2&&kit.pack.boxTrap===1&&!kit.chest.snare&&!kit.chest.boxTrap)
  assert.deepEqual((await resume()).pack,kit.pack)

  // Find the first run from the cabin on foot, in the ordinary camera.
  await page.evaluate(()=>window.boreal.play.relocate(false))
  await walkRoute(page,[[-4.17,1],[0,1],[3,-.45],[6,-1.75],[6.8,-5],[5,-9],[3.5,-14],[2.82,-15.14]])
  await capture('falls-bank')
  if(out)await page.mouse.wheel(0,-610)
  await start('setSnare')
  await advance(.4)
  await tap('#interact')
  const cancelled=await state()
  assert(!cancelled.active&&!cancelled.sets.length)
  assert.deepEqual(cancelled.pack,kit.pack)
  const placed=await perform('setSnare','set-snare')
  assert.deepEqual(placed.pack,{...kit.pack,snare:1})
  assert.equal(placed.sets.length,1)
  assert.equal(placed.sets[0].run,'falls')
  assert.equal(placed.sets[0].status,'armed')
  assert.deepEqual((await resume()).sets,placed.sets)
  await tap('#satchelBtn')
  await tap('[data-do=trapline]')
  assert.match(await page.locator('#folio').innerText(),/falls/i)
  await capture('trapline')
  await page.keyboard.press('Escape')
  await sleep(10)
  await visit('run-falls')
  assert.equal((await state()).sets[0].status,'caught')
  await capture('snared')
  await start('takeCatch')
  await advance(.42)
  assert(await page.evaluate(()=>window.boreal.saves.save()))
  const mid=await resume()
  assert.equal(mid.sets[0].status,'caught')
  assert.deepEqual(mid.pack,placed.pack)
  const taken=await perform('takeCatch','retrieve-hare',.66)
  assert.equal(taken.sets[0].status,'sprung')
  assert.deepEqual(taken.pack,{...placed.pack,hare:1,pelt:1})
  const restored=await resume()
  assert.deepEqual(restored.pack,taken.pack)
  assert.equal(restored.sets[0].status,'sprung')
  assert(await page.evaluate(()=>{
    const {play}=window.boreal
    return !play.nearby().some(s=>play.tools.choices(s).some(c=>!c.reason&&['takeCatch','dress'].includes(c.id)))
  }),'The same hare could be recovered twice')
  const reset=await perform('resetTrap')
  assert.equal(reset.sets[0].status,'armed')
  const recovered=await perform('packTrap')
  assert(!recovered.sets.length)
  assert.deepEqual(recovered.pack,{...taken.pack,snare:2})
  console.log('Snare, journal, interrupted setting and retrieval, one catch, reset and recovery passed')

  await page.evaluate(()=>{const {day}=window.boreal;day.stores.addFood('berries',1,day.body.minutes)})
  await visit('run-overlook')
  const box=await perform('setBox','set-box')
  assert.equal(box.sets[0].kind,'boxTrap')
  assert(!box.pack.boxTrap&&!box.sets[0].bait)
  const baited=await perform('baitTrap','bait',.51)
  assert.deepEqual(baited.pack,{...box.pack,berries:box.pack.berries-1})
  assert((await resume()).sets[0].bait)
  const checked=await perform('checkTrap','check-box',.56)
  assert.equal(checked.sets[0].status,'armed')
  const packed=await perform('packTrap')
  assert(!packed.sets.length)
  assert.deepEqual(packed.pack,recovered.pack)
  console.log('Box placement, bait, inspection and packing passed')

  await page.evaluate(()=>window.boreal.play.relocate(false))
  await walkRoute(page,[[-4.17,1.17],[-6.39,1.24]])
  if(out)await page.mouse.wheel(0,-610)
  await start('preparePelt')
  await advance(.55)
  await page.keyboard.press('e')
  const stopped=await state()
  assert(!stopped.active&&!stopped.rack)
  assert.deepEqual(stopped.pack,packed.pack)
  const pelt=await perform('preparePelt','stretch-pelt',.74)
  assert.equal(pelt.rack.kind,'pelt')
  assert.deepEqual(pelt.pack,{...packed.pack,pelt:0})
  await sleep(2)
  const drying=await state()
  assert(drying.rack.dry>0&&drying.rack.dry<1)
  assert(await page.evaluate(()=>window.boreal.saves.save()))
  assert.deepEqual((await resume()).rack,drying.rack)
  await sleep(14)
  await visit('hide-frame')
  assert.equal((await state()).rack.dry,1)
  await capture('dried-pelt')
  const fur=await perform('finishHide','finish-pelt')
  assert.equal(fur.rack,null)
  assert.deepEqual(fur.pack,{...pelt.pack,wood:pelt.pack.wood-1,fur:1})
  assert.deepEqual((await resume()).pack,fur.pack)

  await page.evaluate(()=>{window.boreal.day.stores.pack.hide++})
  const hide=await perform('prepareHide','scrape-hide',.24)
  assert.equal(hide.rack.kind,'hide')
  assert.deepEqual(hide.pack,fur.pack)
  if(out){
    await page.mouse.wheel(0,-610)
    await walkRoute(page,[[-5.66,1.48]])
    await capture('hide-frame')
    await tap('#satchelBtn')
    await tap('[data-do=trapline]')
    await capture('drying')
    await page.keyboard.press('Escape')
  }
  await sleep(30)
  await visit('hide-frame')
  assert.equal((await state()).rack.dry,1)
  const leather=await perform('finishHide','finish-hide')
  assert.equal(leather.rack,null)
  assert.equal(hide.pack.hare,1)
  assert.deepEqual(leather.pack,{...hide.pack,hare:0,wood:hide.pack.wood-1,leather:1},
    'The untreated hare spoiled during the 30-hour wait for the hide')
  const sewn=await perform('sewLining','sew-lining')
  assert.deepEqual(sewn.pack,{...leather.pack,leather:0,fur:0,lining:1})
  await tap('#satchelBtn')
  await tap('[data-item=lining]')
  await tap('[data-do=equip]')
  await capture('lining')
  await tap('.bk-close')
  const equipped=await resume()
  assert.deepEqual(equipped.pack,sewn.pack)
  assert(equipped.equipped.lining&&Math.abs(equipped.insulation-.86)<.001)
  await page.evaluate(()=>window.boreal.step(1/30))
  await capture('wearing')
  assert.deepEqual(errors,[])
  console.log('Drying, resumed work, fur and buckskin, sewing, insulation and persistent equipment passed')
}finally{await browser.close()}
