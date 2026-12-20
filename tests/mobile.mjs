import {strict as assert} from 'node:assert'
export async function touchChecks(page){
  const cdp=await page.context().newCDPSession(page)
  const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const tick=n=>page.evaluate(n=>{
    const game=window.boreal
    for(let i=0;i<n;i++)game.step(1/30)
    return game.state()
  },n)
  const tap=selector=>page.locator(selector).tap({timeout:12000})
  async function center(sel,id=1){
    const box=await page.locator(sel).boundingBox()
    assert(box,sel+' is visible')
    return {x:box.x+box.width/2,y:box.y+box.height/2,id}
  }
  await tap('#run')
  const stick=await center('#stick')
  const drag={...stick,x:stick.x+44,y:stick.y-9}
  await touch('touchStart',stick)
  await touch('touchMove',drag)
  const after=await tick(36)
  assert(after.x>3.8,'Running stick moves east')
  const action=await center('#collect',2)
  await touch('touchStart',drag,action)
  await touch('touchEnd',drag)
  await touch('touchEnd')
  assert.equal((await tick(15)).count,1,'Concurrent pickup')
  await touch('touchStart',{x:380,y:160,id:3},{x:450,y:150,id:4})
  await touch('touchMove',{x:330,y:160,id:3},{x:500,y:150,id:4})
  await touch('touchEnd')
  assert((await tick(20)).zoom>1.3,'Pinch zoom')
  await tap('#menu');await tap('#clean')
  assert(await page.locator('main').isHidden())
  await page.touchscreen.tap(380,180)
  assert(await page.locator('main').isVisible())
  await tap('#menu');await tap('#dev');await tap('#reset')
  const pos=await tick(1)
  assert.equal(pos.count,0)
  assert.equal(pos.zoom,1)
  await tap('#full')
  await page.waitForTimeout(350)
  const full=await page.evaluate(()=>!!document.fullscreenElement)
  console.log('Fullscreen entered',full)
  if(full)await tap('#full')
  else assert.match(await page.innerText('#message'),/Fullscreen unavailable/)
  console.log('Touch checks passed')
}
