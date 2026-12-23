import {setup,walkKeys} from '../../tests/high-browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir=process.env.OUT||'/tmp/boreal-sight'
mkdirSync(dir,{recursive:true})
const {page,at,close}=await setup(415,706,true)
const shot=async name=>page.screenshot({path:dir+'/'+name+'.jpg',quality:92})
let save
try{
  const x=420.25,z=165.25
  await at(x,z,11+40/60,247)
  save=await page.evaluate(({x,z})=>{
    const {day,step,draw,saves,play}=window.boreal
    step(0)
    const a=day.wildlife['vale-east']
    Object.assign(a,{x:x+3,z:z-1,down:day.body.minutes,cleared:false,yaw:1.84})
    if(!play.crossing().passable(a.x,a.z))throw Error('Invalid recovery fixture')
    step(.05);draw()
    if(!saves.save())throw Error(saves.error)
    return localStorage.getItem('boreal.survival.test')
  },{x,z})
  writeFileSync(dir+'/birch-save.json',save)
  // Paired frames. Measure pixels contributed by the fallen animal both
  // with and without the tree batches. Keep the camera and clock locked.
  async function sample(mode){
    const result=await page.evaluate(mode=>{
      const {canopy:g,day,step,draw,renderer}=window.boreal
      const a=day.wildlife['vale-east']
      const gl=renderer.getContext(),render=renderer.render
      const n=gl.drawingBufferWidth,m=gl.drawingBufferHeight
      const read=()=>{
        const data=new Uint8Array(n*m*4)
        gl.readPixels(0,0,n,m,gl.RGBA,gl.UNSIGNED_BYTE,data)
        return data
      }
      function diff(one,two){
        let pixels=0
        for(let i=0;i<one.length;i+=4)
          if(Math.abs(one[i]-two[i])+Math.abs(one[i+1]-two[i+1])+Math.abs(one[i+2]-two[i+2])>36)pixels++
        return pixels
      }
      g.enabled=mode!=='before'
      if(mode==='after'){
        for(let i=0;i<32;i++)step(.05)
      }
      draw()
      const frame=()=>{
        let normal,reference
        renderer.render=function(scene,camera){
          render.call(this,scene,camera)
          normal=read()
          const trees=[]
          scene.traverseVisible(obj=>{
            if(obj.isMesh&&this.properties.get(obj.material)?.uniforms?.eyeSubject)trees.push(obj)
          })
          if(!trees.length)throw Error('No tree batches')
          for(const o of trees)o.visible=false
          render.call(this,scene,camera)
          reference=read()
          for(const o of trees)o.visible=true
        }
        try{draw()}finally{renderer.render=render}
        return {normal,reference}
      }
      const visible=frame()
      a.cleared=true
      const ground=frame()
      a.cleared=false
      draw()
      const pixels=diff(visible.normal,ground.normal),full=diff(visible.reference,ground.reference)
      return {mode,pixels,full,fraction:Math.round(100*pixels/Math.max(1,full)),coverage:g.coverage,radius:g.clearing.z,reach:g.recovery.w}
    },mode)
    await shot(mode)
    console.log(JSON.stringify(result))
    return result
  }
  const before=await sample('before'),after=await sample('after')
  writeFileSync(dir+'/visibility.json',JSON.stringify({before,after}))
  assert(after.full>75&&after.fraction>=70,'Carcass hidden in Birch Vale')
  assert(after.radius>2.5,'Overlapping crowns failed to open')
  await walkKeys(page,[[x+1.55,z-.55]])
  await page.keyboard.press('e')
  if(await page.evaluate(()=>window.boreal.ui.screen==='action'))await page.locator('[data-action=dress]').tap({timeout:3500})
  const result=await page.evaluate(()=>{
    const {day,play,step,draw}=window.boreal
    const choice=play.active?.id
    for(let i=0;i<900&&play.active;i++)step(1/30)
    for(let i=0;i<36;i++)step(1/30)
    draw()
    return {choice,cleared:day.wildlife['vale-east'].cleared,raw:day.stores.pack.raw}
  })
  console.log(result)
  assert.equal(result.choice,'dress')
  assert(result.cleared&&result.raw===5)
  await shot('recovered')
} catch(e){
  await shot('failure').catch(()=>{})
  throw e
} finally {await close()}
