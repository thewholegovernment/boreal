// Direct Chromium frames at the game's normal camera positions.
// The inspection clock advances without waiting for real-time GPU throughput.
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const dir=process.env.OUT||'docs/screens'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
async function capture(mobile){
 const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1920,height:1080},deviceScaleFactor:mobile?2:1,hasTouch:mobile,isMobile:mobile})
 page.setDefaultTimeout(120000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto((process.env.URL||'http://localhost:4173/')+'?test')
 await page.waitForFunction(()=>!!window.boreal)
 const shots=mobile?[['mobile','Cabin']]:[
   ['clearing','Cabin'],['dusk','Cabin',1],['lookout','Lookout'],['bridge','Bridge'],
   ['waterfall','Waterfall'],['woodland','Woodland'],['trail','Trail'],['pool','Pool'],
   ['traveller','Cabin'],['gameplay','Cabin'],['ridge','Ridge']
 ]
 for(const [name,key,light=0] of shots){
   if(process.argv.length>2&&!process.argv.includes(name))continue
   console.time(name)
   await page.evaluate(([name,key,light])=>{
     const game=window.boreal
     document.body.classList.toggle('clean',!['gameplay','mobile'].includes(name))
     game.jump(key)
     if(light)document.getElementById('light').click()
     else if(game.state().dusk>.5)document.getElementById('light').click()
     for(let i=0;i<135;i++)game.step(1/30)
     if(name==='traveller'){
       window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyD'}))
       for(let i=0;i<25;i++)game.step(1/30)
       window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyD'}))
     }
     game.draw()
   },[name,key,light])
   await page.screenshot({path:dir+'/'+name+'.png'})
   console.timeEnd(name)
 }
 await page.close()
 assert.deepEqual(errors,[])
}
try{
 if(process.argv.length===2||process.argv.includes('mobile'))await capture(true)
 if(process.argv[2]!=='mobile'||process.argv.length>3)await capture(false)
}finally{await browser.close()}
