// Play the entire hunt on the stepped clock. Use the journal for gear,
// keyboard and touch actions for stalking, and the real animation cues.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(120000)
const tap=selector=>page.locator(selector).tap()
const state=()=>page.evaluate(()=>{
  const {day,play,ui}=window.boreal
  const {pack,chest,loaded}=day.stores
  const {x,z,down,cleared}=day.wildlife.meadow
  const {falls}=day.wildlife
  return {pack,chest,loaded,screen:ui.screen,active:play.active?.id,
    stage:play.hunt.stage,stalking:play.hunt.stalking,steady:play.hunt.steady,reading:play.hunt.reading?.name,
    alerted:Object.values(day.wildlife).some(a=>a.down<0&&a.flee>0),
    buck:{x,z,down,cleared},hare:{down:falls.down,cleared:falls.cleared},
    minutes:day.body.minutes,hunger:day.body.hunger}
})
const until=async(stop='done')=>{
  await page.evaluate(stop=>{
    const {play,ui,step,day}=window.boreal
    ui.close()
    for(let i=0;i<1200;i++){
      if(day.body.cause)throw Error(day.body.cause)
      if(stop==='done'&&!play.active)return
      if(typeof stop==='number'&&play.active&&play.progress>=stop)return
      if(stop==='spent'&&!day.stores.loaded)return
      if(stop==='aim'&&play.hunt.stage==='aim'){
        for(let n=0;n<36;n++)step(1/30)
        return
      }
      if(!play.active)break
      step(1/30)
    }
    throw Error('Could not reach '+stop+' during '+play.active?.id+' · '+play.hunt.stage)
  },stop)
  return state()
}
const start=async verb=>{
  await page.evaluate(()=>window.boreal.ui.close())
  await page.keyboard.press('e')
  if((await state()).screen==='action'){
    const action=page.locator('[data-action='+verb+']')
    const next=page.locator('#verbs .another')
    for(let i=0;i<5&&!await action.count()&&await next.count();i++)await next.tap()
    assert.equal(await action.count(),1,verb+' unavailable')
    assert(!await action.evaluate(b=>b.classList.contains('blocked')),await action.innerText())
    await action.tap()
  }
  assert.equal((await state()).active,verb)
}
const reload=async()=>{
  await tap('#satchelBtn')
  await tap('[data-item=gun]')
  await tap('[data-do=reload]')
  assert.equal((await state()).active,'reload')
}
const resume=async()=>{
  assert(await page.evaluate(()=>window.boreal.saves.resume()))
  await page.evaluate(()=>window.boreal.ui.close())
  return state()
}
// Walk the south path using the actual camera-relative keyboard inputs.
const walk=points=>page.evaluate(points=>{
  const {player,step}=window.boreal
  const held=new Set()
  function press(code,on){
    if(held.has(code)===on)return
    if(on)held.add(code)
    else held.delete(code)
    window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
  }
  for(const [x,z] of points){
    for(let n=0;n<300;n++){
      const dx=x-player.x,dz=z-player.z
      if(Math.hypot(dx,dz)<.08)break
      const a=Math.round((Math.atan2(dx,dz)-24*Math.PI/180)*4/Math.PI)*Math.PI/4
      press('KeyA',Math.sin(a)<-.35)
      press('KeyD',Math.sin(a)>.35)
      press('KeyW',Math.cos(a)<-.35)
      press('KeyS',Math.cos(a)>.35)
      step(1/30)
    }
    if(Math.hypot(x-player.x,z-player.z)>.12)throw Error('Blocked on the south path at '+player.toArray())
  }
  for(const code of held)press(code,false)
  for(let i=0;i<12;i++)step(1/30)
},points)
const approach=async(x,z,id='meadow')=>{
  await page.evaluate(({x,z,id})=>{
    const {day,play,ui}=window.boreal,target=day.wildlife[id]
    if(!play.nav.open(x,z))throw Error('Blocked approach at '+x+', '+z)
    play.relocate(false,{x,z},Math.atan2(target.x-x,target.z-z))
    ui.close()
  },{x,z,id})
  await page.keyboard.press('q')
  assert((await state()).stalking)
}
try{
  await page.goto((process.env.URL||'http://localhost:4173/')+'?test&survival')
  await page.waitForFunction(()=>window.boreal?.ui)
  await page.evaluate(()=>{
    const {day,play}=window.boreal
    day.env.bearing=90
    day.env.setWeather('clear')
    day.env.temperature=16
    play.relocate(true,play.room.sites.find(s=>s.kind==='chest').stand)
  })
  await start('chest')
  assert.equal((await until()).screen,'chest')
  await tap('[data-item=gun]')
  await tap('[data-do=huntingKit]')
  await tap('.bk-close')
  const kit=await state()
  assert.equal(kit.pack.gun,1)
  assert.equal(kit.pack.shot,12)
  assert(!kit.loaded&&!kit.chest.gun)
  await page.evaluate(()=>window.boreal.play.relocate(false,{x:0,z:1}))
  await reload()
  await until(.64)
  await tap('#interact')
  const stopped=await state()
  assert(!stopped.active&&!stopped.loaded)
  assert.deepEqual(stopped.pack,kit.pack)
  await reload()
  const ready=await until()
  assert(ready.loaded&&ready.pack.shot===11)
  const restored=await resume()
  assert(restored.loaded)
  assert.deepEqual(restored.pack,ready.pack)
  console.log('Hunting kit, interrupted reload and loaded save passed')

  await tap('#hunt')
  assert((await state()).stalking)
  await page.keyboard.press('q')
  assert(!(await state()).stalking)
  // Approach the meadow by the tracks from the cabin. The wind blows
  // east, away from the feeding buck. Neither the herd nor its signs
  // are repositioned for this test.
  await walk([[.8,5.6]])
  await tap('#hunt')
  await walk([[.8,7.9]])
  await start('tracks')
  const tracked=await until()
  assert(tracked.loaded&&tracked.stalking)
  assert.match(tracked.reading,/deer/i)
  assert.equal(tracked.buck.down,-1)
  await walk([[.1,11.4],[-1.6,13.7]])
  await start('aim')
  assert((await until('aim')).steady)
  await page.keyboard.press('q')
  const lowered=await until()
  assert(lowered.loaded)
  assert.equal(lowered.buck.down,-1)
  assert.deepEqual(lowered.pack,ready.pack)
  if(!lowered.stalking)await tap('#hunt')
  await start('aim')
  assert((await until('aim')).steady)
  await tap('#interact')
  assert((await state()).loaded,'Shot was spent before the muzzle flash')
  const spent=await until('spent')
  assert.deepEqual(spent.pack,ready.pack)
  assert(spent.buck.down>=0&&!spent.buck.cleared)
  assert(spent.alerted,'The shot should startle nearby animals')
  await until()
  const down=await resume()
  assert(!down.loaded)
  assert.equal(down.buck.down,spent.buck.down)

  await approach(down.buck.x+1,down.buck.z)
  await start('dress')
  await until(.42)
  assert(await page.evaluate(()=>window.boreal.saves.save()))
  await page.keyboard.press('e')
  const partial=await state()
  assert(!partial.active&&!partial.buck.cleared)
  assert.deepEqual(partial.pack,ready.pack)
  const mid=await resume()
  assert(!mid.active&&!mid.buck.cleared&&!mid.loaded)
  assert.deepEqual(mid.pack,ready.pack)
  await start('dress')
  const dressed=await until()
  assert(dressed.buck.cleared)
  assert(dressed.minutes-partial.minutes>=37.99)
  assert.equal(dressed.pack.raw,ready.pack.raw+5)
  assert.equal(dressed.pack.hide,ready.pack.hide+1)
  assert.equal(dressed.pack.shot,11)
  const packed=await resume()
  assert.deepEqual(packed.pack,dressed.pack)
  assert(!packed.loaded&&packed.buck.cleared)
  assert(await page.evaluate(()=>{
    const {play}=window.boreal
    return !play.nearby().some(site=>play.tools.choices(site).some(c=>c.id==='dress'&&!c.reason))
  }),'Dressed carcass offered a second harvest after reload')
  console.log('Stalking, tracks, lowering, firing, interrupted dressing and persistence passed')

  // The meadow shot alarmed the hare too. Start this encounter with the
  // normal unalerted population and keep the actual gear from the first hunt.
  await reload()
  const rearmed=await until()
  assert(rearmed.loaded&&rearmed.pack.shot===10)
  await page.evaluate(()=>{
    const {day,play}=window.boreal
    day.wildlife={}
    play.relocate(false)
  })
  await approach(2.18,-18.68,'falls')
  await start('aim')
  const sighted=await until('aim')
  assert(sighted.steady&&sighted.hare.down===-1)
  await page.keyboard.press('e')
  const shot=await until('spent')
  assert(shot.hare.down>=0&&!shot.hare.cleared)
  assert.deepEqual(shot.pack,rearmed.pack)
  await until()
  await approach(3.9,-14,'falls')
  await start('dress')
  const skinned=await until()
  assert(skinned.hare.cleared)
  assert.deepEqual(skinned.pack,{...rearmed.pack,hare:1,pelt:1})

  await page.evaluate(()=>window.boreal.play.relocate(false,{x:3,z:.58}))
  await start('light')
  await until()
  await start('fuel')
  const fire=await until()
  await start('roastHareMeat')
  const meal=await until()
  assert(meal.minutes-fire.minutes>=14.99)
  assert.deepEqual(meal.pack,{...fire.pack,hare:0,roastHare:1})
  await tap('#satchelBtn')
  await tap('[data-item=roastHare]')
  await tap('[data-do=eat]')
  const fed=await until()
  assert(fed.hunger<meal.hunger)
  assert.deepEqual(fed.pack,{...meal.pack,roastHare:0})
  const saved=await resume()
  assert(saved.hare.cleared&&!saved.loaded)
  assert.deepEqual(saved.pack,fed.pack)
  assert.deepEqual(errors,[])
  console.log('Falls hare, pelt, roasting, eating and restored inventory passed')
}finally{await browser.close()}
