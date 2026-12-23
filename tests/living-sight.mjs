// Repeat identical sightlines on a preview of the old and current build.
// Trees are chosen by topology and planting seed, independent of draw order.
import {setup} from './high-browser.mjs'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir=process.env.OUT||'/tmp/living-sight'
mkdirSync(dir,{recursive:true})
const {page,at,ready,close}=await setup(844,390,true)
try{
  async function check(name,x,z,day=255,kind='',back=0,side=0,hour=13){
    await at(x,z,hour,day)
    const spot=await page.evaluate(({kind,x,z,back,side})=>{
      const {play}=window.boreal,c=play.crossing()
      if(!kind)return [x,z]
      const near=t=>Math.hypot(t.x-x,t.z-z)
      for(const t of c.trees.filter(t=>t.kind===kind&&t.height>6).sort((a,b)=>near(a)-near(b))){
        if(near(t)>26)break
        const dx=.40674,dz=.91355
        const a=t.x-dx*back-dz*side,b=t.z-dz*back+dx*side
        if(!c.passable(a,b))continue
        play.relocate(false,{x:a,z:b},0,'crossing')
        return [a,b,t.height,t.seed]
      }
      throw Error('No suitable tree '+kind)
    },{kind,x,z,back,side})
    await ready()
    const info=await page.evaluate(()=>{
      const {step,draw,player:p,renderer,play}=window.boreal
      step(0)
      for(let i=0;i<5;i++)step(.05)
      draw()
      return [p.y,renderer.info.render.calls,renderer.info.render.triangles,play.crossing().passable(p.x,p.z)]
    })
    // Compare the very same frozen frame with just the shader focus moved
    // away. No game debug switch, camera change or visibility override.
    let pixels
    if(process.env.MEASURE) pixels=await page.evaluate(()=>{
      const {renderer,draw}=window.boreal,gl=renderer.getContext()
      const render=renderer.render
      let changed=0
      renderer.render=function(scene,camera){
        const sample=()=>{
          render.call(this,scene,camera)
          const n=192,data=new Uint8Array(n*n*4)
          gl.readPixels((gl.drawingBufferWidth-n)>>1,(gl.drawingBufferHeight-n)>>1,n,n,gl.RGBA,gl.UNSIGNED_BYTE,data)
          return data
        }
        const normal=sample(),saved=new Map()
        scene.traverse(obj=>{
          if(!obj.isMesh)return
          const u=this.properties.get(obj.material)?.uniforms
          for(const key of ['eyeSubject','subject','traveller']){
            const pos=u?.[key]?.value
            if(!pos?.isVector3||saved.has(pos))continue
            saved.set(pos,pos.x);pos.x=1e4
          }
        })
        if(!saved.size)throw Error('No sightline uniforms')
        const full=sample()
        for(const [pos,x] of saved)pos.x=x
        for(let i=0;i<normal.length;i+=4)if(Math.abs(normal[i]-full[i])+Math.abs(normal[i+1]-full[i+1])+Math.abs(normal[i+2]-full[i+2])>8)changed++
        render.call(this,scene,camera)
      }
      try{draw()}finally{renderer.render=render}
      return changed
    })
    console.log(name,...spot,...info,'changed pixels',pixels)
    if(process.env.MEASURE==='check'){
      const {coverage,clearing}=await page.evaluate(()=>window.boreal.canopy)
      if(['sign','chest','bare','trunk','winter'].includes(name))assert.equal(pixels,0,name)
      if(name==='canopy'){
        assert(coverage>.55&&clearing.z>2.5,'Expected a dense stand')
        assert(pixels>2800&&pixels<34000,'Local window should leave the outer crowns intact')
      }
      if(name==='birch')assert(clearing.z<1&&pixels<2800,'Sparse birches need only shoulder clearance')
    }
    assert(info.at(-1))
    await page.screenshot({path:dir+'/'+name+'.png'})
  }
  await check('sign',-26.79,1.48)
  await check('chest',-12.55,-1.43)
  await check('bare',-410,-272,244,'snag',1.95,.31)
  await check('trunk',-410,-272,244,'snag',3.9,.04)
  await check('winter',423,147,20,'birch',3.22,.39)
  await check('birch',423,147,209,'birch',3.22,.39)
  await check('edge',-461,689,214,'fir',3.2,1.61)
  await check('canopy',-461,689,214,'fir',4.76,.36)
  await check('dusk',-461,689,217,'fir',4.76,.36,19.5)
  await check('inn',354,971)
}finally{await close()}
