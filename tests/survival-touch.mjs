// Run against the production preview with node tests/survival-touch.mjs.
// Chromium emulates touch and landscape viewports. Only the native select
// picker uses selectOption, as headless Chromium has no OS picker to tap.
import {strict as assert} from 'node:assert'
import {chromium} from 'playwright-core'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:667,height:375}})
const cdp=await page.context().newCDPSession(page)
const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
page.setDefaultTimeout(60000)
const tap=selector=>page.locator(selector).tap()
const choose=name=>page.locator('.menu-choice').filter({hasText:name}).tap()
const tick=(n=1)=>page.evaluate(n=>{
  const g=window.boreal
  for(let i=0;i<n;i++)g.step(1/30)
  const {day,play,ui}=g
  return {...g.state(),yaw:play.root.rotation.y,screen:ui.screen,active:play.active?.id,inside:day.inside,
    minutes:day.body.minutes,stamina:day.body.stamina,hunger:day.body.hunger,
    pack:day.stores.pack,chest:day.stores.chest,equipped:day.stores.equipped}
},n)
async function centre(sel,id){
  const r=await page.locator(sel).boundingBox()
  assert(r,'Visible '+sel)
  return {x:r.x+r.width/2,y:r.y+r.height/2,id}
}
async function hud(width,height){
  await page.setViewportSize({width,height})
  await page.waitForFunction(w=>window.innerWidth===w,width)
  const faults=await page.evaluate(()=>{
    const errors=[],controls=[]
    for(const id of ['conditionDials','dayDial','satchelBtn','menu','stick','run','interact']){
      const el=document.getElementById(id)
      if(el.hidden&&id==='interact')continue
      const r=el.getBoundingClientRect()
      if(r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight||
          r.width<44||r.height<44)errors.push(id+' outside the viewport or too small')
      if(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))errors.push(id+' obscured')
      for(const [key,b] of controls)if(r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top)errors.push(id+' overlaps '+key)
      controls.push([id,r])
    }
    if(window.scrollY||window.scrollX)errors.push('Unwanted scroll')
    return errors
  })
  assert.deepEqual(faults,[],width+' × '+height+' touch controls')
  console.log('Checked landscape HUD',width,height)
}
async function travel(place){
  await tap('#menu')
  await choose('Developer')
  if(!await page.locator('#diagnostics').evaluate(d=>d.open))await tap('#diagnostics summary')
  await page.locator('#locationTest').selectOption(place)
  await tap('#relocateTest')
  assert.equal(await page.innerText('#testResult'),'At '+place)
  await tap('#close')
  await page.waitForFunction(name=>{
    window.boreal.step(1/30)
    const prompt=document.getElementById('interact')
    return !prompt.hidden&&prompt.getAttribute('aria-label')?.toLowerCase().includes(name)
  },place.toLowerCase())
  assert((await tick()).inside)
}
try{
  await page.goto((process.env.URL||'http://localhost:4173/')+'?test&survival&title')
  await page.waitForFunction(()=>window.boreal?.ui.title,null,{timeout:120000})
  await choose('New game')
  await choose('Field guide')
  assert.match(await page.innerText('.menu-guide'),/stick/i)
  await choose('Back')
  await choose('Begin')
  const start=await tick()
  assert(!start.screen)
  await hud(667,375)
  await tap('#run')
  const stick=await centre('#stick',1)
  const drag={x:stick.x+44,y:stick.y-23,id:1}
  await touch('touchStart',stick)
  await touch('touchMove',drag)
  const moved=await tick(22)
  assert(moved.x>1.5&&moved.z<0&&moved.stamina<start.stamina,'Stick and running')
  // Nearby interactions rescan at a lower frequency than motion.
  await page.waitForFunction(()=>{
    window.boreal.step(0)
    return document.getElementById('interact').innerText.includes('Gather')
  })
  await hud(667,375)
  const action=await centre('#interact',2)
  await touch('touchStart',drag,action)
  await touch('touchEnd',drag)
  await touch('touchEnd')
  const gathering=await tick()
  assert.equal(gathering.active,'branches','Second thumb triggers gathering')
  assert.equal(gathering.pack.branches,start.pack.branches,'No pre-cue reward')
  const done=await tick(180)
  assert.equal(done.pack.branches,start.pack.branches+3)
  assert(!done.active)
  await tap('#run')
  await tap('#conditionDials')
  assert.equal((await tick()).screen,'status')
  assert.equal(await page.locator('.bk-stat').count(),6)
  await tap('[data-open=satchel]')
  await tap('[data-category=Tools]')
  await tap('[data-item=axe]')
  await tap('[data-do=equip]')
  const packed=await tick(120)
  assert(packed.equipped.axe)
  assert.equal(packed.minutes,done.minutes,'No clock passage in journal')
  await tap('[data-category=Food]')
  await tap('[data-item=bread]')
  await tap('[data-do=eat]')
  assert.equal((await tick()).pack.bread,packed.pack.bread)
  const fed=await tick(180)
  assert.equal(fed.pack.bread,packed.pack.bread-1)
  assert(fed.hunger<packed.hunger)
  console.log('New game, multi-touch pickup, journal and eating passed')

  await hud(844,390)
  await tap('#menu')
  await choose('River sketch')
  const pages=['The river country','At the fork','Long Lake','Wintering post','Beaver flats','Old Burn']
  for(const title of pages){
    assert.equal(await page.innerText('.chart-notes h3'),title)
    assert.equal(await page.locator('.chart-ink').count(),1)
    await tap('.chart-turn [data-next]')
  }
  assert.equal(await page.innerText('.chart-notes h3'),pages[0])
  await tap('.chart-close')
  assert.equal((await tick(60)).screen,'pause')
  await choose('Resume')
  await page.keyboard.press('m')
  await page.keyboard.press('ArrowLeft')
  assert.equal(await page.innerText('.chart-notes h3'),pages.at(-1))
  await page.keyboard.press('m')
  assert(!(await tick(0)).screen)
  console.log('Six river sketches, paging and return to play passed')

  await tap('#menu')
  await choose('Settings')
  await choose('Detail')
  assert.equal(await page.inputValue('#quality'),'low')
  await choose('Scale')
  assert.equal(await page.inputValue('#scale'),'0.8')
  await choose('Touch controls')
  assert(!await page.isChecked('#mobile'))
  await choose('Touch controls')
  await choose('Back')
  assert.equal((await tick(60)).minutes,fed.minutes,'Pause freezes time')
  await choose('Resume')
  await travel('Hearth')
  await tap('#interact')
  assert.equal((await tick()).active,'light')
  assert.equal((await tick(270)).pack.branches,done.pack.branches-1)
  await tap('#interact')
  const picker=await tick()
  assert.equal(picker.screen,'action','Touch release must not dismiss the hearth picker or start work')
  assert(!picker.active)
  await tap('#verbs [aria-label=Close]')
  await travel('Chest')
  await hud(844,390)
  await tap('#interact')
  await tick(60)
  assert.equal((await tick()).screen,'chest')
  await tap('[data-category=Food]')
  await tap('[data-item=raw]')
  await tap('[data-do=one]')
  const taken=await tick()
  assert.equal(taken.pack.raw,1)
  assert.equal(taken.chest.raw,fed.chest.raw-1)
  await tap('[data-source=pack]')
  await tap('[data-category=Food]')
  await tap('[data-item=raw]')
  await tap('[data-do=one]')
  const stored=await tick()
  assert.equal(stored.pack.raw,0)
  assert.equal(stored.chest.raw,fed.chest.raw)
  await tap('.bk-close')
  console.log('Settings, developer travel and chest transfers passed')

  await travel('Bed')
  await hud(932,430)
  // Turn away from the bed to exercise the automatic alignment on approach.
  const atBed=await centre('#stick',1)
  await touch('touchStart',atBed)
  await touch('touchMove',{...atBed,x:atBed.x+34,y:atBed.y+16})
  await tick(6)
  await touch('touchEnd')
  assert(Math.abs((await tick(15)).yaw)>.4)
  await tap('#interact')
  assert.equal((await tick()).screen,'action','Touch release must leave the picker open')
  await page.locator('#verbs').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
  await tap('[data-action=bed]')
  // The scrollable action list uses a browser click after touch release.
  // Let that click close the picker before advancing the frozen game clock.
  await page.locator('#verbs').waitFor({state:'detached',timeout:5000})
  const bed=await tick(60)
  assert.equal(bed.screen,'sleep')
  await tap('[aria-label="One hour less"]')
  assert.equal(await page.innerText('.rest-hours output'),'7 hours')
  await choose('Sleep until')
  const sleeping=await tick(240)
  assert.equal(sleeping.active,'sleep')
  const stand=await page.evaluate(()=>window.boreal.play.sites.find(t=>t.kind==='bed').stand)
  assert(Math.hypot(sleeping.x-stand.x,sleeping.z-stand.z)<.01,'Settled at bed')
  assert(Math.cos(sleeping.yaw-stand.yaw)>.999,'Correct bedtime orientation')
  console.log('Mid-sleep position and yaw',sleeping.x,sleeping.z,sleeping.yaw)
  const waking=await tick(360)
  assert(!waking.active)
  // Sitting down, lying back and getting up advance at normal speed.
  // The selected duration is accelerated only while he is actually asleep.
  const elapsed=waking.minutes-bed.minutes
  assert(elapsed>=420&&elapsed<420+20*.45,'Seven hours plus ordinary transitions, got '+elapsed+' min')
  await tap('#satchelBtn')
  assert.equal((await tick()).screen,'satchel')
  await tap('.bk-close')
  await tap('#menu')
  await choose('Save & return to title')
  await choose('Continue')
  const resumed=await tick()
  assert(resumed.inside&&!resumed.screen&&resumed.equipped.axe)
  assert.equal(resumed.pack.branches,done.pack.branches-1)
  assert.deepEqual(errors,[])
  console.log('Bed, sleep duration, save and continue passed')
}finally{await browser.close()}
