import assert from 'node:assert/strict'
import {load} from '../tools/playtest/load.mjs'
const {Day,wanted,trade,merchants,money,offers,validMarket,foodDates,isOpen}=await load(`
  export {Day} from './src/survival/day'
  export {foodDates} from './src/survival/supplies'
  export * from './src/survival/market'`)
const day=new Day(),{market:m,stores:s}=day
function visit(id,hour=10){
  day.region='crossing'
  day.observer={x:merchants[id].x,z:merchants[id].z}
  day.env.setHour(hour)
  day.env.setWeather('clear')
  day.env.wind=0
  day.sampleAir()
}
const order=(id,key)=>offers(day,id).find(o=>o.id===key)
const buy=()=>order('store','buy-dried')
assert.equal(money(14),'1s 2d')
assert(buy().reason)
visit('store',3)
assert(!isOpen(day,'store'))
assert(!trade(day,'store',buy(),1).ok)
visit('store')
const text=JSON.stringify(m)
const offer=buy()
assert(offer.max>=2&&offer.price>0)
for(const n of [0,1.5,-1,1e9,NaN])assert(!trade(day,'store',offer,n).ok)
assert(!trade(day,'store',{...offer,price:0},1).ok)
assert.equal(JSON.stringify(m),text)
const before=m.purse
assert(trade(day,'store',offer,2).ok)
assert.equal(m.purse,before-2*offer.price)
assert.equal(s.pack.dried,4)
assert.equal(foodDates(s.pack).dried.length,4)
assert(!trade(day,'store',offer,1).ok)
assert.equal(buy().stock,offer.stock-2)
day.body.minutes+=1440*3
assert(buy().stock>offer.stock-2)
s.pack.pelt=1
const base=order('store','sell-pelt')
visit('fur')
const specialist=order('fur','sell-pelt')
assert(specialist.price>base.price)
assert(trade(day,'fur',specialist,1).ok)
assert(!trade(day,'fur',specialist,1).ok)
assert.equal(s.pack.pelt,0)
assert(validMarket(m,day.body.minutes))
assert(!validMarket({...m,purse:-1},day.body.minutes))
assert(!validMarket({...m,lots:{unknown:{used:1,at:0}}},day.body.minutes))
assert(!validMarket({...m,lots:{'store/buy-dried':{used:999,at:0}}},day.body.minutes))
visit('tavern')
assert(trade(day,'tavern',order('tavern','sell-berries'),1).ok===false)
assert(s.addFood('berries',3,day.body.minutes))
assert(trade(day,'tavern',order('tavern','sell-berries'),2).ok)
assert.equal(foodDates(s.pack).berries.length,1)
visit('store')
m.purse=1000
s.pack.wood=19
assert(!trade(day,'store',buy(),1).ok)
console.log('Specialist prices, stock, hours, stale orders, food, funds and load limits passed')
const {wear,care,workPace}=await load("export * from './src/survival/gear'")
s.pack.wood=1
m.purse=0
day.region='home'
const chop={id:'chop',name:'Chop',minutes:2}
for(let i=0;i<120;i++)wear(day,'chop')
assert.equal(s.durability.axe,0)
assert.equal(workPace(day,chop).minutes,3)
const job=care(day,'axe')
assert.equal(job.minutes,20)
assert.equal(s.durability.axe,0)
job.effect()
assert.equal(s.durability.axe,100)
assert.equal(workPace(day,chop).minutes,2)
assert.equal(m.purse,0)
visit('smith')
assert.equal(order('smith','repair-axe').max,0)
wear(day,'chop')
assert.equal(order('smith','repair-axe').max,0)
m.purse=250
const tend=order('smith','repair-axe')
assert(trade(day,'smith',tend,1).ok)
assert(!trade(day,'smith',tend,1).ok)
assert.equal(s.durability.axe,100)
const newBits=order('smith','temper')
assert(trade(day,'smith',newBits,1).ok)
assert(!trade(day,'smith',newBits,1).ok)
wear(day,'chop')
wear(day,'buck')
assert.equal(s.durability.axe,99.5)
assert.equal(s.durability.hatchet,99)
visit('fur')
const capacity=s.capacity,insulation=s.insulation
assert(trade(day,'fur',order('fur','straps'),1).ok)
assert(trade(day,'fur',order('fur','wool'),1).ok)
assert.equal(s.capacity,capacity+4)
assert(s.insulation>insulation)
s.equipped.satchel=false
s.equipped.coat=false
assert.equal(s.capacity,17)
assert.equal(s.insulation,.17)
assert(validMarket(m,day.body.minutes))
console.log('Free field care, slower work, professional repairs and permanent fittings passed')

s.equipped.satchel=true
visit('fur')
m.lots={}
day.body.minutes=0
day.env.seek(211)
s.pack.pelt=12
const fill=key=>order('fur',key)
const ordinary=fill('sell-hide').price
const rates=[]
while(s.pack.pelt){
  const q=fill('sell-pelt')
  assert.equal(q.max,4)
  assert(!trade(day,'fur',q,5).ok)
  assert(trade(day,'fur',q,4).ok)
  rates.push(q.price)
}
assert(rates[0]>rates[1]&&rates[1]>rates[2])
assert(!wanted(day,'fur'))
day.body.minutes+=5*1440
assert.equal(wanted(day,'fur').item,'leather')
assert.equal(fill('sell-pelt').stock,8)
day.env.seek(10)
assert(fill('sell-hide').price>ordinary)
day.env.seek(211)
visit('store')
s.pack.wood=0
m.purse=100
day.reach.level=.1
const prior=buy()
day.reach.level=.92
assert(buy().price>prior.price)
assert(!trade(day,'store',prior,1).ok)
day.reach.level=.1
assert(trade(day,'store',buy(),buy().max).ok)
assert(buy().price>prior.price)
visit('tavern')
const pot=()=>order('tavern','stew')
for(let i=0;i<6;i++)assert(trade(day,'tavern',pot(),1).ok)
assert(!trade(day,'tavern',pot(),1).ok)
assert.equal(pot().stock,0)
assert(s.addFood('mushrooms',1,day.body.minutes))
assert(trade(day,'tavern',order('tavern','sell-mushrooms'),1).ok)
assert.equal(pot().stock,1)
assert(validMarket(m,day.body.minutes))
console.log('Five-day wants, price tiers, winter, floods, kitchen shortages and replenishment passed')
