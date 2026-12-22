// Production scene and keyboard. Stage two starting positions and manual
// fronts only. No movement vectors, direct position edits or route calls.
import assert from 'node:assert/strict'
import {setup} from './high-browser.mjs'

const {page,at,ready,close}=await setup()
const map=()=>page.keyboard.press('m')
const drive=async(key,seconds)=>{
  await page.keyboard.down(key)
  try{
    return await page.evaluate(async seconds=>{
      const {play,day,player:p,walk,step,draw}=window.boreal
      const c=play.crossing(),x=p.x,z=p.z,minutes=day.body.minutes
      let distance=0,budget=seconds*20
      const limit=performance.now()+30000
      while(budget>0){
        if(c.outer.stream.error)throw Error(c.outer.stream.error)
        if(performance.now()>limit)throw Error('Terrain stream stalled')
        if(!c.ready()){await new Promise(resolve=>setTimeout(resolve,10));continue}
        const a=p.x,b=p.z
        step(1/20)
        const d=Math.hypot(a-p.x,b-p.z)
        if(d>.12||walk.active||day.body.cause)throw Error('Unexpected stride or assisted movement')
        distance+=d
        budget--
      }
      draw()
      const {weather,rain,fog,snowfall,snow,daylight}=day.air
      return {weather,rain,fog,snowfall,snow,daylight,distance,dx:p.x-x,dz:p.z-z,x:p.x,z:p.z,
        elapsed:day.body.minutes-minutes,evicted:c.outer.stream.evicted}
    },seconds)
  }finally{await page.keyboard.up(key)}
}
try{
  // Start just east of the bridge. The player chooses Alderwick in a
  // flood, follows the bridge across, then steers away before arrival.
  await at(314,754,9,254,'downpour',.91)
  await page.evaluate(()=>{window.boreal.day.env.speed=.45})
  await map()
  await page.locator('[data-stop="Alderwick"]').click()
  assert.match(await page.locator('.atlas-note').innerText(),/flooded/i)
  await page.locator('[data-pace="3"]').click()
  const bridge=await page.evaluate(async()=>{
    const {day,player:p,step,walk,draw,play}=window.boreal
    let deck=0
    for(let i=0;i<260&&walk.active&&p.x>275;i++){
      if(!play.crossing().ready()){await new Promise(resolve=>setTimeout(resolve,20));continue}
      step(1/20)
      if(Math.abs(p.x-293)<9){
        if(day.wading||Math.abs(p.z-754)>.5||p.y<1)throw Error('Left the dry deck')
        deck++
      }
    }
    draw()
    return {deck,level:day.reach.level,x:p.x,assisted:walk.active,pace:walk.pace}
  })
  console.log('Sawyers’ Bridge',bridge)
  assert(bridge.assisted&&bridge.pace===3&&bridge.deck>40&&bridge.x<276&&bridge.level>.62)
  const left=await drive('w',2)
  assert(left.dz< -1)
  assert(await page.locator('#halt').isHidden())
  assert.equal(await page.evaluate(()=>window.boreal.walk.pace),1)

  // One continuous off-road traverse beyond the White Meadow road.
  await at(-460,204,10,254,'downpour')
  let total=0
  const initial=await page.evaluate(()=>window.boreal.play.crossing().outer.stream.evicted)
  for(const [weather,hour,date] of [['downpour',10,254],['fog',8,270],['clear',1,270],['snowfall',14,360]]){
    await page.evaluate(({weather,hour,date})=>{
      const {env}=window.boreal.day
      env.speed=.45
      env.seek(date);env.setHour(hour);env.setWeather(weather)
    },{weather,hour,date})
    const leg=await drive('a',15)
    await ready()
    console.log(leg)
    assert.equal(leg.weather,weather)
    if(weather==='downpour')assert(leg.rain>.8)
    if(weather==='fog')assert(leg.fog>.9)
    if(weather==='clear')assert(leg.daylight<.01)
    if(weather==='snowfall')assert(leg.snowfall>.9&&leg.snow>.8)
    assert(leg.dx< -14&&leg.elapsed>6)
    total+=leg.distance
    await map()
    assert.match(await page.locator('.atlas-distance').innerText(),/within 5 m/)
    for(const n of [1,3])assert(await page.locator('[data-pace="'+n+'"]').isDisabled())
    await map()
  }
  assert(total>95)
  assert(await page.evaluate(()=>window.boreal.play.crossing().outer.stream.evicted)>initial)
  console.log('Off-trail traversal passed',Math.round(total),'m')
}finally{await close()}
