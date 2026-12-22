// Start at each junction, then use regular WASD controls for the whole line.
// Run against npm run preview or set URL to the deployed site's root.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {riverReach} from './river-reach.mjs'
import {build} from 'esbuild'

const {outputFiles}=await build({
  stdin:{resolveDir:process.cwd(),contents:`
    export {circuits} from './src/crossing/roads'
    import {ranges} from './src/survival/ranges'
    import {runs} from './src/survival/runs'
    import {banks} from './src/survival/fishingBanks'
    import {windfallSites} from './src/survival/windfallSites'
    import {offset} from './src/survival/camp'
    import {outerPatches} from './src/crossing/outlands'
    const here=s=>s.region==='crossing'&&Math.abs(s.x??s.path[0][0])<=104&&Math.abs(s.z??s.path[0][1])<=104
    const points=[...runs,...banks].filter(here).map(s=>[s.id,s.x,s.z])
    for(const [,x,z,id] of outerPatches)points.push([id,x,z])
    for(const s of windfallSites.filter(here))for(const d of [-.854,-.48,0]){
      const {x,z}=offset(s,0,d)
      points.push([s.id,x,z])
    }
    export const sites={points,animals:ranges.filter(here)}
    export {fordZ,narrowsZ,logZ} from './src/crossing/land'`},
  bundle:true,platform:'node',format:'esm',write:false
})
const {sites,circuits,fordZ,narrowsZ,logZ}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',
  args:['--disable-gpu-compositing','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
const page=await browser.newPage({viewport:{width:844,height:390}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(120000)
const at=([x,z],level=.1)=>page.evaluate(({x,z,level})=>{
  const {day,play}=window.boreal
  day.env.speed=0
  day.reach.level=level
  play.relocate(false,{x,z},0,'crossing')
  if(!play.crossing().passable(x,z))throw Error('Blocked start at '+[x,z])
},{x,z,level})

const walk=(name,points,blocked=false)=>page.evaluate(({name,points,blocked})=>{
  const {day,play,step,player:p}=window.boreal
  const {trees}=play.crossing()
  const held=new Set()
  function hold(code,on){
    if(held.has(code)===on)return
    if(on)held.add(code)
    else held.delete(code)
    window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
  }
  // Estimate potential crown crossings on the camera ray through the chest.
  // This checks placement only. Real branches, cutaways and rocks need images.
  const yaw=24*Math.PI/180,s=Math.sin(yaw),c=Math.cos(yaw),slope=Math.tan(40*Math.PI/180)
  let distance=0,depth=0,samples=0,crowns=0,next=0
  function frame(){
    const {x,z}=p
    step(1/30)
    depth=Math.max(depth,day.wading)
    distance+=Math.hypot(p.x-x,p.z-z)
    if(distance<next)return
    next+=.5
    samples++
    if(trees.some(t=>{
      const u=t.x-p.x,v=t.z-p.z,d=u*s+v*c
      if(d<=0||d>30||t.kind==='snag')return false
      const h=p.y+1+d*slope-t.y
      return h>.2*t.height&&h<t.height&&Math.abs(u*c-v*s)<Math.min(.17*t.height,.34*(t.height-h))
    }))crowns++
  }
  function steer(x,z){
    for(let i=0;i<90;i++){
      const dx=x-p.x,dz=z-p.z
      if(Math.hypot(dx,dz)<.18)return
      const a=Math.round((Math.atan2(dz,dx)+yaw)*4/Math.PI)*Math.PI/4
      hold('KeyW',Math.sin(a)<-.35);hold('KeyS',Math.sin(a)>.35)
      hold('KeyA',Math.cos(a)<-.35);hold('KeyD',Math.cos(a)>.35)
      frame()
    }
    if(!blocked)throw Error(name+' stopped at '+[p.x,p.z]+' heading to '+[x,z])
  }
  try{
    for(const [u,v] of points){
      const {x,z}=p
      const n=blocked?1:Math.ceil(Math.hypot(u-x,v-z))
      for(let i=1;i<=n;i++)steer(x+(u-x)*i/n,z+(v-z)*i/n)
    }
  }finally{
    for(const code of held)hold(code,false)
    for(let i=0;i<15;i++)frame()
  }
  return {x:p.x,z:p.z,depth,crowns,samples,distance}
},{name,points,blocked})

try{
  await page.goto((process.env.URL||'http://localhost:4173/')+'?test&survival')
  await page.waitForFunction(()=>window.boreal?.ui)
  const {areas,issues}=await riverReach(page,sites)
  console.log('Connected at low and high water in square metres',areas)
  if(issues.length)console.log('Unreachable',issues)
  assert(areas.every(a=>a.connected>30000))
  assert.deepEqual(issues,[])
  let length=0,total=0,intersections=0
  const failures=[]
  for(const [name,[start,...points]] of Object.entries(circuits)){
    try{
      await at(start)
      const {x,z,crowns,samples,distance,depth}=await walk(name,points)
      const [u,v]=points.at(-1)
      assert(Math.hypot(x-u,z-v)<.3,name+' end '+[x,z])
      if(name==='westLake')assert(depth>0,'The northern ford must require a wade')
      if(name==='eastFlats')assert.equal(depth,0,'The south bridge should keep boots dry')
      if(name==='heights'){
        const arrived=await page.evaluate(()=>{
          const {day,play}=window.boreal
          return day.sheltered&&play.nearby().some(s=>s.id==='winterPost'&&s.kind==='chest')
        })
        assert(arrived,'No shelter or cache within reach at the wintering post')
      }
      console.log(name,Math.round(distance)+' m, estimated crown intersections',crowns+'/'+samples)
      length+=distance;total+=samples;intersections+=crowns
    }catch(e){failures.push(e.message.split('\n')[0])}
  }
  assert.deepEqual(failures,[])
  console.log('Walked',Math.round(length)+' m. Estimated crown intersections',intersections+'/'+total)
  for(const z of [fordZ,narrowsZ])for(const side of [-1,1]){
    await at([side*5,z],.98)
    const stop=await walk('flood',[[0,z]],true)
    assert(stop.x*side>3&&stop.x*side<4.5&&Math.abs(stop.z-z)<1,'Flood should block entry at '+z)
    await at([side*5,z])
    const mid=await walk('wade',[[side*.8,z]])
    assert(mid.depth>0,'Low water must be wet at '+z)
    await page.evaluate(()=>{
      const {day,saves}=window.boreal
      day.reach.level=.98
      if(!saves.save()||!saves.resume())throw Error(saves.error)
      day.env.speed=0
    })
    const held=await walk('rising water',[[-side*3,z]],true)
    assert(Math.abs(held.x-mid.x)<.05&&Math.abs(held.z-z)<.5,'No progress toward far bank at '+z)
    await walk('retreat',[[side*5,z]])
  }
  await at([-6,logZ],.98)
  const dry=await walk('log crossing',[[6,logZ]])
  assert.equal(dry.depth,0)
  assert.deepEqual(errors,[])
  console.log('Both ford closures, flooded reloads, four retreats and dry log crossing passed')
}finally{await browser.close()}
