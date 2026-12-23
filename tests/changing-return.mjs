// A long revisit. The player picks a real patch, goes indoors and advances
// the ordinary clock with personal depletion disabled for the week away.
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {setup} from './high-browser.mjs'
const out=process.env.OUT||'/tmp/wilderness'
mkdirSync(out,{recursive:true})
const {page,close}=await setup(1024,600)
try{
  async function look(name){
    const sites=await page.evaluate(()=>{
      const {day,play,step,draw}=window.boreal
      play.relocate(false,{x:1.1,z:4.5},.78)
      day.env.setHour(10)
      for(let i=0;i<10;i++)step(.05)
      draw()
      return play.nearby().map(s=>[s.id,play.tools.choices(s)[0]?.name])
    })
    await page.screenshot({path:out+'/'+name+'.jpg',quality:95})
    console.log(name,sites)
    return sites.find(([id])=>id==='mushrooms-16')?.[1]
  }
  async function pluck(){
    return page.evaluate(()=>{
      const {day,play,step}=window.boreal
      const target=play.nearby().find(s=>s.id==='mushrooms-16')
      const before=day.stores.pack.mushrooms
      const task=play.tools.choices(target)[0]
      if(!play.start(task,target))throw Error('Unavailable')
      for(let i=0;i<300&&play.active;i++)step(1/30)
      return day.stores.pack.mushrooms-before
    })
  }
  await page.evaluate(()=>{
    const {day,ui}=window.boreal
    if(ui.screen)ui.close()
    day.env.speed=day.body.rate=0
    day.env.setWeather('clear');day.env.seek(226);day.env.temperature=16
  })
  assert.equal(await look('first'),'Gather')
  assert.equal(await pluck(),2)
  await page.evaluate(()=>{
    const {day,play}=window.boreal
    play.relocate(true)
    day.advance(0,'rest',7*1440)
  })
  assert.equal(await look('picked'),undefined)
  await page.evaluate(()=>{
    const {day,play,saves}=window.boreal
    play.relocate(true)
    day.advance(0,'sleep',1)
    day.env.setWeather('downpour')
    day.advance(0,'sleep',210)
    day.env.setWeather('clear')
    day.advance(0,'rest',1350)
    if(!saves.save()||!saves.resume())throw Error(saves.error)
  })
  assert.equal(await look('flush'),'Gather new growth')
  assert.equal(await pluck(),1)
  assert.equal(await look('spent'),undefined)
  // Step the ages of a cut with the sun and season held for comparison.
  await page.evaluate(()=>{
    const {day,play,step,landmarks,view}=window.boreal,w=play.wild
    const site=id=>w.sites.find(s=>s.id==='tree-35'+id)
    const {x,z}=site('')
    if(!play.nav.open(x-1.55,z+.45))throw Error('Viewpoint blocked')
    landmarks.clearing=[x-1.55,z+.45]
    day.env.speed=0;day.env.seek(227)
    view('clearing',12.5,1.9)
    for(let i=0;i<10;i++)step(.05)
    for(let i=0;i<4;i++){w.hit(site(''),Math.PI);w.advance(2)}
    for(const suffix of ['-a','-b'])w.hit(site(suffix),0)
  })
  for(const age of [0,21,110]){
    await page.waitForTimeout(110)
    await page.evaluate(age=>{
      const {day,step,draw}=window.boreal
      day.body.minutes=day.changes.cuts['tree-35']+age*1440
      step(.05)
      draw()
    },age)
    await page.screenshot({path:out+'/cut-'+age+'.jpg',quality:96})
  }
}finally{await close()}
