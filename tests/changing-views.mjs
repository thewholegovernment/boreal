// Controlled revisits through the normal survival renderer. Use the same
// view, calendar and sun for pairs so the marks on the ground are legible.
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {setup} from './high-browser.mjs'
const out=process.env.OUT||'/tmp/wilderness'
mkdirSync(out,{recursive:true})
const {page,at,ready,close}=await setup(960,540,true)
async function shot(name){
  const info=await page.evaluate(()=>{
    const {step,draw,day,renderer,play,player:p}=window.boreal
    if(!day.away)day.sampleAir()
    for(let j=0;j<12;j++)step(.05)
    draw()
    const {calls,triangles}=renderer.info.render
    return {calls,triangles,pools:day.air.pools,gale:day.changes[day.region].gale?.at,
      open:day.away?play.crossing().passable(p.x,p.z):play.nav.open(p.x,p.z),
      sites:play.nearby().map(s=>s.id)}
  })
  console.log(name,info)
  await page.screenshot({path:out+'/'+name+'.jpg',quality:94,animations:'disabled'})
  return info
}
async function scenario(label){
  await page.evaluate(label=>{
    const {day,ui}=window.boreal
    if(ui.screen)ui.close()
    const scenarios=document.querySelector('#scenario')
    scenarios.value=Array.from(scenarios.options).find(o=>o.value.startsWith(label)).value
    document.querySelector('#applyScenario').click()
    day.env.speed=0
  },label)
}
async function home(x,z){
  await page.evaluate(({x,z})=>{
    const {play,day,ui}=window.boreal
    if(ui.screen)ui.close()
    play.relocate(false,{x,z},.65)
    const e=day.env
    e.speed=0;e.automatic=false;e.seek(247);e.setHour(9);e.setWeather('partly');e.temperature=18
  },{x,z})
}
try{
  await home(0,1)
  await shot('clear')
  async function sign(stage){
    await home(24,-3)
    await page.evaluate(stage=>{
      const {day}=window.boreal
      day.env.seek(279);day.env.setHour(14.2);day.env.setWeather('clear')
      if(stage==='after')day.changes.home.gale={at:110,bearing:149,force:1,seed:2449196431}
      day.env.pools=day.changes.home.pools=0
    },stage)
    await shot('trail-'+stage)
  }
  await sign('before')
  await scenario('After the gale')
  const rain=await shot('pools')
  assert.ok(rain.pools>.99&&rain.gale&&rain.open)
  const weather=await page.evaluate(()=>structuredClone(window.boreal.day.changes.home))
  await sign('after')
  await page.evaluate(s=>window.boreal.day.changes.home=s,weather)
  await home(0,1)
  await page.evaluate(()=>{window.boreal.day.env.setWeather('downpour')})
  await shot('downpour')
  await home(-2,1.6)
  const prints=await page.evaluate(()=>{
    const {step,play,draw}=window.boreal
    draw()
    dispatchEvent(new KeyboardEvent('keydown',{code:'KeyD'}))
    for(let j=0;j<21;j++){step(.08);draw()}
    dispatchEvent(new KeyboardEvent('keyup',{code:'KeyD'}))
    return play.root.parent.children.find(o=>o.geometry?.attributes.stamp)?.geometry.instanceCount??0
  })
  console.log('Wet prints',prints)
  await shot('prints')
  assert(prints>1)
  await at(-26,0,10,247)
  await shot('portage')
  await at(-418,227,10,247)
  await shot('glade')
  await at(436,185,14,277)
  await shot('birch')
  await at(350,980,12,247)
  await shot('town')
  await page.setViewportSize({width:390,height:844})
  await scenario('Receding ford')
  await ready()
  const wrack=await shot('ford')
  assert(await page.evaluate(()=>{
    const rect=id=>document.getElementById(id).getBoundingClientRect()
    return rect('message').bottom<=rect('interact').top
  }),'A flood message should leave the touch action readable')
  assert.ok(wrack.sites.some(id=>id.startsWith('wrack-')))
  const before=await page.evaluate(()=>window.boreal.day.stores.pack.branches)
  await page.locator('#interact').tap()
  assert.equal(await page.locator('#verbs h2').innerText(),'Driftwood')
  await page.locator('#verbs [data-action=branches]').tap()
  const result=await page.evaluate(before=>{
    const {play,step,day,saves,draw}=window.boreal
    if(!play.active)throw Error('Could not reach')
    for(let i=0;i<300&&play.active;i++)step(1/30)
    draw()
    if(!saves.save())throw Error(saves.error)
    const stamp=JSON.stringify(day.changes)
    return [day.stores.pack.branches-before,saves.resume(),stamp===JSON.stringify(day.changes)]
  },before)
  assert.deepEqual(result,[1,true,true])
  const bare=await shot('salvage')
  assert(!bare.sites.some(id=>id.startsWith('wrack-')))
}finally{await close()}
