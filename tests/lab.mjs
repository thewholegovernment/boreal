// Run against npm run preview. MOBILE=1 emulates a landscape phone.
// OUT=/path/to/folder also captures the actual UI at the selected viewport.
import {chromium} from 'playwright-core'
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'

const mobile=Boolean(process.env.MOBILE)
const viewport={width:Number(process.env.W||(mobile?844:1280)),height:Number(process.env.H||(mobile?390:720))}
const out=process.env.OUT
if(out)mkdirSync(out,{recursive:true})
const browser=await chromium.launch({
  executablePath:process.env.CHROME||'/usr/bin/chromium',
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']
})
const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile})
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,600))}})
page.setDefaultTimeout(120000)
const click=selector=>mobile?page.tap(selector,{timeout:15000}):page.click(selector,{timeout:15000})
const scrub=seconds=>page.fill('#lab-time',String(Math.round(seconds*10000)/10000))
const clip=id=>'#lab-actions button[data-clip="'+id+'"]'
const lab=()=>page.evaluate(()=>{
  const {clip,time,playing,angle,pitch,zoom,debug,woodland,equipment}=window.boreal.lab
  return {id:clip.id,duration:clip.duration,time,playing,angle,pitch,zoom,debug,woodland,equipment}
})
const game=()=>page.evaluate(()=>{
  const {state,environment,renderer}=window.boreal
  const {day,hour,speed,weather,automatic,snow}=environment
  const {width,height}=renderer.domElement
  return {...state(),day,hour,speed,weather,automatic,snow,width,height}
})
async function capture(name){
  await page.evaluate(()=>{
    const {lab}=window.boreal
    lab.tick(0)
    lab.draw()
  })
  if(!out)return
  await page.screenshot({path:join(out,'lab-'+(mobile?'mobile-':'desktop-')+name+'.png')})
}

// Tap, drag and release with a real pointer, including on the touch layout.
async function drag(selector,dx,dy,hold){
  const bounds=await page.locator(selector).boundingBox()
  assert(bounds,selector+' is visible')
  const x=bounds.x+bounds.width/2,y=bounds.y+bounds.height/2
  if(mobile){
    const cdp=await page.context().newCDPSession(page)
    const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    await touch('touchStart',{x,y})
    await touch('touchMove',{x:x+dx,y:y+dy})
    if(hold)await hold()
    await touch('touchEnd')
    await cdp.detach()
  }else{
    await page.mouse.move(x,y);await page.mouse.down()
    await page.mouse.move(x+dx,y+dy,{steps:4})
    await page.mouse.up()
  }
}

async function open(){
  await click('#menu')
  await click('#dev')
  await click('#openLab')
  await page.waitForFunction(()=>!!window.boreal.lab)
  await page.waitForSelector('#lab-view')
  assert(await page.isHidden('#panel'))
}

async function library(){
  if(await page.isHidden('#lab-shelf'))await click('#lab-library')
  await page.waitForSelector('#lab-shelf',{timeout:8000})
}
async function checkLibrary(){
  await library()
  const clips=await page.evaluate(()=>window.boreal.lab.clips.map(({id,name,category})=>({id,name,category})))
  const count=()=>page.locator('#lab-actions button[data-clip]').count()
  assert.equal(await count(),clips.length,'Every clip must be selectable')
  const walk=clips.find(c=>c.id==='walk')
  await page.selectOption('#lab-category',walk.category)
  assert.equal(await count(),clips.filter(c=>c.category===walk.category).length)
  await page.fill('#lab-search','waLk')
  assert(await page.isVisible(clip('walk')))
  assert(await page.isHidden(clip('run')))
  await capture('library')
  await click(clip('walk'))
  assert.equal((await lab()).id,'walk')
  assert.equal(await page.textContent('#lab-title'),walk.name)
  await library()
  await page.selectOption('#lab-category','')
  await page.fill('#lab-search','')
  await click(clip('run'))
  assert.equal((await lab()).id,'run')
}

async function checkPlayback(){
  await click('#lab-restart')
  assert.equal((await lab()).time,0)
  await page.selectOption('#lab-speed','0.5')
  const tick=()=>page.evaluate(()=>{
    for(let i=0;i<6;i++)window.boreal.lab.tick(1/30)
  })
  const near=async expected=>assert(Math.abs((await lab()).time-expected)<1e-5,'Expected time '+expected)
  await tick()
  await near(.1)
  await click('#lab-play')
  assert(!(await lab()).playing)
  await tick()
  await near(.1)
  await click('#lab-next')
  await near(.1+1/30)
  await click('#lab-back')
  await near(.1)
  const {duration}=await lab()
  await scrub(duration-.04)
  await near(duration-.04)
  assert.equal(await page.textContent('#lab-event'),'left-step')
  // Running should loop past the seam, then stop at the end with loop off.
  assert.equal(await page.getAttribute('#lab-loop','aria-pressed'),'true')
  await click('#lab-play')
  await tick()
  await near(.06)
  await click('#lab-loop')
  await scrub(duration-.04)
  await click('#lab-play')
  await tick()
  await near(duration)
  assert(!(await lab()).playing)
  await click('#lab-loop')
  await page.selectOption('#lab-speed','1')
  // Verify that scrubbing the run actually changes the rendered actor.
  const changes=await page.evaluate(()=>{
    const {renderer,lab}=window.boreal
    const gl=renderer.getContext()
    const box=document.getElementById('lab-view').getBoundingClientRect()
    const x=gl.drawingBufferWidth*(box.left+box.width/2)/innerWidth
    const y=gl.drawingBufferHeight*(1-(box.top+box.height/2)/innerHeight)
    function sample(phase){
      lab.seek(lab.clip.duration*phase)
      lab.draw()
      const data=new Uint8Array(128*128*4)
      gl.readPixels(x-64,y-64,128,128,gl.RGBA,gl.UNSIGNED_BYTE,data)
      return data
    }
    const a=sample(.16),b=sample(.62)
    return a.filter((v,i)=>i%4===0&&Math.abs(v-b[i])>10).length
  })
  assert(changes>50,'Scrubbing should change the pose on screen')
}

async function checkSequence(){
  await library()
  await page.fill('#lab-search','rifle')
  assert.equal(await page.textContent('#lab-all'),'▶ Play 14')
  await click('#lab-all')
  const played=await page.evaluate(()=>{
    const {lab}=window.boreal,ids=[]
    for(let i=0;i<14;i++){
      ids.push(lab.clip.id)
      lab.tick(lab.clip.duration+.01)
    }
    return ids
  })
  assert.equal(new Set(played).size,14)
  assert(played.includes('gun-reload')&&!(await lab()).playing)
  if(await page.isHidden('#lab-desk'))await click('#lab-settings')
  const equipment=await page.locator('#lab-gear option').evaluateAll(nodes=>nodes.slice(2).map(n=>n.value))
  for(const id of equipment){
    await page.selectOption('#lab-gear',id)
    assert(await page.isVisible('#lab-showcase'),id)
  }
  for(const [id,expected] of [['long-gun',14],['axe',8],['lantern',5]]){
    if(await page.isHidden('#lab-desk'))await click('#lab-settings')
    await page.selectOption('#lab-gear',id)
    await click('#lab-showcase')
    assert.equal(await page.evaluate(()=>window.boreal.lab.total),expected)
  }
  await library()
  await page.selectOption('#lab-category','')
  await click(clip('stand'))
}

async function checkEvents(){
  await library()
  await page.fill('#lab-search','wood-impact')
  await click(clip('split'))
  if(await page.isHidden('#lab-desk'))await click('#lab-settings')
  await page.selectOption('#lab-jump',{index:1})
  const current=await lab()
  assert(!current.playing && Math.abs(current.time/current.duration-.578)<1e-6)
  assert.equal(await page.textContent('#lab-event'),'wood-impact')
  await capture('split')
  if(await page.isHidden('#lab-desk'))await click('#lab-settings')
  await page.selectOption('#lab-follow','axe-rest')
  await page.evaluate(()=>window.boreal.lab.tick(1))
  assert.equal((await lab()).id,'axe-rest')
  await page.evaluate(()=>window.boreal.lab.tick(.12))
  await capture('blend')
  await library()
  await page.fill('#lab-search','')
  await click(clip('stand'))
}

async function checkCamera(){
  const initial=await lab()
  await drag('#lab-view',59,23)
  assert.notEqual((await lab()).angle,initial.angle)
  assert.notEqual((await lab()).pitch,initial.pitch)
  await library()
  await click(clip('kneel'))
  assert.equal((await lab()).id,'kneel')
  await scrub((await lab()).duration*.55)
  if(await page.isHidden('#lab-desk'))await click('#lab-settings')
  await click('#lab-reset')
  assert.equal((await lab()).zoom,1)
  await click('#lab-closeup')
  assert((await lab()).zoom>1)
  for(const [id,value] of [['angle',42],['pitch',21],['zoom',4]]){
    await page.fill('#lab-'+id,String(value))
    assert.equal((await lab())[id],value)
  }
  await page.selectOption('#lab-gear','stick')
  assert.equal((await lab()).equipment,'stick')
  await click('#lab-debug')
  assert((await lab()).debug)
  const blend=await page.getAttribute('#lab-blend','aria-pressed')
  await click('#lab-blend')
  assert.notEqual(await page.getAttribute('#lab-blend','aria-pressed'),blend)
  await capture('settings')
  if(await page.isVisible('#lab-shade'))await click('#lab-fold-settings')
  await click('#lab-woodland')
  assert((await lab()).woodland)
  await capture('woodland')
  await click('#lab-studio')
  assert(!(await lab()).woodland)
  await click('#lab-hide')
  assert(await page.isHidden('#lab-close'))
  await click('#lab-view')
  assert(await page.isVisible('#lab-close'))
}

async function checkReturn(before){
  await click('#lab-close')
  await page.waitForSelector('#lab-view',{state:'hidden'})
  assert.deepEqual(await game(),before,'Leaving the lab must restore the game, clock and canvas')
  assert(await page.isVisible('#menu'))
  const advance=()=>page.evaluate(()=>{
    const g=window.boreal
    for(let i=0;i<15;i++)g.step(1/30)
  })
  if(mobile)await drag('#stick',41,0,advance)
  else{
    await page.keyboard.down('d')
    await advance()
    await page.keyboard.up('d')
  }
  const after=await game()
  assert(after.x>before.x+.4,'Controls should move the player east after leaving')
  assert(after.hour>before.hour,'The clock should resume')
  assert.equal(after.zoom,before.zoom,'Preview gestures must not zoom the game')
  const restored=await page.evaluate(()=>{
    const g=window.boreal
    g.draw()
    const gl=g.renderer.getContext(), pixels=new Uint8Array(64*64*4)
    gl.readPixels(gl.drawingBufferWidth/2-32,gl.drawingBufferHeight/2-32,64,64,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    return {detail:new Set(pixels.filter((_,i)=>i%4===0)).size,scissor:g.renderer.getScissorTest()}
  })
  assert(!restored.scissor && restored.detail>15,'The full game viewport should render after exit')
}

try{
  const url=new URL(process.env.URL||'http://localhost:4173/')
  url.searchParams.set('test','')
  await page.goto(url.href)
  await page.waitForFunction(()=>!!window.boreal)
  // Distinguish a preserved game from a silently recreated one.
  await page.evaluate(()=>{
    const g=window.boreal
    g.jump('Lookout');g.jump('Bridge')
    g.environment.seek(173)
    g.environment.speed=6
  })
  const before=await game()
  assert(before.reached&&!before.returned)
  await open()
  await capture('studio')
  await checkLibrary()
  await checkPlayback()
  await checkSequence()
  await checkEvents()
  await checkCamera()
  assert.deepEqual(await game(),before,'Previewing clips cannot advance gameplay')
  await checkReturn(before)
  assert.deepEqual(errors,[])
  console.log('Animation controls and game isolation passed',viewport,mobile?'touch':'desktop')
}catch(error){
  if(out)await page.screenshot({path:join(out,'lab-'+(mobile?'mobile':'desktop')+'-failure.png')})
  throw error
}finally{
  await browser.close()
}
