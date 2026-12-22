// Use the live controller. The default traverse starts at the portage.
// --overnight starts at home. Every subsequent leg begins at the last stop.
import assert from 'node:assert/strict'
import {setup,walkKeys} from './high-browser.mjs'
const {page,at,ready,close}=await setup(844,390,true)
const tap=selector=>page.locator(selector).tap()
const open=()=>page.keyboard.press('m')
const walk=async(name,x,z,freight=false)=>{
  await open()
  await tap('[data-stop="'+name+'"]')
  if(freight)await tap('[data-freight]')
  console.log(name,await page.locator('.atlas-distance').innerText())
  await tap('[data-pace="3"]')
  assert.equal(await page.evaluate(()=>window.boreal.walk.pace),3)
  const report=await page.evaluate(async()=>{
    const {player:p,play,walk,step,day,draw}=window.boreal
    const c=play.crossing(),start=day.body.minutes,limit=performance.now()+240000
    let distance=0,last=0,maxHeight=p.y,minHeight=p.y,visits=0,fir=false,bridge=false,ford=false
    const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
    while(walk.active){
      if(performance.now()>limit)throw Error('Walk timed out near '+[p.x,p.z])
      if(c.outer?.stream.error)throw Error(c.outer.stream.error)
      if(!c.ready()){await pause(8);continue}
      for(let i=0;i<36&&walk.active;i++){
        const x=p.x,z=p.z
        step(1/20)
        const d=Math.hypot(p.x-x,p.z-z)
        if(d>.36)throw Error('Impossible stride '+d)
        distance+=d
        minHeight=Math.min(minHeight,p.y)
        maxHeight=Math.max(maxHeight,p.y)
        visits=Math.max(visits,c.outer?.stream.count??0)
        fir||=Math.hypot(p.x+292,p.z-667)<2
        bridge||=Math.hypot(p.x-293,p.z-754)<2
        ford||=Math.hypot(p.x,p.z-1)<2
      }
      if(distance-last>=405){draw();last=distance}
      if(day.body.cause)break
      await pause(0)
    }
    return {x:p.x,z:p.z,metres:Math.round(distance),minutes:Math.round(day.body.minutes-start),
      minHeight,maxHeight,visits,fir,bridge,ford,hunger:day.body.hunger,thirst:day.body.thirst,
      message:document.getElementById('message').textContent}
  })
  console.log(name,report)
  assert(Math.hypot(report.x-x,report.z-z)<1,'Unexpected stop at '+[report.x,report.z]+' · '+report.message)
  assert(report.visits>0&&report.visits<=36)
  if(freight)assert(report.fir&&!report.ford,'Missed the freight route')
  if(name==='Portage')assert(report.bridge&&report.ford,'Missed Sawyers’ Bridge or the central ford')
  if(name==='Three Sisters')assert(report.maxHeight>60)
  await ready()
}
// On the longer test take the original cabin approach, leave the road
// for a gather, eat at the inn, sleep, and bring the supplies back home.
async function act(kind){
  const info=await page.evaluate(kind=>{
    const {play,day,step}=window.boreal
    const site=play.nearby().find(s=>s.kind===kind)
    const c=kind==='dried'?play.tools.meal('dried'):kind==='sip'?play.tools.sip()
      :kind==='bed'?play.tools.sleep(480):site&&play.tools.choices(site)[0]
    if(!c||c.reason||!play.start(c,site))throw Error(kind+' · '+(c?.reason??'Unavailable'))
    for(let i=0;i<1800&&play.active;i++)step(1/30)
    if(play.active||day.body.cause)throw Error('Interrupted '+kind)
    return {away:day.away,branches:day.stores.pack.branches,time:Math.round(day.body.minutes),hour:day.env.hour,health:day.body.health}
  },kind)
  console.log(kind,info)
  return info
}
async function overnight(){
  const points=await page.evaluate(()=>{
    const {day,trails}=window.boreal
    day.env.setWeather('clear');day.env.temperature=15
    return trails[0].slice(2,8)
  })
  await walkKeys(page,[...points,[23,-.82]])
  const before=await act('journey')
  assert(before.away)
  await walk('White Meadow',-407,211)
  const spot=await page.evaluate(()=>{
    const {player:p,play}=window.boreal,c=play.crossing()
    const dist=s=>Math.hypot(s.x-p.x,s.z-p.z)
    for(const site of c.outer.supplies.sites.filter(s=>s.kind==='branches').sort((a,b)=>dist(a)-dist(b))){
      const {x,z}=site
      if(dist(site)>19)break
      if(Array.from({length:24},(_,i)=>(i+1)/24).every(f=>c.passable(p.x+f*(x-p.x),p.z+f*(z-p.z))))return [x,z]
    }
  })
  assert(spot,'No brush by the meadow')
  await walkKeys(page,[spot])
  const gather=await act('branches')
  assert(gather.branches>before.branches)
  await walkKeys(page,[[-407,211]])
  await walk('Alderwick',350,980,true)
  await walkKeys(page,[[354,976],[354,973],[354,968.3],[351.3,968.3]])
  await act('dried');await act('sip')
  const bed=await act('bed')
  assert(bed.health>90)
  await act('sip');await act('dried')
  await walkKeys(page,[[354,968.3],[354,974],[354,976],[350,980]])
  await walk('Portage',-25,3)
  const home=await act('journey')
  assert(!home.away&&home.branches===gather.branches&&home.health>0)
  console.log('Cabin to inn and back with the gathered wood')
}
try{
  if(process.argv.includes('--overnight'))await overnight()
  else {
    await at(-25,3,6)
    await page.evaluate(()=>{window.boreal.day.env.speed=.45})
    await walk('Alderwick',350,980,true)
    await walk('Portage',-25,3)
    await walk('Three Sisters',653,-323)
  }
}finally{await close()}
