// One natural White Meadow spawn. Stage the kit and starting location,
// then use the live action controller, shot cue, keyboard and journal.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {setup} from './high-browser.mjs'

const {page,at,ready,close}=await setup(960,540)
const capture=async name=>{
  if(!process.env.OUT)return
  mkdirSync(process.env.OUT,{recursive:true})
  await page.screenshot({path:process.env.OUT+'/'+name+'.jpg',quality:93})
}
const read=()=>page.evaluate(()=>{
  const {day,play}=window.boreal
  const {x,z,down,cleared}=day.wildlife.albion
  return {x,z,down,cleared,loaded:day.stores.loaded,pack:day.stores.pack,minutes:day.body.minutes,
    available:play.nearby().some(s=>s.id==='carcass-albion'),active:play.active?.id}
})
const resume=async()=>{
  await page.evaluate(()=>{
    const {saves,ui}=window.boreal
    if(!saves.save()||!saves.resume())throw Error(saves.error)
    ui.close()
  })
  await ready()
  return read()
}
const dress=()=>page.evaluate(()=>{
  const {play,step,draw}=window.boreal
  const site=play.nearby().find(s=>s.id==='carcass-albion')
  if(!site)throw Error('Missing fallen buck')
  const choice=play.tools.choices(site).find(c=>c.id==='dress')
  if(!choice||!play.start(choice,site))throw Error(choice?.reason??'Could not dress the buck')
  for(let i=0;i<480&&play.active&&play.progress<.35;i++)step(1/30)
  if(!play.active||play.progress<.35)throw Error('Dressing failed to start')
  draw()
})
try{
  await page.evaluate(()=>{
    const {day,play,step}=window.boreal
    day.stores.takeHuntingKit()
    if(!play.start(play.tools.reload()))throw Error('Could not start reload')
    for(let i=0;i<600&&play.active;i++)step(1/30)
    if(!day.stores.loaded||day.stores.pack.shot!==11)throw Error('Failed to load')
    day.env.bearing=270
  })
  await at(-407.5,205.5,10)
  await page.keyboard.press('q')
  const before=await read()
  assert(before.loaded&&before.down<0)
  await page.evaluate(()=>{
    const {day,play,step,draw,player:p}=window.boreal
    const a=day.wildlife.albion
    const site=play.nearby().find(s=>s.id==='animal-albion')
    if(!site)throw Error('Out of sight at '+[p.x,p.z]+' toward '+[a.x,a.z,a.alert])
    const choice=play.tools.choices(site).find(c=>c.id==='aim')
    if(!choice||!play.start(choice,site))throw Error(choice?.reason??'Could not take aim')
    for(let i=0;i<200&&!play.hunt.steady;i++)step(1/30)
    if(!play.hunt.steady)throw Error('No clear shot')
    draw()
  })
  await capture('aim')
  const frames=await page.evaluate(()=>{
    const {play,day,step,draw}=window.boreal
    const buck=day.wildlife.albion
    if(!play.hunt.steady||!play.hunt.fire())throw Error('Lost sight of the buck')
    let frames=0
    while(day.stores.loaded&&frames<100){
      if(buck.down>=0)throw Error('Early hit')
      step(1/60)
      frames++
    }
    if(!frames||day.stores.loaded||buck.down<0)throw Error('Missed or mistimed shot')
    for(let i=0;i<150;i++)step(1/30)
    draw()
    return frames
  })
  const shot=await read()
  assert(shot.down>=0&&!shot.cleared&&!shot.loaded&&!shot.active)
  assert.deepEqual(shot.pack,before.pack)
  const saved=await resume()
  assert.deepEqual(saved,shot)
  console.log('White Meadow buck',shot.x,shot.z,'hit after',frames,'frames · restored before dressing')
  // Approach the animal from the original firing position.
  await page.keyboard.down('d')
  await page.keyboard.down('s')
  await page.evaluate(()=>{
    const {play,step,day,player:p}=window.boreal
    const a=day.wildlife.albion
    const d=()=>Math.hypot(p.x-a.x,p.z-a.z)
    for(let i=0;i<200&&d()>1.45;i++)step(1/30)
    if(d()>1.6)throw Error('Approach stopped at '+[p.x,p.z,d(),play.active?.id])
  })
  await page.keyboard.up('d')
  await page.keyboard.up('s')
  await ready()
  await dress()
  await page.evaluate(()=>window.boreal.play.cancel())
  const stopped=await read()
  assert(stopped.available&&!stopped.cleared&&stopped.minutes>shot.minutes)
  assert.deepEqual(stopped.pack,before.pack)
  if(process.env.OUT)await page.waitForFunction(()=>document.getElementById('message').style.opacity==='0')
  await dress()
  await capture('dress')
  await page.evaluate(()=>{
    const {play,step,draw}=window.boreal
    for(let i=0;i<600&&play.active;i++)step(1/30)
    draw()
  })
  const done=await read()
  assert(!done.active&&done.cleared&&!done.available&&done.minutes-stopped.minutes>=37.99)
  assert.deepEqual(done.pack,{...before.pack,raw:before.pack.raw+5,hide:before.pack.hide+1})
  assert.deepEqual(await resume(),done)
  console.log('Interrupted dressing gave nothing. Completed dressing and resumed with five portions, one hide and no second harvest')
}finally{await close()}
