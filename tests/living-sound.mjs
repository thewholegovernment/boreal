// Render the production spatial mixer into Web Audio without a GPU or
// microphone. The real touch/volume regression still lives in tests/sound.mjs.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const code=await build({stdin:{resolveDir:process.cwd(),contents:`
  export {voices,synth,sampleRate} from './src/living/audioVoices'
  export {soundStage,soundField} from './src/living/audioField'
`},bundle:true,platform:'browser',format:'iife',globalName:'acoustic',write:false})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
try{
  const page=await browser.newPage()
  await page.addScriptTag({content:code.outputFiles[0].text})
  const report=await page.evaluate(async()=>{
    const {voices,synth,sampleRate,soundStage,soundField}=acoustic
    const day={inside:false,away:true,air:{ice:0,wind:.05,hour:10,sunrise:5,sunset:21,daylight:1,winter:0}}
    const stats=[],buffers=new Map()
    let bytes=0
    for(const [name,[duration]] of Object.entries(voices)){
      const start=performance.now(),clip=synth(name),ms=performance.now()-start
      if(clip.length!==Math.round(duration*sampleRate))throw Error('Duration mismatch '+name)
      let peak=0,sum=0
      for(const v of clip){
        peak=Math.max(peak,Math.abs(v))
        sum+=v*v
      }
      if(!(peak>.9&&peak<=1&&sum/clip.length>1e-5&&Math.abs(clip.at(-1))<.001))throw Error('Bad signal '+name)
      buffers.set(name,clip)
      bytes+=clip.byteLength
      stats.push([name,ms])
    }
    const field=soundField(day,0,0)
    async function render(x,kind='loon',times=1,shot=false,silent=false){
      const ctx=new OfflineAudioContext(2,48000,48000)
      const stage=soundStage(ctx,ctx.destination)
      stage.store(kind,buffers.get(kind))
      stage.reset()
      stage.update(day,0,0,field)
      if(shot)stage.strike()
      for(let i=0;i<times;i++)stage.call(kind,x,0)
      if(silent)stage.reset()
      const wet=await ctx.startRendering()
      const energy=(k)=>wet.getChannelData(k).reduce((sum,x)=>sum+x*x,0)
      return [energy(0),energy(1)]
    }
    const left=await render(-6),right=await render(6),near=await render(0),far=await render(59)
    const muted=await render(0,'loon',1,false,true),masked=await render(0,'loon',1,true)
    const clamped=await render(0,'loon',500),beyond=await render(120)
    const at=(x,z)=>soundField(day,x,z)
    return {clips:stats.length,bytes,total:stats.reduce((s,[,ms])=>s+ms,0),longest:stats.sort((a,b)=>b[1]-a[1])[0],
      left,right,near,far,muted,masked,clamped,beyond,
      fields:[at(-461,689).fir,at(-397,205).grass,at(113,490).swamp,at(386,959).mill,at(-116,-811).falls,at(417,129).birch],
      west:at(-7,1).riverPan,east:at(7,1).riverPan}
  })
  console.log('Rendered mono sources, cold CPU ms and stereo energy',report)
  const {left,right,near,far,muted,masked,clamped,beyond,fields,west,east}=report
  assert(left[0]>8*left[1]&&right[1]>8*right[0])
  assert(near[0]>0&&near[0]>36*far[0]&&far[0]>0)
  assert(clamped[0]<2*near[0]&&clamped[0]>0)
  for(const silent of [muted,masked,beyond])assert.deepEqual(silent,[0,0])
  assert(fields.every(v=>v>.84))
  assert(west>.3&&east<-.3)
}finally{await browser.close()}
