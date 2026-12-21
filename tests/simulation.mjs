// Headless regression checks of the same calendar, fires and body used in play.
import { strict as assert } from 'node:assert'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export * from './src/survival/sim'
    export {Environment} from './src/environment'`},
  platform:'node',format:'esm',bundle:true,write:false
})
const {Survival,Environment,ignite,extinguish,refuel,canCook}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const outdoor={inside:false,fireDistance:Infinity,work:'idle',load:0}
const bed={inside:true,fireDistance:4,work:'sleep',load:0}
const cook={inside:true,fireDistance:1,work:'idle',rescue:'cook',load:0}
const boil={...cook,rescue:'boil'}
function setup(temp=16,weather='clear'){
  const s=new Survival(),e=new Environment()
  e.seek(247);e.setHour(8);e.setWeather(weather);e.temperature=s.indoorTemp=temp
  e.speed=.45
  return {s,e}
}
function close(actual,target,tolerance=.001){
  assert.ok(Math.abs(actual-target)<tolerance,actual+' is not within '+tolerance+' of '+target)
}
function frameRun(fps){
  const {s,e}=setup(5,'rain')
  e.speed=6
  ignite(s.camp);refuel(s.camp)
  for(const [work,seconds] of [['walk',8],['run',10],['walk',12],['labor',5],['idle',5]]){
    const c={...outdoor,load:.3,work}
    for(let i=0;i<fps*seconds;i++)s.step(e,1/fps,c)
  }
  return s
}
const slow=frameRun(15),quick=frameRun(120)
for(const key of ['minutes','health','warmth','thirst','hunger','fatigue','stamina','wetness','indoorTemp'])
  close(slow[key],quick[key],.15)
close(slow.camp.fuel,quick.camp.fuel,.15)
{
  const {s,e}=setup()
  s.hunger=98
  assert.equal(s.danger,'Eat something')
  close(s.step(e,0,cook,15),0) // no fire
  ignite(s.hearth);refuel(s.hearth)
  close(s.step(e,0,bed,480),0)
  close(s.step(e,0,boil,10),0)
  const fuel=s.hearth.fuel
  close(s.step(e,0,cook,15),15)
  close(e.hour,8.25)
  assert.ok(s.hearth.fuel<fuel&&s.hunger>98)
  s.thirst=95
  close(s.step(e,0,cook,15),0)
  close(s.step(e,0,boil,10),0)
  s.eat(52,0)
  close(s.step(e,0,boil,10),10)
  assert.ok(s.thirst>95)
  s.warmth=14
  close(s.step(e,0,boil,10),0)
}
{
  const {s,e}=setup()
  s.hunger=100;s.thirst=94.7
  ignite(s.hearth);refuel(s.hearth)
  const elapsed=s.step(e,0,cook,15)
  assert.ok(elapsed>0&&elapsed<15&&s.danger==='Drink water')
}
{
  const {s,e}=setup()
  s.hunger=100
  e.speed=60
  s.step(e,9,outdoor) // ongoing starvation
  s.health=.05
  ignite(s.hearth);refuel(s.hearth)
  assert.ok(s.step(e,0,cook,15)<15)
  assert.equal(s.cause,'Starvation')
  close(s.step(e,0,cook,15),0)
}
{
  const {s,e}=setup()
  s.step(e,20,{...outdoor,work:'run'})
  assert.ok(!s.canRun)
  s.step(e,16,{...outdoor,work:'walk'})
  assert.ok(s.canRun)
  s.thirst=85;s.hunger=72;s.fatigue=85
  s.step(e,5,{...outdoor,work:'labor'})
  const low=s.stamina
  s.step(e,2,outdoor)
  assert.ok(s.stamina-low<8&&s.maxStamina<60&&s.speedFactor<1)
  const {hunger,thirst}=s
  s.eat(30,45)
  close(s.hunger,hunger-30)
  close(s.thirst,thirst-45)
  assert.ok(s.maxStamina>60)
}
{
  const {s,e}=setup(4,'downpour')
  ignite(s.camp);ignite(s.hearth)
  assert.ok(!ignite(s.hearth)&&canCook(s.hearth))
  for(let i=0;i<2;i++){refuel(s.camp);refuel(s.hearth)}
  close(s.step(e,0,outdoor,90),90)
  assert.ok(s.camp.fuel<s.hearth.fuel&&s.camp.intensity<s.hearth.intensity)
  assert.ok(s.wetness>70&&s.warmth<68&&s.health===100)
  const before=s.warmth
  close(s.step(e,0,{...bed,work:'warm',fireDistance:1},70),70)
  assert.ok(s.warmth>before+20&&s.wetness<18&&s.indoorTemp>12)
  assert.ok(extinguish(s.hearth)&&!refuel(s.hearth)&&!canCook(s.hearth))
}
{
  const {s,e}=setup()
  ignite(s.camp)
  s.step(e,0,outdoor,44)
  assert.ok(!s.camp.intensity&&s.camp.embers&&refuel(s.camp))
  s.step(e,0,outdoor,220)
  assert.ok(!s.camp.embers&&!refuel(s.camp))
}
{
  const {s,e}=setup(-22,'blizzard')
  s.wetness=80
  s.step(e,0,outdoor,4)
  assert.ok(s.warmth>68)
  const duration=s.step(e,0,{...outdoor,work:'sleep'},480)
  assert.ok(duration<180&&s.danger&&!s.cause)
  assert.equal(s.step(e,0,bed,20),0)
  const rescued=Object.assign(new Survival(),JSON.parse(JSON.stringify(s)))
  ignite(rescued.hearth);refuel(rescued.hearth);refuel(rescued.hearth)
  close(rescued.step(e,0,{...bed,work:'warm',fireDistance:1},45),45)
  assert.ok(!rescued.danger&&rescued.warmth>50)
  e.speed=60
  s.step(e,8,outdoor)
  assert.equal(s.cause,'Hypothermia')
}
{
  const {s,e}=setup(-17,'blizzard')
  ignite(s.hearth)
  for(let i=0;i<5;i++)assert.ok(refuel(s.hearth))
  assert.ok(!refuel(s.hearth))
  s.health=70;s.fatigue=91
  e.seek(365);e.setHour(23.5)
  close(s.step(e,0,bed,480),480)
  assert.ok(s.wetness===0&&s.warmth>65&&s.fatigue<15&&s.health>75)
  assert.equal(e.year,1766);assert.equal(e.day,1)
  close(e.hour,7.5);close(e.speed,.45)
}
for(const [key,cause] of [['thirst','Dehydration'],['fatigue','Exhaustion'],['hunger','Starvation']]){
  const {s,e}=setup()
  s[key]=100;e.speed=60
  s.step(e,.2,outdoor)
  assert.equal(s.health,100)
  for(let i=0;i<48&&!s.cause;i++){
    if(key!=='thirst')s.thirst=0
    if(key!=='hunger')s.hunger=0
    if(key!=='fatigue')s.fatigue=0
    s.step(e,1,outdoor)
  }
  assert.equal(s.cause,cause)
}
{
  const {s,e}=setup()
  e.automatic=true
  e.seek(247)
  for(let day=0;day<4;day++){
    for(let shift=0;shift<2;shift++){
      close(s.step(e,0,{...outdoor,work:'walk'},480),480)
      s.eat(36,50)
    }
    close(s.step(e,0,bed,480),480)
    assert.ok(s.health>90&&s.fatigue<50)
  }
  close(s.minutes,4*1440)
  assert.equal(e.day,251)
  close(e.hour,8)
}
console.log('Survival simulation passed: 15/120 Hz, fatigue, rain, fire, last meal, recovery, winter, death causes, four autumn days.')
