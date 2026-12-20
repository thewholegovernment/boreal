// Capture the real canvas, authored motion cues and DOM together. No input
// conditions or test saves from the ordinary game are read or written.
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const output=process.env.OUT||'docs/survival'
mkdirSync(output,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
const mobile=!!process.env.MOBILE
const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:768},isMobile:mobile,hasTouch:mobile})
const errors=[]
page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
page.setDefaultTimeout(150000)
const shoot=async(name,draw=true)=>{
  if(draw)await page.evaluate(()=>{const g=window.boreal;g.step(0);g.draw()})
  await page.waitForTimeout(360)
  await page.screenshot({path:output+'/'+(mobile?'touch-':'')+name+'.jpg',quality:93})
  console.log(name)
}
try{
 await page.goto((process.env.URL||'http://localhost:4173/')+'?test&survival&title')
 await page.waitForFunction(()=>window.boreal?.ui)
 await shoot('title')
 await page.getByRole('button',{name:'New game'}).click();await page.mouse.move(0,0)
 await shoot('new',false)
 await page.getByRole('button',{name:'Begin',exact:true}).click()
 await page.evaluate(()=>{const g=window.boreal;for(let i=0;i<10;i++)g.step(.05)})
 await page.waitForTimeout(2750)
 await shoot('hud')
 for(const [btn,name] of [['#satchelBtn','inventory'],['#conditionDials','status']]){
   await page.locator(btn).click()
   await shoot(name,false)
   await page.locator('.bk-close').click()
 }
 await page.locator('#menu').click()
 await shoot('pause',false)
 await page.getByRole('button',{name:'Settings'}).click();await page.mouse.move(0,0)
 await shoot('settings',false)
 await page.evaluate(()=>{const {ui}=window.boreal;ui.close();ui.open('guide')})
 await shoot('guide',false)
 await page.evaluate(()=>{
   const g=window.boreal
   g.ui.close()
   g.play.relocate(false,{x:4,z:-2.75},Math.PI)
   g.play.start(g.play.tools.choices(g.play.sites.find(s=>s.id==='tree-0'))[0],g.play.sites.find(s=>s.id==='tree-0'))
   for(let i=0;i<60;i++)g.step(1/60)
 })
 await shoot('woodcutting')
 await page.evaluate(()=>{
   const {play,day,step}=window.boreal
   play.relocate(true,{x:.46,z:-1.16},Math.PI)
   day.env.setHour(19.75)
   Object.assign(day.body.hearth,{fuel:294,embers:1,intensity:.8})
   day.stores.transfer('raw',1,false)
   for(let i=0;i<20;i++)step(.05)
 })
 await shoot('interior')
 await page.locator('#interact').click()
 await shoot('context',false)
 await page.locator('[data-action=cook]').click()
 await page.evaluate(()=>{for(let i=0;i<64;i++)window.boreal.step(1/30)})
 await shoot('cooking')
 await page.evaluate(()=>{
   const {play,ui}=window.boreal
   play.relocate(true,{x:-2.64,z:1.13})
   ui.open('chest')
   document.querySelector('[data-item=raw]').click()
 })
 await shoot('storage')
 await page.evaluate(()=>{
   const {play,day,ui}=window.boreal
   ui.close()
   play.relocate(true,{x:-2.8,z:-.2},0)
   day.env.setHour(22)
   ui.open('sleep')
 })
 await shoot('sleep')
 await page.locator('.menu-sleep .selected').click()
 await page.evaluate(()=>{for(let i=0;i<171;i++)window.boreal.step(1/30)})
 await shoot('sleeping')
 await page.evaluate(()=>{
   const {play,day,step}=window.boreal
   play.relocate(false,{x:-3.2,z:.28})
   day.env.seek(351);day.env.setHour(15.8);day.env.setWeather('blizzard');day.env.snow=.82
   Object.assign(day.body,{warmth:10,health:30,fatigue:78,wetness:84})
   for(let i=0;i<60;i++)step(1/30)
 })
 await shoot('critical')
 await page.evaluate(()=>{
   const g=window.boreal
   g.day.body.health=.1
   g.day.body.thirst=0
   g.day.env.speed=1440
   g.step(.1)
   assertDeath()
   function assertDeath(){if(!g.day.body.cause)throw Error('Expected exposure death')}
 })
 await shoot('death')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
