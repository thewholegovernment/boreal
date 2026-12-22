// Drive two minutes of the actual environmental layers, with a stationary
// observer and no WebGL. Verify a storm or a change of season clears the air.
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const code=await build({stdin:{resolveDir:process.cwd(),contents:`
  export {Day} from './src/survival/day'
  export {airLife} from './src/living/air'
  export {hawk} from './src/living/hawk'
  export {Group,Vector3} from 'three'
`},bundle:true,platform:'browser',format:'iife',globalName:'sky',write:false})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
try{
  const page=await browser.newPage()
  await page.addScriptTag({content:code.outputFiles[0].text})
  const report=await page.evaluate(()=>{
    const {Day,Group,Vector3,airLife,hawk}=sky
    const day=new Day(),parent=new Group(),canopy=airLife(parent),soar=hawk(parent)
    day.region='crossing'
    const flecks=parent.getObjectByName('Canopy drift'),bird=parent.getObjectByName('Redtail shadow')
    const calls=[]
    const f={day,t:0,dt:1/30,player:new Vector3(-418,0,227),quality:'balanced',
      trees:[],height:()=>0,open:()=>true,call:(kind)=>calls.push(kind)}
    function sample(date,kind,trees=[]){
      const e=day.env
      e.seek(date);e.setHour(12);e.setWeather('clear')
      day.sampleAir()
      if(kind==='drip')day.air.wetness=.98
      if(kind==='night'){e.setHour(0);day.sampleAir()}
      if(kind==='storm'){e.setWeather('storm');day.sampleAir()}
      f.trees=trees
      let count=0,shadow=false
      for(let i=0;i<3600;i++){
        f.reset=i===0;f.t=i*f.dt
        canopy(f);soar(f)
        if(flecks.visible)count=Math.max(count,flecks.geometry.drawRange.count/6)
        if(bird.visible)shadow=true
      }
      return {count,shadow}
    }
    const fir={seed:12,x:-416,y:0,z:227,height:10,kind:'fir'}
    return {warm:sample(203),storm:sample(203,'storm'),dark:sample(203,'night'),
      snow:sample(14,'snow',[fir]),drip:sample(130,'drip',[fir]),
      leaves:sample(281,'leaves',[{...fir,kind:'birch'}]),calls}
  })
  console.log(report)
  assert(report.warm.shadow&&report.warm.count>0)
  assert(!report.storm.shadow&&!report.storm.count&&!report.dark.shadow&&!report.dark.count)
  assert(report.snow.count>5&&report.calls.includes('bough'))
  assert(report.leaves.count>0&&report.drip.count>0&&report.calls.includes('drip'))
}finally{await browser.close()}
