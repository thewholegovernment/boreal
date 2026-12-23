import assert from 'node:assert/strict'
import {build} from 'esbuild'
const result=await build({
  stdin:{resolveDir:process.cwd(),contents:`
    import { Scene } from 'three'
    import {homes} from './src/high/villageHouse'
    import {trade} from './src/high/villageTrade'
    import {plantings} from './src/high/villageFields'
    import {worksites} from './src/folk/worksites'
    export * from './src/folk/lanes'
    export {merchants} from './src/survival/merchants'
    export * from './src/folk/roster'
    export * from './src/folk/routine'
    export {Environment} from './src/environment'
    export {passTerrain,walkHeight} from './src/high/land'
    export const estate={boxes:[],sites:[],lamps:[],chimneys:[],glass:[],rooms:[]}
    const scene=new Scene()
    export const porches=[]
    Array.from(homes(scene,estate,porches))
    Array.from(trade(scene,estate))
    worksites(scene,estate)
    const fields=plantings(scene,estate)
    fields.next()
    fields.next()
  `},
  plugins:[{name:'skip-foliage-textures',setup(builder){
    builder.onLoad({filter:/src\/trees\.ts$/},()=>({contents:'export function forest(){}'}))
  }}],
  platform:'node',format:'esm',bundle:true,write:false
})
const {merchants,Environment,routine,roster,destination,places,streets,distance,next,estate,porches,walkHeight,passTerrain}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
for(const r of roster(1,false)){
  const home=places[r.home]
  assert.equal(porches.filter(p=>p.x===home.x&&p.z===home.z).length,1)
}
const boxes=estate.boxes
const open=(x,z)=>!boxes.some(([a,b,w,d])=>Math.abs(a-x)<w&&Math.abs(b-z)<d)
for(const path of streets)for(let i=1;i<path.length;i++){
  const a=places[path[i-1]],b=places[path[i]]
  for(let j=0,n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)*25);j<=n;j++){
    const t=j/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t
    if(!open(x,z)||!passTerrain(x,z,1,{x,z})||Math.abs(walkHeight(x,z)-1.15)>.12){
      assert.fail('Obstructed street '+[path[i-1],path[i],x.toFixed(1),z.toFixed(1)])
    }
  }
}
for(const a of Object.keys(places))for(const b of Object.keys(places)){
  assert(isFinite(distance(a,b)),a+' → '+b)
  if(a!==b)assert(distance(next(a,b),b)<distance(a,b))
}
const report=new Set()
for(const winter of [false,true])for(const rain of [false,true])for(let day=1;day<=33;day++){
  const list=roster(day,winter)
  assert.equal(list.length,22)
  assert.equal(new Set(list.map(p=>p.home)).size,9)
  assert.equal(new Set(list.map(p=>p.name)).size,22)
  // A shift begins when the customer can trade. Include the merchant's
  // walk to work and the day-to-day jitter in departure times.
  for(const [id,{keeper,x,z,shifts}] of Object.entries(merchants)){
    assert(open(x,z)&&passTerrain(x,z,1,{x,z}),id+' counter inaccessible')
    if(rain&&id==='smith')continue
    const r=list.find(a=>a.name===keeper)
    const stop={smith:'smith',tavern:'keeper',store:'factor',fur:'pelts'}[id]
    for(const [a,b] of shifts)for(let i=1;i<r.visits.length;i++){
      const v=r.visits[i],end=r.visits[i+1]?.at??1440
      if(v.at>=60*b||end<=60*a)continue
      const from=destination(r,r.visits[i-1],rain),to=destination(r,v,rain)
      assert.equal(to,stop,id+' left during opening hours')
      const arrival=v.at+distance(from,to)/r.pace*.45/(v.load?.87:1)
      assert(from===to||arrival<=60*a,id+' late on day '+day+' at '+arrival)
    }
  }
  const events=[]
  for(const r of list){
    for(let i=1;i<r.visits.length-1;i++){
      const v=r.visits[i],a=destination(r,r.visits[i-1],rain),b=destination(r,v,rain)
      const min=v.at+distance(a,b)/r.pace*.45/(v.load==='crate'?.74:v.load?.87:1)
      if(min>r.visits[i+1].at)report.add('Too far '+r.name+' '+a+' '+b)
      if(r.home===b)continue
      const end=r.visits[i+1].at
      for (const e of events)if(e.place===b&&e.start<end&&min<e.end&&e.name!==r.name)report.add([rain?'storm':'fair',e.name,r.name,b].join(' '))
      events.push({place:b,name:r.name,start:min,end})
    }
  }
}
assert.deepEqual([...report],[])

// Change fronts during the shift. No resident should snap home.
const e=new Environment(),p={x:354,z:978},village=routine(open)
e.seek(191);e.setWeather('clear');e.setHour(9);e.speed=.45
village.run(0,e,p)
const {actors}=village
const smith=actors.find(a=>a.person.trade==='smith')
assert.equal(smith.action,'hammer')
const start=smith.x
for(let frame=1;frame<=3600;frame++){
  if(frame===3)e.setWeather('storm')
  if(frame===1300)e.setWeather('clear')
  const prev=actors.map(a=>[a.x,a.z])
  e.advance(1/30);village.run(frame/30,e,p)
  if(frame===70)assert(Math.abs(smith.x-start)>.5)
  if(frame===1220)assert.equal(smith.goal,'greet')
  actors.forEach(({x,z,person},i)=>{
    assert(open(x,z),person.name+' obstructed')
    assert(Math.hypot(x-prev[i][0],z-prev[i][1])<.27,person.name+' sudden jump '+[frame,x,z,...prev[i],actors[i].to,actors[i].from])
  })
}
assert.equal(smith.action,'hammer')
e.seek(365);e.setHour(23.99);village.run(121,e,p)
assert(actors.every(a=>a.hidden))
e.advance(2);village.run(123,e,p)
assert.equal(e.day,1)
assert(actors.every(a=>a.hidden))
console.log(Object.keys(places).length,'stops · 132 rosters · live storm and year boundary')

// Same one-hour rest at low and high frame rates. Include destinations
// whose work starts and finishes during the time skip.
function skipped(frames){
  const v=routine(open),e=new Environment()
  e.seek(193);e.setWeather('clear');e.setHour(7.5)
  for(let i=0;i<=frames;i++){
    e.setHour(7.5+i/frames)
    v.run(3.8*i/frames,e,p)
  }
  return v.actors.map(a=>[a.x,a.z,a.action])
}
assert.deepEqual(skipped(38),skipped(228))
