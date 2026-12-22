import assert from 'node:assert/strict'
import {setup,walkKeys} from './high-browser.mjs'
const {page,at,ready,close}=await setup(844,390,true)
try{
  const read=()=>page.evaluate(()=>{
    const {play,day,step,draw}=window.boreal
    step(0);draw()
    return {roll:play.crossing().outer.residents(),hour:day.air.hour}
  })
  await page.keyboard.press('Backquote')
  await page.locator('#diagnostics summary').click()
  await page.selectOption('#scenario',{label:'Alderwick · Workday'})
  await page.tap('#applyScenario')
  await page.keyboard.press('Backquote')
  await ready()
  const {roll}=await read()
  assert.equal(roll.length,22)
  const role=(r,t)=>r.find(a=>a.trade===t)
  assert.equal(role(roll,'smith').action,'hammer')
  assert.equal(role(roll,'woodcutter').action,'chop')
  assert.equal(role(roll,'fisher').action,'fish')
  assert.equal(roll.find(r=>r.name==='Kit March').action,'hoe')
  assert.equal(role(roll,'sawyer').action,'saw')
  const villager=role(roll,'woodcutter')
  assert(villager.visible)
  await walkKeys(page,[[353.1,980.97],[354.82,980.85]])
  await read()
  await page.waitForTimeout(95)
  await page.evaluate(()=>window.boreal.step(0))
  assert.match(await page.locator('#interact').innerText(),/greet/i)
  await page.tap('#interact')
  assert.match(await page.locator('#message').textContent(),/Henri Reed · Woodcutter/)
  await page.evaluate(()=>document.getElementById('message').textContent='')
  await page.keyboard.press('e')
  assert.match(await page.locator('#message').textContent(),/Henri Reed · Woodcutter/)
  console.log('Workday scenario, approach and greetings by touch and keyboard')
  await at(354,971,19.25,235)
  const supper=(await read()).roll
  for(const trade of ['smith','sawyer','keeper']){
    const worker=role(supper,trade)
    assert(worker.visible&&worker.z<974&&worker.z>966&&worker.x<359.2&&worker.x>348.8)
  }
  await page.evaluate(()=>{
    const {saves}=window.boreal
    if(!saves.save())throw Error(saves.error)
    history.replaceState(null,'','?test&survival&title')
  })
  await page.reload()
  await page.waitForFunction(()=>window.boreal?.ui)
  await page.evaluate(()=>{
    const {saves,ui}=window.boreal
    if(!saves.resume())throw Error(saves.error)
    ui.close()
  })
  await ready()
  const loaded=(await read()).roll
  const schedule=list=>list.map(a=>[a.name,a.goal,a.home])
  assert.deepEqual(schedule(loaded),schedule(supper))
  console.log('Supper roster restored after browser reload')
  await at(352.4,980.5,0)
  assert((await read()).roll.every(r=>r.hidden))
  await at(354,970,10,172,'storm')
  const foul=(await read()).roll
  assert.equal(role(foul,'smith').goal,'greet')
  assert(foul.filter(a=>a.hidden).length>=10)
  await at(390,990,10.1,21,'flurries')
  assert(!(await read()).roll.some(r=>r.action==='hoe'||r.action==='fish'))
  console.log('Workday, supper, midnight, storm, winter passed')
}finally{await close()}
