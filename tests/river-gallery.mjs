// Capture the built game and in-world controls with the regular camera.
// Developer presets hold the lighting for direct comparisons.
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const output=process.env.OUT||'docs/river-country'
mkdirSync(output,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',
  args:['--disable-gpu-compositing','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
page.setDefaultTimeout(180000)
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
  await page.waitForTimeout(170)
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

  const views=[
    ['ashes',-77,-48,-2.4,'summer'],['net',19.97,-63,-1.12,'summer'],
    ['wintering',76,-34,3.15,'summer'],['ridge',46,-12,4,'summer'],
    ['log-bridge',-3,79,1.57,'summer'],['lodge',-17.6,44.8,1.72,'summer'],
    ['long-lake',-23.6,-63,1.35,'summer'],['narrows',-4.5,-94,1.57,'thaw',.42],
    ['vale',55,18,1.34,'sunset'],['white-meadow',-68,28,1.2,'summer'],
    ['burn',-74,-52,1.51,'summer'],['old-ford',-4.5,1,1.57,'summer'],
    ['east',19,1,1.27,'summer'],['shelter',10.6,-10,3.2,'summer'],
    ['post-snow',76,-34,2.8,'dusk'],['stores',76,-37,3.14,'summer'],
    ['lake-ice',20,-63,-1.5,'dusk'],['flood',4.5,-94,-1.54,'storm',.95],
    ['south',13,72,-.8,'mist'],['circuit',-39,-63,-2,'thaw'],
    ['log-flood',3,79,-1.54,'storm',.96],['camp',64,-36,1.57,'summer'],
    ['casting',19.97,-63,-1.12,'summer']
  ]
  for(const [name,...view] of views){
    if(process.env.ONLY&&!process.env.ONLY.split(',').includes(name))continue
    await place(...view)
    if(name==='casting')await page.evaluate(()=>{
      const {play,day,step}=window.boreal
      day.stores.transfer('rod',1,false)
      const bank=play.sites.find(s=>s.id==='fish-long-east')
      const cast=play.tools.choices(bank).find(c=>c.id==='fish')
      play.start(cast,bank)
      for(let i=0;i<160&&play.fishing.stage!=='wait';i++)step(1/30)
      if(play.fishing.stage!=='wait')throw Error('Unable to cast at Long Lake')
      for(let i=0;i<30;i++)step(1/30)
    })
    await shoot(name)
  }
  await page.keyboard.press('m')
  await shoot('sketch',false)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
