// Render one worker at a time, with the same world axes and shelter gain
// as a moving listener in High Water. No speakers or audio files needed.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const code=await build({stdin:{resolveDir:process.cwd(),contents:`
  export {sampleRate,synth} from './src/living/audioVoices'
  export {soundStage,soundField} from './src/living/audioField'
`},platform:'browser',format:'iife',globalName:'audio',bundle:true,write:false})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
try{
  const page=await browser.newPage()
  await page.addScriptTag({content:code.outputFiles[0].text})
  const report=await page.evaluate(async()=>{
    const {sampleRate,synth,soundStage,soundField}=audio
    const day={away:true,air:{ice:1}}
    const x=382,z=960,field=soundField(day,x,z)
    const rows=[]
    for(const kind of ['hammer','saw','chop','crate','carpentry']){
      const clip=synth(kind)
      async function render(dx=0,dz=0,{roof=false,times=1,stop=false,strength=1}={}){
        const ctx=new OfflineAudioContext(2,sampleRate,sampleRate)
        const stage=soundStage(ctx,ctx.destination)
        stage.store(kind,clip)
        stage.reset()
        stage.update(day,x,z,{...field,roof})
        for(let n=0;n<times;n++)stage.call(kind,x+dx,z+dz,strength)
        if(stop)stage.reset()
        const buffer=await ctx.startRendering()
        const energy=i=>buffer.getChannelData(i).reduce((sum,v)=>sum+v*v,0)
        return [energy(0),energy(1)]
      }
      const [near]=await render(),[far]=await render(0,-9),[approach]=await render(0,-20)
      const [eastL,eastR]=await render(5),[southL,southR]=await render(0,5)
      const [indoors]=await render(0,0,{roof:true})
      const [soft]=await render(0,0,{strength:.5})
      const [burst]=await render(0,0,{times:60})
      const silent=[...await render(-33),...await render(0,0,{stop:true}),...await render(0,0,{strength:0})]
      rows.push({kind,bytes:clip.byteLength,near,far,approach,indoors,soft,burst,eastL,eastR,southL,southR,silent})
    }
    return rows
  })
  for(const r of report){
    assert(r.eastR>6*r.eastL&&r.southL>2*r.southR,r.kind)
    assert(r.near>2*r.far&&r.far>0,r.kind)
    assert(r.approach<r.far&&(r.kind==='crate'?r.approach===0:r.approach>0),r.kind)
    assert(r.indoors>r.near*.04&&r.indoors<r.near*.08,r.kind)
    assert(r.soft>r.near*.18&&r.soft<r.near*.32,r.kind)
    assert(r.burst>r.near*.72&&r.burst<r.near*1.3,r.kind)
    assert(r.silent.every(v=>v===0),r.kind)
  }
  console.table(report.map(({kind,bytes,near,far,indoors})=>({kind,bytes,near,far,indoors})))
}finally{await browser.close()}
