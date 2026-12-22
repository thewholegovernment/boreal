// Same frozen clock, moving actors and camera on both sides of a release.
// Measure submission separately from software rasterization and readback.
import {setup} from './high-browser.mjs'
const {page,at,close}=await setup(844,390,true)
try {
  for (const [x,z,hour] of [[350,980,10],[354,970,19.25],[335,983,10]]){
    await at(x,z,hour)
    console.log(x,z,await page.evaluate(()=>{
      const {renderer,step,draw}=window.boreal,gl=renderer.getContext()
      const pixel=new Uint8Array(4),cpu=[],gpu=[]
      for(let i=-3;i<9;i++){
        const start=performance.now()
        step(.04);draw()
        const cpuTime=performance.now()-start
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
        if(i>=0){cpu.push(cpuTime);gpu.push(performance.now()-start)}
      }
      const median=v=>v.sort((a,b)=>a-b)[4].toFixed(2)
      const {calls,triangles}=renderer.info.render
      return {cpu:median(cpu),withRead:median(gpu),calls,triangles,width:gl.drawingBufferWidth,height:gl.drawingBufferHeight}
    }))
  }
} finally { await close() }
