// Same traveller, time and framing at both ends of the extinguishing clip.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
const dir=process.env.OUT||'/workspace/scratch/lantern'
mkdirSync(dir,{recursive:true})
const page=await browser.newPage({viewport:{width:720,height:440}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(120000)
try{
  await page.goto((process.env.URL||'http://localhost:4173/')+'?test')
  await page.waitForFunction(()=>!!window.boreal)
  const frames=await page.evaluate(async()=>{
    const g=window.boreal
    g.view('Cabin',23.5,1)
    await g.openLab()
    const lab=g.lab
    lab.choose('lantern-snuff')
    lab.playing=false
    lab.woodland=true
    lab.angle=14
    lab.pitch=33
    lab.zoom=4.2
    lab.viewport(0,0,innerWidth,innerHeight)
    const canvas=g.renderer.domElement,gl=g.renderer.getContext()
    return [0,1].map(t=>{
      lab.seek(t*lab.clip.duration)
      lab.draw()
      const block=new Uint8Array(200*170*4)
      gl.readPixels(canvas.width/2-100,canvas.height/2-85,200,170,gl.RGBA,gl.UNSIGNED_BYTE,block)
      let red=0
      for(let i=0;i<block.length;i+=4)red+=block[i]
      return {image:canvas.toDataURL(),red}
    })
  })
  for(const [index,f] of frames.entries()){
    writeFileSync(join(dir,index?'dark.png':'lit.png'),Buffer.from(f.image.split(',')[1],'base64'))
  }
  assert.deepEqual(errors,[])
  assert(frames[0].red>frames[1].red*1.05,'Lantern should light the traveller and clearing')
  console.log('Lantern on and off at the same hour passed',frames.map(f=>f.red))
}finally{await browser.close()}
