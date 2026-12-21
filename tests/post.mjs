// Capture the built game and in-world controls with the regular camera.
// Developer presets hold the lighting for direct comparisons.
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const output=process.env.OUT||'docs/pine-bank'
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
  await page.goto((process.env.URL||'http://localhost:4193/')+'?test&survival')
  await page.waitForFunction(()=>window.boreal?.ui)

  const blocked=await page.evaluate(()=>{
    const {play}=window.boreal
    const road=[[-27,1],[-34,2],[-42,4],[-49,5],[-55,5],[-62,2],[-70,1],[-76,3],[-81,5],[-84,4]]
    const blocked=[]
    for(let i=1;i<road.length;i++){
      const [x,z]=road[i-1],[u,v]=road[i]
      for(let j=0;j<=50;j++){
        const a=x+(u-x)*j/50,b=z+(v-z)*j/50
        if(!play.nav.open(a,b)){blocked.push([a,b]);break}
      }
    }
    return blocked
  })
  console.log('Blocked',blocked)
  for(const [name,x,z,preset] of [['bend',-27,1,'summer'],['yard',-82,6,'summer'],['winter',-83,5,'dusk'],['counter',-84,4,'summer']]){
    await place(x,z,Math.PI,preset,.14,false)
    await shoot(name)
  }
  await page.evaluate(()=>window.boreal.day.stores.pack.pelt=1)
  await page.locator('#interact').tap()
  await shoot('terms',false)
  await page.locator('[data-action=trade-pelt]').tap()
  await page.evaluate(()=>{
    const {play,day,step}=window.boreal
    if(play.active?.id!=='trade-pelt')throw Error('No trade started')
    step(.05);play.cancel(true);step(0)
    if(day.stores.pack.pelt!==1||day.stores.pack.shot||day.stores.records['trade-due'])throw Error('Charged on cancel')
  })
  await page.locator('#interact').tap()
  await page.locator('[data-action=trade-pelt]').tap()
  const result=await page.evaluate(()=>{
    const {day,step,saves,play}=window.boreal
    for(let i=0;i<150;i++)step(1/30)
    if(!saves.save()||!saves.resume())throw Error(saves.error)
    return [day.stores.pack.pelt,day.stores.pack.shot,day.stores.records['trade-shot'],play.root.position.x]
  })
  assert.deepEqual(result,[0,2,10,-84])
  assert.deepEqual(blocked,[])
  assert.deepEqual(errors,[])
  console.log('Barter and reload passed')
}finally{await browser.close()}
