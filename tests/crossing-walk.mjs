// Against npm run preview or URL=<published URL>/ node tests/crossing-walk.mjs.
// Use real steering and the action prompts. The only scenario overrides are
// river stage and a held weather clock while checking the high-water detour.
import {strict as assert} from 'node:assert'
import {chromium} from 'playwright-core'
import {build} from 'esbuild'

const {outputFiles}=await build({
  entryPoints:['src/crossing/land.ts'],format:'esm',platform:'node',write:false,bundle:true
})
const {roads,fordZ}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const browser=await chromium.launch({
  executablePath:process.env.CHROME||'/usr/bin/chromium',
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']
})
const page=await browser.newPage({viewport:{width:844,height:390}})
page.setDefaultTimeout(120000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const ready=()=>page.waitForFunction(()=>window.boreal?.ui)
const status=()=>page.evaluate(()=>{
  const {day,state,ui,play}=window.boreal
  const {x,z}=state()
  return {x,z,away:day.away,minutes:day.body.minutes,level:day.reach.level,screen:ui.screen,
    hatchet:day.stores.pack.hatchet,homeHatchet:day.stores.chest.hatchet,
    nearby:play.nearby().map(s=>s.kind)}
})

// Invert the fixed yaw and quantize to keyboard octants. Aim for successive
// metre marks to keep bridge crossings between the two rails.
const walk=(points,blocked=false)=>page.evaluate(({points,blocked})=>{
  const {state,step,ui}=window.boreal
  const pressed=new Set()
  function hold(code,on){
    if(pressed.has(code)===on)return
    if(on)pressed.add(code)
    else pressed.delete(code)
    window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{
      code,key:code.slice(3).toLowerCase(),bubbles:true,cancelable:true
    }))
  }
  const steer=(x,z)=>{
    for(let i=0;i<100;i++){
      const p=state(),dx=x-p.x,dz=z-p.z
      if(Math.hypot(dx,dz)<.2)return
      const a=Math.round((Math.atan2(dz,dx)+24*Math.PI/180)/(Math.PI/4))*Math.PI/4
      const right=Math.round(Math.cos(a)),down=Math.round(Math.sin(a))
      hold('KeyW',down<0)
      hold('KeyS',down>0)
      hold('KeyA',right<0)
      hold('KeyD',right>0)
      step(1/30)
    }
    if(!blocked)throw Error('Blocked approaching '+[x,z]+' at '+JSON.stringify(state())+' menu '+ui.screen)
  }
  try{
    for(const [u,v] of points){
      const {x,z}=state()
      const n=blocked?1:Math.ceil(Math.hypot(u-x,v-z))
      for(let i=1;i<=n;i++)steer(x+(u-x)*i/n,z+(v-z)*i/n)
    }
  }finally{
    for(const key of pressed)hold(key,false)
    for(let i=0;i<15;i++)step(1/30)
  }
  return state()
},{points,blocked})

async function interact(kind,action){
  const initial=await status()
  assert(initial.nearby.includes(kind),'Missing '+kind+' at '+JSON.stringify(initial))
  const settle=()=>page.evaluate(()=>{
    const {step,play}=window.boreal
    step(1/30)
    for(let i=0;i<600&&play.active;i++)step(1/30)
    if(play.active)throw Error('Timed out in '+play.active.id)
  })
  await page.keyboard.press('e')
  await settle()
  const choice=page.locator('[data-action="'+action+'"]')
  for(let i=1;i<initial.nearby.length&&!await choice.count()&&await page.locator('.another').count();i++){
    await page.locator('.another').click()
  }
  if(action==='travel'||await choice.count()){
    assert.equal(await choice.count(),1,'Expected '+action+' in '+await page.locator('#folio').innerText())
    await choice.click()
    await settle()
  }
  return status()
}

async function saveAndReload(){
  const before=await status()
  await page.keyboard.press('Escape')
  await page.getByRole('button',{name:'Save game',exact:true}).click()
  // Start on the title instead of the test harness's automatic new game.
  await page.evaluate(()=>history.replaceState(null,'','?test&survival&title'))
  await page.reload()
  await ready()
  await page.locator('.menu-choice').filter({hasText:'Continue'}).click()
  const after=await status()
  for(const k of ['away','x','z','minutes','level','hatchet','homeHatchet','screen'])
    assert.equal(after[k],before[k],'Restored '+k)
}

async function cache(deposit){
  const opened=await interact('chest','chest')
  assert.equal(opened.screen,'chest','Opened far-bank cache')
  if(deposit)await page.locator('[data-source=pack]').click()
  await page.locator('[data-item=hatchet]').click()
  await page.locator('[data-do=one]').click()
  await page.locator('.bk-close').click()
  const state=await status()
  assert.equal(state.hatchet,deposit?0:1,'Transfer exactly one hatchet')
  assert.equal(state.homeHatchet,0,'Cache must be independent of home')
}

try{
  await page.goto((process.env.URL||'http://localhost:4173/')+'?test&survival')
  await ready()
  const approach=await page.evaluate(()=>window.boreal.trails[0].slice(2,8))
  await walk([...approach,[23,-.82]])
  const departure=await status()
  const entered=await interact('journey','travel')
  assert(entered.away&&entered.minutes>departure.minutes,'Time passed outbound')
  assert(Math.hypot(entered.x+25,entered.z-3)<.5,'Arrived at the trailhead')
  console.log('Left the woodland on foot, traveled',Math.round(entered.minutes-departure.minutes),'game minutes')

  const direct=roads[0].slice(1)
  const bridge=roads[1].slice().reverse()
  await page.evaluate(()=>window.boreal.day.reach.level=.1)
  await walk(direct)
  await cache(true)
  await saveAndReload()
  await cache(false)
  console.log('Low-water ford, cache transfer and remote reload passed')

  const speed=await page.evaluate(()=>{
    const {day}=window.boreal
    const speed=day.env.speed
    day.env.speed=0
    day.reach.level=.97
    return speed
  })
  await walk([[9.8,6.8],[9,3.3],[7,fordZ]])
  const stopped=await walk([[0,fordZ]],true)
  assert(stopped.x>1&&stopped.x<6.85&&Math.abs(stopped.z-fordZ)<1,'Flood should block entry on the east bank')
  await walk([[7,fordZ],...bridge,[-16,2.6],[-20,2],[-25,3]])
  await page.evaluate(speed=>window.boreal.day.env.speed=speed,speed)
  const returned=await interact('journey','travel')
  assert.equal(returned.away,false,'Returned to the woodland')
  assert(returned.minutes>entered.minutes,'Return journey spent time')
  await walk(approach.slice().reverse())
  const home=await status()
  assert(Math.hypot(home.x,home.z-1)<.5,'Back at the cabin')
  await saveAndReload()
  assert.deepEqual(errors,[])
  console.log('Flood blocked the ford at x =',stopped.x.toFixed(2),'. Bridge detour, cabin return and local reload passed')
}finally{await browser.close()}
