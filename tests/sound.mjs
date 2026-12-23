import {strict as assert} from 'node:assert'
import {chromium} from 'playwright-core'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:667,height:375}})
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
page.setDefaultTimeout(150000)
const tap=selector=>page.locator(selector).tap()
const choose=name=>page.locator('.menu-choice').filter({hasText:name}).tap()
// Meter the actual master output while leaving the browser destination intact.
await page.addInitScript(()=>{
  const connect=AudioNode.prototype.connect
  AudioNode.prototype.connect=function(node,...args){
    if(node===this.context.destination){
      window.meter=this.context.createAnalyser()
      connect.call(this,window.meter)
    }
    return connect.call(this,node,...args)
  }
})
const peak=()=>page.evaluate(()=>{
  const v=new Float32Array(meter.fftSize)
  meter.getFloatTimeDomainData(v)
  return Math.max(...v.map(Math.abs))
})
// A slow first render may take longer than the audio fade itself. Wait for
// the game to mix the newly selected screen before timing the fade.
async function settledPeak(){
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  await page.waitForTimeout(1100)
  return peak()
}
try{
  await page.goto(process.env.URL||'http://localhost:4193/')
  await choose('New game')
  await choose('Begin')
  await page.waitForFunction(()=>window.meter?.context.state==='running')
  const signal=await settledPeak()
  console.log('Forest peak',signal)
  assert(signal>.0001&&signal<1)
  await tap('#satchelBtn')
  await page.locator('.bk-close').waitFor({state:'visible'})
  const journal=await settledPeak()
  console.log('Journal peak',journal)
  assert(journal>.0001&&journal<1,'The forest should remain audible with the satchel open')
  await tap('.bk-close')
  await tap('#menu')
  await choose('Settings')
  assert(await settledPeak()<.00001)
  await choose('Sound')
  await choose('Sound')
  await choose('Back')
  await choose('Resume')
  assert(await settledPeak()<.00001)
  await page.reload()
  await choose('Settings')
  assert.match(await page.locator('.menu-choice').filter({hasText:'Sound'}).innerText(),/off/i)
  await choose('Sound')
  assert.deepEqual(errors,[])
  console.log('Live journal, pause, mute, persistence and touch passed')
}finally{await browser.close()}
