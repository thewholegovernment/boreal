// Touch controls at each work site. The river-walk test covers the intervening trails.
// Run against npm run preview or set URL to the published root.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'

const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',
  args:['--disable-gpu-compositing','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
page.setDefaultTimeout(120000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const tap=selector=>page.locator(selector).tap()
const choose=name=>page.locator('.menu-choice').filter({hasText:name}).tap()
const ready=()=>page.waitForFunction(()=>window.boreal?.ui.title)
const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('boreal.survival.test')))
const go=(x,z,yaw=Math.PI,region='crossing')=>page.evaluate(({x,z,yaw,region})=>{
  const {day,play,ui}=window.boreal
  play.relocate(region==='cabin',{x,z},yaw,region==='cabin'?'home':region)
  if(day.away&&!play.crossing().passable(x,z))throw Error('Blocked stance at '+[x,z])
  ui.close()
},{x,z,yaw,region})
const finish=()=>page.evaluate(()=>{
  const {play,step,day,saves}=window.boreal
  if(!play.active)throw Error('Action did not start')
  for(let i=0;i<720&&play.active;i++)step(1/30)
  if(play.active||day.body.cause||saves.error)throw Error(day.body.cause||saves.error||'Unfinished '+play.active.id)
})
async function interact(verb){
  await tap('#interact')
  // The post has one action. The signs and the campsite open a picker.
  if(await page.locator('#verbs').count()){
    const action='[data-action='+verb+']'
    for(let i=0;i<6&&!await page.locator(action).count()&&await page.locator('.another').count();i++)
      await tap('.another')
    assert(await page.locator(action).count(),'Missing '+verb+' in '+await page.innerText('#verbs'))
    await tap(action)
  }
  await finish()
}
async function travel(home){
  if(home)await go(-25,3,-Math.PI/2)
  else await go(23,-.82,Math.PI/2,'home')
  const before=await saved()
  await interact('travel')
  const after=await saved()
  assert.equal(after.position.region,home?'home':'crossing')
  assert(after.body.minutes-before.body.minutes>=104.99)
}
async function openPost(){
  assert.match(await page.getAttribute('#interact','aria-label'),/Wintering post/)
  await interact('chest')
  assert.equal(await page.innerText('[data-source=chest]'),'Post cache')
  assert.equal(await page.locator('[data-source=larder]').count(),0)
}
const transfer=async(item,amount='one')=>{
  await tap('[data-item='+item+']')
  await tap('[data-do='+amount+']')
}

try{
  await page.goto((process.env.URL||'http://localhost:4173/')+'?test&survival&title')
  await ready()
  await choose('New game')
  await choose('Begin')
  await page.evaluate(()=>{
    const {env}=window.boreal.day
    env.setWeather('clear')
    env.temperature=16
  })
  await go(-2.64,1.13,0,'cabin')
  await interact('chest')
  await transfer('bedroll','kit')
  await transfer('raw')
  await tap('.bk-close')
  await travel(false)

  console.log('Packed a canvas kit and carried raw meat across the river')
  // The roof stops rain but the broken front does not. Keep the observer
  // in each place for the same elapsed time under the same downpour.
  await go(76,-31)
  const rain=()=>page.evaluate(()=>{
    const {day}=window.boreal
    day.env.setWeather('downpour')
    day.advance(0,'idle',18)
    return {rain:day.air.rain,sheltered:day.sheltered,wet:day.body.wetness}
  })
  const outside=await rain()
  await go(76,-37)
  const covered=await rain()
  assert(!outside.sheltered&&outside.wet>15)
  assert(covered.sheltered&&covered.rain===outside.rain&&covered.wet<outside.wet)
  await page.evaluate(()=>window.boreal.day.env.setWeather('clear'))
  await openPost()
  await transfer('shot','all')
  await tap('[data-source=pack]')
  await transfer('raw')
  await tap('.bk-close')
  const traded=await saved()
  assert.deepEqual([traded.stores.pack.shot,traded.reach.winterPost.shot,traded.stores.chest.shot],[5,0,12])
  assert.deepEqual([traded.stores.pack.raw,traded.reach.winterPost.raw,traded.stores.chest.raw],[0,1,2])
  assert.equal(traded.freshness.at(-2).raw.length,1)

  console.log('Rain in the yard, shelter under the rafters and touch transfers passed')
  await go(65,-36)
  await tap('#satchelBtn')
  await tap('[data-do=camp]')
  assert.equal(await page.getAttribute('[data-style=canvas]','aria-pressed'),'true')
  assert(await page.locator('[data-action=pitch]').isEnabled(),await page.innerText('#verbs'))
  await tap('[data-action=pitch]')
  await finish()
  const [camp]=(await saved()).camps
  assert(camp?.bed&&camp.cover&&camp.ring&&camp.region==='crossing'&&camp.x>55)
  await go(camp.x,camp.z,camp.yaw+Math.PI/2)
  assert(await page.evaluate(()=>window.boreal.day.sheltered&&window.boreal.day.inBedroll))
  await interact('chest')
  assert.equal(await page.innerText('[data-source=chest]'),'Camp')
  await tap('[data-source=pack]')
  await transfer('shot')
  await tap('.bk-close')

  await go(76,-37)
  await tap('#menu')
  await choose('Save game')
  const before=await saved()
  assert.deepEqual([before.stores.pack.shot,before.camps[0].stock.shot],[4,1])
  console.log('Pitched canvas, stored one charge at camp and saved at the post')
  await page.reload()
  await ready()
  await choose('Continue')
  const loaded=await page.evaluate(()=>{
    const {day,player}=window.boreal
    return {x:player.x,z:player.z,sheltered:day.sheltered,camps:day.camps,post:day.reach.winterPost}
  })
  assert.deepEqual(loaded,{x:76,z:-37,sheltered:true,camps:before.camps,post:before.reach.winterPost})
  await travel(true)
  await travel(false)
  await go(76,-37)
  await openPost()
  assert.equal(await page.locator('[data-item=shot]').count(),0,'The cache cannot restock on return')
  await transfer('raw')
  const after=await saved()
  assert.deepEqual([after.stores.pack.raw,after.reach.winterPost.raw],[1,0])
  assert.deepEqual(after.freshness[0].raw,before.freshness.at(-2).raw)
  assert.deepEqual([after.stores.pack.shot,after.camps[0].stock.shot,after.reach.winterPost.shot],[4,1,0])
  assert.deepEqual(errors,[])
  console.log('Post shelter, touch transfers, canvas camp, reload and round trip without restocking passed')
}finally{await browser.close()}
