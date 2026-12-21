// Exercise the same storage, cooking and meal controls available in play.
// Gather both plants. Hunting and fishing have their own browser tests, so
// provide the hare and cleaned trout through the normal dated stock API.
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
const tap=async selector=>{
  const control=page.locator(selector)
  assert.equal(await control.count(),1,selector+' unavailable')
  await control.tap()
}
const item=key=>tap('[data-item='+key+']')
const action=verb=>tap('[data-do='+verb+']')
const source=stock=>tap('[data-source='+stock+']')
const capture=async name=>{
  if(!out)return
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
  const {pack,chest,larder}=day.stores
  const life=stock=>Object.fromEntries(['berries','driedBerries','driedHare','raw','hare','smoked']
    .map(key=>[key,day.stores.remaining(stock,key,day.body.minutes)]))
  return {screen:ui.screen,active:play.active?.id,hunger:day.body.hunger,minutes:day.body.minutes,
    fuel:day.fire.fuel,pack,chest,larder,carried:life(pack),stored:life(larder)}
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
const start=async verb=>{
  await page.evaluate(()=>window.boreal.ui.close())
  await page.keyboard.press('e')
  if((await state()).screen==='action'){
    const pick=page.locator('[data-action='+verb+']')
    const next=page.locator('#verbs .another')
    for(let i=0;i<5&&!await pick.count()&&await next.count();i++)await next.tap()
    assert.equal(await pick.count(),1,verb+' missing from '+await page.locator('#verbs').innerText())
    assert(!await pick.evaluate(b=>b.classList.contains('blocked')),await pick.innerText())
    await pick.tap()
  }
  assert.equal((await state()).active,verb)
}
const advance=async(progress=1)=>{
  await page.evaluate(progress=>{
    const {day,play,step}=window.boreal
    if(!play.active)throw Error('Expected an action')
    for(let i=0;i<1200&&play.active;i++){
      if(progress<1&&play.progress>=progress)return
      step(1/30)
    }
    if(day.body.cause)throw Error(day.body.cause)
    if(play.active||progress<1)throw Error('Failed to reach '+progress+' on '+play.active?.id)
  },progress)
  return state()
}
const perform=async verb=>{
  await start(verb)
  return advance()
}
const cabinet=async id=>{
  await page.evaluate(id=>{
    const {play,ui}=window.boreal
    ui.close()
    const site=play.room.sites.find(s=>s.id===id||s.kind===id)
    if(!site?.stand)throw Error('No stance for '+id)
    play.relocate(true,site.stand,site.stand.yaw)
    if(!play.nearby().includes(site))throw Error('Unreachable '+id)
  },id)
  if(id==='larder')await capture('shelves')
  assert.equal((await perform(id)).screen,'chest')
}
const sleep=async(minutes,winter=false)=>{
  await page.evaluate(({minutes,winter})=>{
    const {day,ui,saves}=window.boreal
    ui.close()
    if(!day.inside)throw Error('Expected to be in the cabin')
    if(winter){
      day.env.seek(15)
      day.env.setWeather('clear')
      day.env.temperature=-12
    }
    // The long interval isolates food aging from the need to eat and
    // drink. The ordinary clock, temperature and stock updates still run.
    day.body.rate=0
    const elapsed=day.advance(0,'sleep',minutes)
    if(elapsed<minutes-.001)throw Error('Interrupted by '+day.body.danger)
    if(!saves.save())throw Error(saves.error)
  },{minutes,winter})
  return state()
}

try{
  await page.goto((process.env.URL||'http://localhost:4173/')+'?test&survival')
  await page.waitForFunction(()=>window.boreal?.ui)
  await page.evaluate(()=>{
    const {env}=window.boreal.day
    env.setWeather('clear')
    env.setHour(8)
    env.temperature=14
  })
  await cabinet('chest')
  await item('wood')
  await action('all')
  await item('raw')
  const before=await state()
  await action('one')
  await action('putBy')
  await tap('.bk-close')
  const supplies=await state()
  assert.equal(supplies.pack.raw,1)
  assert.equal(supplies.larder.raw,before.chest.raw-1)
  assert(!supplies.chest.raw)
  assert.equal(supplies.carried.raw,supplies.stored.raw)
  for(const kind of ['berries','mushrooms']){
    await page.evaluate(kind=>{
      const {play}=window.boreal
      play.relocate(false)
      const plant=play.sites.find(t=>t.kind===kind&&!t.disabled)
      play.relocate(false,{x:plant.x,z:plant.z+.55},Math.PI)
    },kind)
    assert.equal((await perform(kind)).pack[kind],2)
  }
  await page.evaluate(zoom=>{
    const {day,play}=window.boreal
    for(const [key,n] of [['hare',2],['dressed',1]]){
      if(!day.stores.addFood(key,n,day.body.minutes))throw Error('No room for '+key)
    }
    play.relocate(false,{x:3,z:.58})
    if(zoom)document.querySelector('canvas').dispatchEvent(new WheelEvent('wheel',{deltaY:-590}))
  },!!out)
  await perform('light')
  for(let i=0;i<5;i++)await perform('fuel')
  const ready=await state()
  await start('dryBerries')
  await advance(.43)
  assert(await page.evaluate(()=>window.boreal.saves.save()))
  await tap('#interact')
  const stopped=await state()
  assert(!stopped.active&&stopped.minutes>ready.minutes&&stopped.fuel<ready.fuel)
  assert.deepEqual(stopped.pack,ready.pack)
  assert.deepEqual((await resume()).pack,ready.pack)
  if(out)await page.mouse.wheel(0,-590)
  for(const [verb,input,output,n,minutes] of [
    ['dryBerries','berries','driedBerries',2,60],
    ['dryMushrooms','mushrooms','driedMushrooms',2,45],
    ['smokeHare','hare','driedHare',2,75],
    ['smoke','dressed','smoked',1,90],
    ['dry','raw','dried',1,90]
  ]){
    const old=await state()
    await start(verb)
    const working=await advance(.51)
    assert.deepEqual(working.pack,old.pack)
    if(out)await capture(verb)
    else if(verb==='dryBerries')await page.evaluate(()=>window.boreal.draw())
    const done=await advance()
    assert(done.minutes-old.minutes>=minutes-.01&&done.fuel<old.fuel,verb)
    assert.deepEqual(done.pack,{...old.pack,[input]:old.pack[input]-n,[output]:old.pack[output]+n},verb)
  }
  console.log('Harvest, interrupted drying, all five outdoor rack batches and fuel passed')

  await cabinet('larder')
  await source('pack')
  assert(!await page.locator('[data-item=axe]').count(),'Larder accepted non-food equipment')
  const loaded=await state()
  for(const key of ['driedBerries','driedMushrooms','driedHare','smoked','dried']){
    await item(key)
    await action(key==='driedBerries'||key==='smoked'?'one':'all')
  }
  const stored=await state()
  assert(stored.larder.driedBerries===1&&stored.pack.driedBerries===1)
  assert(stored.larder.driedMushrooms===2&&stored.larder.driedHare===2&&stored.larder.smoked===1)
  assert.equal(stored.larder.dried,loaded.pack.dried)
  assert.equal(stored.carried.driedBerries,stored.stored.driedBerries)
  assert.equal(stored.stored.smoked,loaded.carried.smoked)
  await source('larder')
  await item('driedHare')
  assert.match(await page.locator('.bk-life').innerText(),/\d/)
  await capture('larder')
  await action('winter')
  const notes=await page.locator('#folio').innerText()
  assert.match(notes,/winter/i)
  // Nine edible portions on the shelf, four in the chest. Two raw
  // portions and the berries left in the satchel must not inflate this.
  assert.match(notes,/13 portions ready/i)
  await capture('winter-stores')
  await action('back')
  const restored=await resume()
  assert.deepEqual(restored.larder,stored.larder)
  assert.deepEqual(restored.stored,stored.stored)

  // Age the oldest portion in a stack, then discard it while keeping
  // the newest portion and its entire shelf life.
  const freshHare=()=>page.evaluate(()=>{
    const {day}=window.boreal
    if(!day.stores.addFood('hare',1,day.body.minutes))throw Error('No room for hare')
  })
  await freshHare()
  const aged=await sleep(24*60-75)
  assert(aged.carried.hare>0&&aged.carried.hare<120)
  assert(aged.stored.driedBerries>aged.carried.driedBerries)
  await freshHare()
  await tap('#satchelBtn')
  await item('hare')
  assert(await page.locator('.bk-life.bk-low').isVisible())
  await capture('use-soon')
  await action('discard')
  await action('cancel')
  assert.equal((await state()).pack.hare,2)
  await action('discard')
  await action('confirmDiscard')
  await tap('.bk-close')
  const kept=await resume()
  assert.equal(kept.pack.hare,1)
  assert.equal(kept.carried.hare,24*60)
  console.log('Larder transfers, oldest portion, freshness, discard confirmation and resume passed')

  const cold=await sleep(7*1440,true)
  assert(cold.stored.driedBerries>cold.carried.driedBerries)
  const mildRate=(restored.stored.driedBerries-aged.stored.driedBerries)/(aged.minutes-restored.minutes)
  const winterRate=(kept.stored.driedBerries-cold.stored.driedBerries)/(cold.minutes-kept.minutes)
  assert(winterRate>0&&winterRate<mildRate,'Winter should slow aging on the shelf')
  assert(cold.stored.driedHare>0&&cold.stored.smoked>0)
  const winter=await resume()
  assert.deepEqual(winter.larder,cold.larder)
  assert.deepEqual(winter.stored,cold.stored)
  await cabinet('larder')
  await item('smoked')
  await capture('winter-larder')
  await item('driedHare')
  const withdrawing=await state()
  await action('one')
  await tap('.bk-close')
  const meal=await state()
  assert(meal.pack.driedHare===1&&meal.larder.driedHare===1)
  assert.equal(meal.carried.driedHare,withdrawing.stored.driedHare)
  await tap('#satchelBtn')
  await item('driedHare')
  await action('eat')
  const fed=await advance()
  assert(!fed.pack.driedHare&&fed.hunger<meal.hunger)
  const saved=await resume()
  assert.deepEqual(saved.pack,fed.pack)
  assert.deepEqual(saved.larder,fed.larder)
  assert.deepEqual(errors,[])
  console.log('Winter stores, meal withdrawal, consumption and save recovery passed')
}finally{await browser.close()}
