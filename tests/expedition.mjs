// Walk the entire trail on resident tiles with a real survival save. Only
// presentation frames are skipped. The player, clock and worker still run.
import {strict as assert} from 'node:assert'
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
const folder=process.env.OUT||'/tmp/overnight'
mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:844,height:390}})
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(-700))})
page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(-500))})
page.setDefaultTimeout(75000)
const tap=q=>page.locator(q).tap()
const button=id=>'[data-do="'+id+'"]'
const choose=id=>tap(button(id))
const close=()=>tap('#folio [aria-label="Close"]')
const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('boreal.survival.test')))
async function ready(){
  await page.waitForFunction(()=>window.survey?.stream.full&&window.survey?.trip)
  await page.evaluate(()=>{const g=window.survey;g.ready();g.step(0)})
}
async function shoot(name){
  await page.evaluate(()=>{const g=window.survey||window.boreal;g.step(0);g.draw()})
  await page.waitForTimeout(350)
  await page.screenshot({path:folder+'/'+name+'.jpg',quality:94})
}
const state=()=>page.evaluate(()=>{
  const g=window.survey,{body,stores,expedition,env}=g.day
  return {...g.stats(),hour:env.hour,date:env.day,minutes:body.minutes,health:body.health,fatigue:body.fatigue,
    thirst:body.thirst,hunger:body.hunger,water:stores.water,pack:stores.pack,route:expedition,
    action:g.work.active?.id,error:g.saves.error,notice:document.getElementById('message').textContent}
})
async function readMenu(paused=false){
  const before=await state()
  await page.keyboard.down('d')
  const elapsed=await page.evaluate(()=>{
    const g=window.survey
    for(let i=0;i<100;i++)g.step(.05)
    return 5*g.env.speed
  })
  await page.keyboard.up('d')
  const after=await state()
  assert.equal(before.x,after.x)
  assert.equal(before.z,after.z)
  assert(elapsed>1)
  assert(Math.abs(after.minutes-before.minutes-(paused?0:elapsed))<.01)
  return after
}
async function walk(x){
  await tap('#walk')
  if(await page.locator(button('risk')).isVisible())await choose('risk')
  await page.evaluate(async()=>{
    const g=window.survey
    let n=0
    do{
      const pos=g.stats()
      if(!g.stream.ready(pos.x,pos.z)){
        if(g.stream.error)throw Error('Streaming failed')
        await new Promise(resolve=>setTimeout(resolve,20))
      }else g.step(.095)
      if(++n>14000)throw Error('Walk timed out')
    }while(g.stats().follow||g.work.active)
  })
  const a=await state()
  console.log('Stopped at',a.x,a.z,'day',a.date,a.hour,'needs',a.hunger,a.thirst,a.fatigue,'built',a.built,'evicted',a.evicted,'alert',a.notice,a.error)
  assert(!a.error)
  assert(Math.abs(a.x-x)<1,'expected '+x)
}
async function advance(seconds=35){
  await page.evaluate(seconds=>{
    const g=window.survey
    for(let i=0;i<seconds*20&&g.work.active;i++)g.step(.05)
    g.step(0)
  },seconds)
  const a=await state()
  assert(!a.error,a.error)
  return a
}
async function task(id,source='#interact'){
  if(source)await tap(source)
  await choose(id)
  const a=await advance()
  console.log(id,a.notice,a.minutes)
  assert(!a.action)
  return a
}
const url=process.env.URL||'http://localhost:4188/'
try{
  await page.goto(url+'?test&survival')
  await page.waitForFunction(()=>!!window.boreal)
  await tap('#menu')
  await shoot('pause')
  await page.getByText('Overnight expedition',{exact:true}).tap()
  await shoot('planning')
  await choose('kit')
  await shoot('packed')
  await choose('depart')
  await ready()
  await shoot('start')
  await page.setViewportSize({width:378,height:628})
  await shoot('portrait')
  await tap('#satchelBtn')
  await shoot('smallPack')
  const clock=page.locator('#folio header small')
  const stamp=await clock.innerText()
  await readMenu()
  assert.notEqual(await clock.innerText(),stamp)
  await close()
  await page.setViewportSize({width:844,height:390})
  await tap('#menu')
  await choose('pace')
  await shoot('journal')
  assert.match(await clock.innerText(),/paused/i)
  await readMenu(true)
  await close()
  await walk(-509)
  await shoot('cinder')
  await tap('#interact')
  await choose('cache')
  await choose('store-dried')
  await choose('store-wood')
  await shoot('cache')
  await readMenu()
  await close()
  await close()
  assert.equal((await saved()).expedition.camps[0].stock.dried,1)
  await walk(-16.5)
  await tap('#interact')
  await choose('water')
  await advance()
  await task('fill',null)
  assert.equal((await state()).water,3)
  await walk(388.5)
  await walk(993)
  await shoot('arrival')
  await tap('#interact')
  await shoot('camp')
  await choose('cache')
  await choose('take-hide')
  await choose('take-pelt')
  await close()
  await close()
  await tap('#walk')
  assert(await page.locator(button('risk')).isVisible())
  await shoot('warning')
  await readMenu()
  await choose('stay')
  await task('dried','#satchelBtn')
  await task('canteen','#satchelBtn')
  // Stop before the final lashing. The clock still runs, the bedroll
  // must remain in the pack, and there is no second copy on the ground.
  await tap('#interact')
  await choose('pitch')
  const partial=await advance(3.5)
  assert.equal(partial.action,'pitch')
  await tap('#interact')
  const stopped=await advance(.1)
  assert.equal(stopped.route.camps[3].bed,false)
  assert.equal(stopped.pack.bedroll,1)
  await task('pitch')
  await task('gather')
  await task('light')
  await task('fuel')
  await task('fuel')
  await task('boil')
  assert((await saved()).boiled)
  await shoot('fire')
  await page.reload()
  await ready()
  await tap('#menu')
  await choose('title')
  await page.locator('.menu-choice').filter({hasText:'Continue'}).tap()
  await ready()
  const evening=await state()
  assert(evening.route.camps[3].fire.fuel>0)
  assert.equal(evening.pack.bedroll,0)
  await tap('#interact')
  assert((await readMenu()).route.camps[3].fire.fuel<evening.route.camps[3].fire.fuel)
  await page.locator(button('sleep')).first().tap()
  await advance(5)
  await shoot('sleep')
  const dawn=await advance()
  console.log('Dawn',dawn.hour,dawn.date,dawn.fatigue,dawn.notice)
  assert.equal(dawn.date,evening.date+1)
  assert(dawn.fatigue<evening.fatigue)
  assert(!dawn.route.camps[3].fire.fuel)
  await shoot('dawn')
  await task('pack')
  await tap('#menu')
  await choose('pace')
  await close()
  await walk(388.5)
  await walk(-16.5)
  await task('canteen','#satchelBtn')
  await walk(-509)
  await tap('#interact')
  await choose('cache')
  assert.equal((await saved()).expedition.camps[0].stock.dried,1)
  await choose('take-dried')
  await close()
  await close()
  await walk(-998)
  await tap('#interact')
  await shoot('return')
  const before=await state()
  await choose('home')
  await page.waitForFunction(()=>window.boreal?.day.expedition.trips===1)
  await shoot('home')
  const after=await saved()
  assert(!after.expedition.out)
  assert(after.expedition.walked>4200)
  assert.equal(after.body.minutes,before.minutes)
  assert.equal(after.stores.pack.hide,1)
  assert.equal(after.stores.pack.pelt,1)
  assert.equal(after.expedition.camps[3].stock.hide,2)
  assert.equal(after.expedition.camps[0].stock.wood,1)
  assert.equal(after.expedition.camps[0].stock.dried,0)
  assert.equal(after.stores.pack.bedroll,1)
  console.log('Round trip',after.expedition.walked,after.body.minutes)
  // Go back out, checking the same stores, then risk the last leg west
  // under lethal exposure. Keep the last living save at the trail.
  await tap('#menu')
  await page.getByText('Overnight expedition',{exact:true}).tap()
  await choose('depart')
  await ready()
  const again=await state()
  assert.equal(again.route.camps[0].stock.wood,1)
  assert.equal(again.route.camps[3].stock.hide,2)
  assert.equal(again.route.brush,8)
  await page.evaluate(()=>{
    const g=window.survey
    g.jump({x:-509,z:70.09})
    g.env.seek(20);g.env.setHour(22);g.env.setWeather('blizzard')
    Object.assign(g.day.body,{health:1,wetness:95,warmth:4})
  })
  await ready()
  await page.keyboard.press('m')
  await choose('west')
  await choose('risk')
  await page.evaluate(async()=>{
    const g=window.survey
    for(let i=0;i<3000&&!g.day.body.cause;i++){
      const s=g.stats()
      if(!g.stream.ready(s.x,s.z))await new Promise(resolve=>setTimeout(resolve,25))
      else g.step(.1)
    }
  })
  const end=await state()
  assert.equal(end.health,0)
  assert(end.x<-510&&end.x>-994)
  assert((await saved()).expedition.out)
  assert((await saved()).body.health>0)
  await shoot('cold')
  assert.deepEqual(errors,[])
  console.log('Confirmed a dangerous walk, died on the trail, retained a living save')
}catch(err){
  console.error(page.url(),(await page.locator('main').innerText()).slice(-620))
  await page.screenshot({path:folder+'/error.jpg'})
  throw err
}finally{await browser.close()}
