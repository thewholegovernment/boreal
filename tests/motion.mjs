import {chromium} from 'playwright-core'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
const w=844,h=390
const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:true,isMobile:true})
page.setDefaultTimeout(120000)
page.on('pageerror',console.error)
try{
 await page.goto((process.env.URL||'http://localhost:4173/')+'?test')
 await page.waitForFunction(()=>!!window.boreal)
 if(process.env.STRESS)await page.evaluate(key=>{
   const game=window.boreal
   game.jump(key)
   const preset=document.getElementById('preset')
   preset.value='dusk';preset.dispatchEvent(new Event('change'))
 },process.env.STRESS)
 const dir=process.env.OUT||'/workspace/scratch'
 await page.evaluate(()=>window.boreal.draw())
 await page.screenshot({path:dir+'/mobile.png'})
 const times=[],draws=[],triangles=[]
 await page.keyboard.down('d')
 for(let i=0;i<8;i++){
   const result=await page.evaluate(()=>{
     const g=window.boreal
     const gl=g.renderer.getContext()
     const before=performance.now()
     for(let i=0;i<6;i++)g.step(1/30)
     g.draw()
     gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
     return [performance.now()-before,g.state().x,g.renderer.info.render.triangles,g.renderer.info.render.calls]
   })
   times.push(result[0]);triangles.push(result[2]);draws.push(result[3])
   console.log(result)
   if(i%2===1)await page.screenshot({path:dir+'/move'+i+'.png'})
 }
 await page.keyboard.up('d')
 times.sort((a,b)=>a-b)
 const range=values=>[Math.min(...values),Math.max(...values)]
 console.log({medianMS:(times[3]+times[4])/2,draws:range(draws),triangles:range(triangles)})
 if(!process.env.STRESS){
 await page.evaluate(()=>{const g=window.boreal;g.preset('low');g.view('Woodland');g.draw()})
 await page.screenshot({path:dir+'/low.png'})
 }
}finally{await browser.close()}
