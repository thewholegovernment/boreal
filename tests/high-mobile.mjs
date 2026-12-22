// Check the usable viewport and test a walk without keyboard input.
import {setup} from './high-browser.mjs'
import assert from 'node:assert/strict'
const {page,at,close}=await setup(390,844,true)
try{
  await at(-25,3)
  await page.evaluate(()=>{window.boreal.day.env.speed=.45;window.boreal.ui.open('chart')})
  for(const [width,height] of [[390,844],[360,640],[667,375],[844,390],[915,412]]){
    await page.setViewportSize({width,height})
    await page.waitForTimeout(250)
    await page.tap('.atlas-destination')
    await page.tap('.atlas-index button:has-text("Alderwick")')
    await page.tap('[data-freight]')
    const bad=await page.evaluate(()=>Array.from(document.querySelectorAll('.atlas button')).filter(b=>{
      const {top,bottom,left,right,width,height}=b.getBoundingClientRect()
      if(!height||!width)return false
      const hit=document.elementFromPoint(left+width/2,top+height/2)
      return top<0||bottom>innerHeight||left<0||right>innerWidth||!b.contains(hit)
    }).map(b=>[b.textContent,b.ariaLabel]))
    console.log(width,height,bad)
    assert.deepEqual(bad,[])
  }
  await page.tap('[data-pace="3"]')
  assert(await page.evaluate(()=>window.boreal.walk.pace===3))
  await page.tap('#halt')
  assert(await page.evaluate(()=>!window.boreal.walk.active))
}finally{await close()}
