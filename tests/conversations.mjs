import assert from 'node:assert/strict'
import {build} from 'esbuild'
const built=await build({
  stdin:{resolveDir:process.cwd(),contents:`
    export {Day} from './src/survival/day'
    export {conversation} from './src/folk/talk'
    export {voices} from './src/folk/voices'
    export {reports} from './src/folk/tidings'
    export {validConversations} from './src/folk/memory'
    export {roster} from './src/folk/roster'
    export {closedAt} from './src/high/roads'
    export {likeness} from './src/folk/likeness'`},
  platform:'node',format:'esm',bundle:true,write:false
})
const {Day,conversation,voices,reports,roster,closedAt,validConversations,likeness}=
  await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].contents).toString('base64'))
const residents=roster(0,false)
function morning(){
  const d=new Day()
  d.region='crossing'
  d.env.automatic=false
  d.env.speed=.45
  d.env.seek(186)
  d.env.setHour(7)
  d.env.setWeather('clear')
  d.env.temperature=18
  d.sampleAir()
  return d
}
const day=morning()
const roll=residents.map(({name,home})=>({name,home,hidden:true,goal:home,action:'idle'}))
const talk=name=>{
  const index=residents.findIndex(r=>r.name===name)
  return conversation(day,{person:residents[index],index,action:'idle'},roll)
}
const seen=new Set(),art=new Set(),friends=new Set()
for(const [i,{name,woman,trade}] of residents.entries()){
  assert(voices[name])
  art.add(likeness(i,woman,trade))
  const speech=talk(name)
  seen.add(speech.greeting)
  assert.equal(speech.questions.length,4)
  assert.equal(new Set(speech.questions.map(q=>q.id)).size,4)
  assert.equal(new Set(speech.questions.map(q=>q.question)).size,4)
  for(const q of speech.questions){
    for(const key of ['question','follow','answer','reply'])assert(q[key]&&!q[key].includes('undefined'))
    if(q.id==='neighbour'){
      const friend=q.question.slice(5,-1)
      assert(friend!==name&&voices[friend])
      friends.add(friend)
      assert.match(q.answer,/home/)
    }
    speech.remember(q.id)
    assert(validConversations(day.conversations,day.body.minutes))
  }
}
assert.equal(seen.size,22)
assert.equal(art.size,22)
assert.equal(friends.size,22)
console.log('22 distinct voices and portraits, 88 question pairs and a circle of 22 acquaintances')
const ruth=()=>talk('Ruth Moss')
const hint=()=>ruth().questions.find(q=>q.id==='neighbour').answer
const gideon=roll.find(r=>r.name==='Gideon Moss')
Object.assign(gideon,{hidden:false,action:'basket',goal:'factor'})
assert.match(hint(),/basket.*store/)
gideon.action='read'
assert.match(hint(),/store.*book/)
gideon.goal=gideon.home
assert.match(hint(),/way home/)
const pool=()=>reports.fish(day).answer
day.air.hour=day.air.sunrise+.9
day.air.daylight=.65
assert.match(pool(),/good rise/)
day.reach.level=.75
assert.match(pool(),/fierce/)
day.fishing['fish-bend']={returns:[100,200,300,400],attempts:4}
assert.match(pool(),/fished hard/)
day.air.ice=.57
assert.match(pool(),/Ice/)
day.air.ice=0
day.body.minutes=450
assert.match(pool(),/current/)
day.reach.level=.12
assert.match(pool(),/good rise/)
console.log('Directions track a neighbour, Mill bend reports rise, current, depletion, freeze and recovery')
const luc=()=>talk('Luc Cole')
const river=()=>luc().questions.find(q=>q.id==='river')
assert.match(river().answer,/Low enough/)
luc().remember('river')
assert.match(luc().greeting,/Back to ask/)
day.reach.level=.36
assert.match(river().answer,/soaking/)
day.reach.level=closedAt
assert.match(luc().greeting,/leave the ford/)
assert.match(river().reply,/timber bridge/)
day.reach.level=.1
Object.assign(day.changes.banks,{peak:.8,left:410})
assert.match(river().answer,/kindling/)
day.changes.banks.collected[0]=437
assert.match(river().answer,/Low enough/)
day.body.minutes+=1440
assert.doesNotMatch(luc().greeting,/Back to ask/)
day.body.wetness=65
assert.match(luc().greeting,/soaked/)
day.sheltered=true
assert.match(talk('Mara Vale').greeting,/mop/)
assert.match(luc().greeting,/out of the wind now/)
day.body.warmth=20
assert.match(luc().greeting,/shaking/)
console.log('Ford thresholds, fresh and salvaged wrack, return visits and dangerous exposure')
const d=morning()
const trip=()=>reports.road(d).answer
assert.match(trip(),/fair chance/)
d.air.hour=d.air.sunset-1
assert.match(trip(),/walking in the dark/)
d.air.hour=d.air.sunset
assert.match(trip(),/In the dark/)
d.air.hour=4
assert.match(trip(),/first light/)
d.air.hour=12
d.body.minutes=2100
d.changes.crossing.flush=1200
assert.match(reports.woods(d).question,/mushrooms/)
d.air.day=310
assert.doesNotMatch(reports.woods(d).question,/mushrooms/)
d.changes.crossing.gale={at:2000,force:.7,bearing:45,seed:1}
assert.match(reports.woods(d).answer,/limbs/)
console.log('Light, darkness, predawn, seasonal rain and gale history')

// Use actual public stops and the same-day attendance, including return
// trips, to check that each of the little encounters can really happen.
const occasions=new Map()
for(const date of [180,181,182]){
  const schedule=roster(date,false)
  for(let minute=320;minute<=1290;minute+=15){
    const positions=schedule.map(({name,home,visits})=>{
      const v=visits.findLast(v=>v.at<=minute)
      return {name,home,goal:v.to,action:v.action,hidden:v.to===home}
    })
    for(const [index,person] of schedule.entries()){
      if(positions[index].hidden)continue
      const {questions}=conversation(d,{person,index,action:positions[index].action},positions)
      const work=questions.find(q=>q.id==='work')
      if(!work)continue
      occasions.set(person.name,work.question)
      assert.equal(questions.length,4)
      if(person.name==='Hector Bell'){
        const apart=positions.map(a=>a.name==='Abel Pike'?{...a,action:'walk'}:a)
        assert(!conversation(d,{person,index},apart).questions.some(q=>q.id==='work'))
      }
    }
  }
}
assert.equal(occasions.size,14)
console.log('All 14 special exchanges appear on the schedule, shared scenes wait for both people')
