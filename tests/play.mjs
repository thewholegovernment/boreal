import {environmentChecks,calendarChecks} from "./environment.mjs"
import {clockChecks} from "./clock.mjs"
import {reach} from './reach.mjs'
import {touchChecks} from "./mobile.mjs"
import { chromium } from 'playwright-core'
import {walk} from './routes.mjs'
import {strict as assert} from 'node:assert'
import {writeFileSync} from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
const mobile=Boolean(process.env.MOBILE)
const page=await browser.newPage({viewport:{width:Number(process.env.W||1050),height:Number(process.env.H||620)},hasTouch:mobile,isMobile:mobile})
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,500));errors.push(m.text())}})
page.setDefaultTimeout(120000)
try{
 console.time('startup')
 await page.goto((process.env.URL||'http://localhost:4173/')+'?test')
 await page.waitForFunction(()=>!!window.boreal)
 console.timeEnd('startup')
 assert.deepEqual(await page.evaluate(()=>{
   const {nav,landmarks}=window.boreal
   return Object.entries(landmarks).filter(([,p])=>!nav.open(...p)).map(([k])=>k+' blocked')
 }),[],'Every landmark is walkable')
 if(!process.argv[2]||process.env.CHECK){
   console.log(await reach(page))
   await clockChecks(page)
   await calendarChecks(page)
   await environmentChecks(page,mobile)
   await page.evaluate(()=>window.boreal.draw())
   const pixels=await page.evaluate(()=>{
     const g=window.boreal
     g.draw()
     const gl=g.renderer.getContext()
     const buf=new Uint8Array(64*64*4)
     gl.readPixels(Math.floor(gl.drawingBufferWidth/2)-32,Math.floor(gl.drawingBufferHeight/2)-32,64,64,gl.RGBA,gl.UNSIGNED_BYTE,buf)
     return new Set(buf.filter((_,i)=>i%4===0)).size
   })
   assert(pixels>15,'Scene has visible detail')
   if(mobile)await touchChecks(page)
   console.log(await walk(page))
   await page.evaluate(()=>document.getElementById("reset").click())
 }
 for(const str of process.argv.slice(2)){
  const [file,key='Cabin',light=0,zoom=1]=str.split(',')
  console.time(file)
  const data=await page.evaluate(([key,light,zoom,q])=>{
    const game=window.boreal
    if(q)game.preset(q)
    if(Number.isFinite(+light))game.view(key,+light,+zoom)
    else{
      game.jump(key)
      const preset=document.getElementById('preset')
      preset.value=light
      if(!preset.value)throw Error('Unknown preset '+light)
      preset.dispatchEvent(new Event('change'))
      for(let i=0;i<45;i++)game.step(1/30)
      game.draw()
    }
    return document.querySelector('canvas').toDataURL()
  },[key,light,zoom,process.env.Q])
  writeFileSync((process.env.OUT||'/workspace/scratch')+'/'+file+'.png',Buffer.from(data.split(',')[1],'base64'))
  console.timeEnd(file)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
