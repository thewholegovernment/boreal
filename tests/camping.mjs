// A night under canvas in the cabin woods. Use the touch journal, keyboard
// shortcut and real animation cues, with the clock stepped as in crossing-camp.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(120000)
const tap=selector=>page.locator(selector).tap()
const tick=(frames=0)=>page.evaluate(frames=>{
  const {day,play,step,ui}=window.boreal
  for(let i=0;i<frames;i++)step(1/30)
  const {minutes,fatigue,wetness}=day.body
  return {minutes,fatigue,wetness,sheltered:day.sheltered,inBed:day.inBedroll,boiled:day.boiled,
    pack:day.stores.pack,chest:day.stores.chest,camps:day.camps,drops:day.drops,
    screen:ui.screen,active:play.active?.id}
},frames)
// Resolve the current site each time. Restoring the journal replaces the
// camp records, and the cabin and trail shelter have their own beds and fires.
const finish=async(kind,verb)=>{
  await page.evaluate(({kind,verb})=>{
    const {play,step,day}=window.boreal
    if(kind){
      const site=play.nearby().find(s=>s.kind===kind&&(s.camp||!['bed','fire'].includes(kind)))
      const choice=site&&play.tools.choices(site).find(c=>c.id===verb)
      if(!choice||!play.start(choice,site))throw Error(kind+' / '+verb+' unavailable: '+choice?.reason)
    }
    if(!play.active)throw Error('Expected work to start')
    for(let i=0;i<720&&play.active;i++)step(1/30)
    if(play.active||day.body.cause)throw Error('Unfinished work: '+(day.body.cause||play.active.id))
  },{kind,verb})
  return tick()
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
  await finish('chest','chest')
  await tap('[data-item=bedroll]')
  await tap('[data-do=kit]')
  await tap('[data-item=raw]')
  await tap('[data-do=one]')
  await tap('.bk-close')
  const kit=await tick()
  assert.deepEqual([kit.pack.bedroll,kit.pack.canvas,kit.pack.raw],[1,1,1])
  assert.deepEqual([kit.chest.bedroll,kit.chest.canvas],[0,0])

  await page.evaluate(()=>window.boreal.jump('Fen'))
  await page.evaluate(()=>window.boreal.play.drop('wood',2))
  const placed=await finish()
  assert.equal(placed.pack.wood,kit.pack.wood-2)
  assert.deepEqual(placed.drops.map(d=>[d.item,d.count]),[['wood',2]])
  assert(await page.evaluate(()=>window.boreal.saves.resume()))
  const ready=await finish('bundle','retrieve')
  assert.deepEqual(ready.drops,[])
  assert.deepEqual(ready.pack,kit.pack)

  await tap('#satchelBtn')
  await tap('[data-do=camp]')
  const pitch='#folio[data-screen=camp] [data-action=pitch]'
  assert.equal(await page.getAttribute('[data-style=canvas]','aria-pressed'),'true')
  assert(await page.locator(pitch).isEnabled())
  await tap('[data-style=bedroll]')
  await tap('[data-style=fire]')
  if(await page.locator('[data-next]').isEnabled())await tap('[data-next]')
  const preview=await tick(90)
  assert.equal(preview.screen,'camp')
  assert(Math.abs(preview.minutes-ready.minutes-3*.45)<.001,'Inspecting a pitch takes ordinary time')
  await tap('[data-cancel]')
  const dismissed=await tick()
  assert.deepEqual(dismissed,{...preview,screen:undefined},'Dismissing the preview must cost nothing extra')
  assert.deepEqual(dismissed,{...ready,minutes:preview.minutes,fatigue:preview.fatigue,wetness:preview.wetness},
    'Previewing a site must not spend gear or set up a camp')

  await page.keyboard.press('b')
  await tap(pitch)
  await page.evaluate(()=>{
    const {play,step}=window.boreal
    for(let i=0;i<180&&play.active&&play.progress<.2;i++)step(1/30)
  })
  const work=await tick()
  assert.equal(work.active,'pitch')
  assert(work.minutes>dismissed.minutes&&work.minutes-dismissed.minutes<18)
  await tap('#interact')
  const stopped=await tick()
  assert(!stopped.active&&!stopped.camps.length)
  assert.deepEqual(stopped.pack,ready.pack)
  await page.keyboard.press('b')
  await tap(pitch)
  const made=await finish()
  assert.equal(made.camps.length,1)
  const [camp]=made.camps
  assert(camp.bed&&camp.cover&&camp.ring&&camp.region==='home')
  assert(!made.pack.canvas&&!made.pack.bedroll)
  assert(made.minutes-stopped.minutes>=17.99)

  await page.evaluate(()=>window.boreal.day.fill())
  const lit=await finish('fire','light')
  assert(lit.camps[0].fire.fuel>0&&lit.pack.tinder===made.pack.tinder-1)
  const fed=await finish('fire','fuel')
  assert(fed.camps[0].fire.fuel>lit.camps[0].fire.fuel&&fed.pack.wood===made.pack.wood-1)
  assert((await finish('fire','boil')).boiled)
  const meal=await finish('fire','cook')
  assert(meal.pack.cooked===1&&!meal.pack.raw)
  await finish('bed','chest')
  await tap('[data-source=pack]')
  await tap('[data-item=bread]')
  await tap('[data-do=one]')
  await tap('.bk-close')
  const left=await tick()
  assert.equal(left.camps[0].stock.bread,1)
  assert.equal(left.pack.bread,kit.pack.bread-1)
  assert.deepEqual(left.chest,kit.chest)
  assert(await page.evaluate(()=>{
    const {play,day,saves}=window.boreal
    play.relocate(false,{x:-12,z:1},0,'crossing')
    return saves.resume()&&day.away&&!play.sites.some(s=>s.camp)
  }))
  assert.deepEqual((await tick()).camps,left.camps)
  await page.evaluate(()=>{
    const {play,day}=window.boreal
    play.relocate(false,day.camps[0])
    day.body.fatigue=75
    day.env.setHour(21)
    day.env.setWeather('downpour')
    day.env.temperature=13
  })
  const night=await finish('bed','bed')
  assert(night.screen==='sleep'&&night.inBed&&night.sheltered)
  await page.locator('.menu-choice').filter({hasText:'Sleep until'}).tap()
  const dawn=await finish()
  assert(dawn.minutes-night.minutes>=479.99&&dawn.minutes-night.minutes<490)
  assert(dawn.fatigue<night.fatigue&&dawn.wetness<=night.wetness+.01)
  assert(!dawn.camps[0].fire.fuel&&!dawn.camps[0].fire.embers)
  assert.match(await page.evaluate(()=>{
    const {play}=window.boreal
    const bed=play.nearby().find(s=>s.camp&&s.kind==='bed')
    return play.tools.choices(bed).find(c=>c.id==='pack').reason
  }),/cache/i)
  await finish('bed','chest')
  await tap('[data-item=bread]')
  await tap('[data-do=one]')
  await tap('.bk-close')
  const cleared=await finish('bed','pack')
  assert.deepEqual(cleared.camps,[])
  assert.deepEqual(cleared.pack,{...meal.pack,bedroll:1,canvas:1})
  assert(await page.evaluate(()=>window.boreal.saves.resume()))
  const restored=await tick()
  assert.deepEqual(restored.camps,[])
  assert.deepEqual(restored.pack,cleared.pack)
  // An open bed can take the fly later. Leaving the ring must not
  // duplicate the kit, nor discard an active fire or the unattended cache.
  await page.evaluate(()=>{
    const g=window.boreal
    g.day.env.setWeather('clear')
    g.day.env.temperature=16
    g.play.relocate(false,{x:-16,z:2.45},.4,'crossing')
  })
  await page.keyboard.press('b')
  await tap('[data-style=bedroll]')
  await tap(pitch)
  const roll=await finish()
  assert(roll.camps[0].bed&&!roll.camps[0].cover&&roll.pack.canvas)
  assert((await finish('bed','cover')).camps[0].cover)
  assert(!(await finish('bed','strike')).camps[0].cover)
  await finish('fire','light')
  const ring=await finish('bed','roll')
  assert(!ring.camps[0].bed&&ring.camps[0].fire.fuel>0)
  assert.equal(ring.pack.bedroll,1)
  await finish('fire','out')
  assert.deepEqual((await finish('fire','pack')).camps,[])

  // Fell a High Water snag, interrupt the hatchet sequence, shoulder
  // a round and verify that saved standing timber and loose loads agree.
  const cuts=await page.evaluate(()=>{
    const {day,play,step,saves}=window.boreal
    const {pack}=day.stores
    const check=(ok,id)=>{if(!ok)throw Error(id)}
    const go=p=>play.relocate(false,p,p.yaw||0,'crossing')
    const tick=n=>{for(let i=0;i<n;i++)step(1/30)}
    const work=(s,id,stop=false)=>{
      const c=play.tools.choices(s).find(o=>o.id===id)
      check(c&&play.start(c,s),id+' '+c?.reason)
      for(let i=0;i<500&&play.active;i++){
        step(1/30)
        if(stop&&play.progress>.57){play.cancel(true);break}
      }
      check(!play.active,id+' unfinished')
      tick(15)
    }
    const tree=play.sites.find(s=>s.id==='tree-1100')
    go({x:tree.x,z:tree.z+1.4,yaw:Math.PI})
    for(let i=0;i<3;i++)work(tree,'chop')
    tick(65)
    check(tree.kind==='trunk','High Water snag')
    go(tree.stand)
    work(tree,'buck')
    const log=play.sites.find(s=>s.id===tree.id+'-a')
    go(log.stand)
    work(log,'log')
    check(pack.log&&saves.resume()&&day.away&&day.stores.pack.log,'shoulder save')
    go({x:-16,z:2.45})
    work(play.nearby().find(s=>s.kind==='haul'),'drop')
    check(!day.stores.pack.log&&saves.resume()&&day.drops.length===1,'log on ground')
    const bundle=play.nearby().find(s=>s.drop)
    const before=day.stores.pack.wood
    work(bundle,'hew',true)
    check(day.drops.length===1&&before===day.stores.pack.wood,'early hatchet yield')
    const start=day.body.minutes
    work(bundle,'hew')
    check(!day.drops.length&&day.body.minutes-start>=13.99,'final cut')
    return [day.stores.pack.wood-before,day.stores.records[log.id]]
  })
  assert.deepEqual(cuts,[7,1])
  assert.deepEqual(errors,[])
  console.log('Load recovery, canvas preview, interruption, fire, cooking, cache, sleep, packing and field cutting passed')
}finally{await browser.close()}
