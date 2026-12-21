// Capture the built game and in-world controls with the regular camera.
// Developer presets hold the lighting for direct comparisons.
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const output=process.env.OUT||'docs/crossing'
mkdirSync(output,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
page.setDefaultTimeout(150000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',msg=>{if(msg.type()==='error'){errors.push(msg.text());console.log(msg.text())}})
async function shoot(name,render=true){
  const info=await page.evaluate(render=>{
    const {renderer,step,draw}=window.boreal
    if(render){step(0);draw()}
    const {calls,triangles}=renderer.info.render
    return {calls,triangles,...renderer.info.memory}
  },render)
  await page.waitForTimeout(510)
  await page.screenshot({path:output+'/'+name+'.jpg',quality:94})
  console.log(name,JSON.stringify(info))
}
async function place(x,z,yaw,preset,level=.14,away=true){
  await page.evaluate(({x,z,yaw,preset,level,away})=>{
    const {day,play,step,ui}=window.boreal
    if(ui.screen)ui.close()
    const f=document.getElementById('preset')
    if(preset){f.value=preset;f.dispatchEvent(new Event('change'))}
    day.reach.level=level
    play.relocate(false,{x,z},yaw,away?'crossing':'home')
    for(let i=0;i<25;i++)step(.04)
  },{x,z,yaw,preset,level,away})
  await page.waitForTimeout(110)
}
try{
  await page.goto((process.env.URL||'http://localhost:4173/')+'?test&survival')
  await page.waitForFunction(()=>window.boreal?.ui)
  await place(23,-.82,1.57,'',.12,false)
  await shoot('post')
  await page.tap('#interact')
  await shoot('trail',false)
  await page.tap('[data-action=travel]')
  await page.evaluate(()=>{for(let i=0;i<61;i++)window.boreal.step(1/30)})
  await shoot('journey')
  await page.evaluate(()=>{for(let i=0;i<149;i++)window.boreal.step(1/30)})
  assert(await page.evaluate(()=>window.boreal.day.away))
  await shoot('arrival')
  await place(-11.4,.82,1.2,'')
  await shoot('fork')
  await place(-4.5,1,1.57,'summer')
  await shoot('ford')
  await place(-4.5,1,1.57,'storm',.92)
  await shoot('flood')
  await place(-.65,-18,1.57,'mist',.88)
  await shoot('bridge')
  await place(10.35,-10.6,2.86,'sunset')
  await shoot('shelter')
  await page.evaluate(()=>Object.assign(window.boreal.day.reach.fire,{fuel:370,embers:1,intensity:.96}))
  await place(11.9,-10.19,Math.PI,'dusk')
  await shoot('winter')
  await place(10.3,-13.95,0,'')
  await page.tap('#interact')
  await page.tap('[data-action=bed]')
  await page.evaluate(()=>{for(let i=0;i<120;i++)window.boreal.step(1/30)})
  await shoot('rest')
  await page.getByRole('button',{name:/^Sleep until/}).tap()
  await page.evaluate(()=>{for(let i=0;i<113;i++)window.boreal.step(1/30)})
  await shoot('bedroll')
  await place(8.3,7.18,Math.PI,'thaw',.58)
  await shoot('thaw')
  await place(8.3,7.18,Math.PI,'summer')
  await shoot('landing')
  await page.tap('#interact')
  await page.evaluate(()=>{for(let i=0;i<120;i++)window.boreal.step(1/30)})
  await shoot('cache',false)
  await place(0,1,0,'sunset',.12,false)
  await shoot('return')
  // After drawing both views, revisiting them should reuse GPU resources.
  const repeat=()=>page.evaluate(()=>{
    const g=window.boreal
    for(const remote of [true,false]){
      g.play.relocate(false,remote?{x:8.3,z:7.18}:{x:0,z:1},0,remote?'crossing':'home')
      g.step(.02)
      g.draw()
    }
    const {memory,programs}=g.renderer.info
    return {...memory,programs:programs.length}
  })
  const warm=await repeat()
  assert.deepEqual(await repeat(),warm)
  console.log('Revisited landing and cabin',warm)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
