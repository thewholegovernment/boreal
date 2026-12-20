import {continueChecks} from './continue.mjs'
import {chores} from './chores.mjs'
import {chromium} from 'playwright-core'
import {strict as assert} from 'node:assert'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
const mobile=!!process.env.MOBILE
const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1152,height:680},hasTouch:mobile,isMobile:mobile})
const errors=[]
page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
page.setDefaultTimeout(120000)
const ready=async()=>page.waitForFunction(()=>!!window.boreal)
const tick=n=>page.evaluate(n=>{
 const {step,day,state}=window.boreal
 for(let i=0;i<n;i++)step(1/30)
 const {minutes,stamina}=day.body
 return {...state(),minutes,stamina}
},n)
try{
 await page.goto((process.env.URL||'http://localhost:4173/')+'?test&survival')
 await ready()
 const start=await tick(0)
 assert.equal(start.count,0)
 assert.equal(await page.locator('#tasks').isVisible(),false)
 await page.keyboard.down('Shift')
 await page.keyboard.down('d')
 const run=await tick(45)
 assert(run.x-start.x>2&&run.stamina<start.stamina)
 assert(Math.abs(run.minutes-start.minutes-.675)<.01)
 await page.keyboard.up('d')
 await page.keyboard.up('Shift')
 const stopped=await tick(120)
 assert(stopped.stamina>run.stamina)
 await page.keyboard.press('Backquote')
 assert.equal((await tick(120)).minutes,stopped.minutes)
 await page.keyboard.press('Backquote')
 await page.evaluate(()=>{
   const g=window.boreal
   g.jump('Cabin')
   g.day.body.warmth=23
   for(let i=0;i<72;i++)g.step(1/30)
   g.draw()
 })
 if(process.env.OUT)await page.screenshot({path:process.env.OUT+'/autumn.jpg'})
 await chores(page)
 await continueChecks(page)
 assert.deepEqual(errors,[])
 console.log('Survival movement, clock, fatigue, pause and cold idle passed')
}finally{await browser.close()}
