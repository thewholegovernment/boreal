import assert from 'node:assert/strict'
import {load} from '../tools/playtest/load.mjs'

const {Day,simulate,options,trial,recorder,report,markdown,faults,circuit,offers}=await load(`
  export {Day} from './src/survival/day'
  export {offers} from './src/survival/market'
  export {simulate} from './src/playtest/run'
  export {circuit} from './src/playtest/commerce'
  export * from './src/playtest/config'
  export * from './src/playtest/report'
  export * from './src/playtest/record'`)

const data=run=>({runs:[run],checks:[],revision:'test',seconds:1,requested:1})
const trip=trial(options({preset:'economy',days:10}),2)
const town=simulate(trip)
assert.deepEqual(town,simulate(trip))
assert.deepEqual(faults(town),[])
assert(town.counts['village returns']>0&&town.counts['inn nights']>0)
assert(town.counts.earned>0&&town.counts.spent>0)
assert(town.quotes.some(q=>q.kind==='buy'&&q.filled))
assert(town.quotes.some(q=>q.kind==='sell'&&q.filled))
assert(town.quotes.filter(q=>q.id==='bed'&&q.filled).length>=town.counts['inn nights'])
let coins=town.opening
for(const q of town.quotes){
  assert(q.requested>0&&q.filled>=0&&q.filled<=Math.min(q.requested,q.stock))
  coins+=(q.kind==='sell'?1:-1)*q.filled*q.price
  assert.equal(q.purse,coins)
}
assert.equal(town.last.at(-1).coins,coins)
assert(markdown(data(town)).includes('Earned '+town.counts.earned))
assert(report(data(town)).includes('Last orders'))
console.log('Repeatable round trip, coin ledger, counter visits and paid sleep passed')

// A packed stall on a controlled afternoon tests how partial demand is
// recorded. The scripted steps here only position the test customer.
const day=new Day()
day.region='crossing'
day.observer={x:350,z:980}
day.env.setHour(14)
day.sampleAir()
const limit=offers(day,'fur').find(q=>q.id==='sell-pelt').stock
assert(day.stores.room('pelt',limit+2))
day.stores.pack.pelt=limit+2
day.stores.durability.coat=30
day.market.purse=100
const {log,event,flag}=recorder(day,trip)
circuit(day,log,{
  walk:point=>Object.assign(day.observer,point),
  flag,enter:()=>assert.fail('Unexpected chest access'),sleep:()=>false
}).visit()
event('trail','Inspect demand')
const sales=log.quotes.filter(q=>q.merchant==='fur'&&q.id==='sell-pelt')
assert.deepEqual(sales.map(q=>q.requested),[4,4,6])
assert.deepEqual(sales.map(q=>q.filled),[4,4,4])
assert.deepEqual(sales.map(q=>q.stock),[12,8,4])
assert.deepEqual(sales.map(q=>q.price),[7,5,4])
assert.equal(sales.at(-1).purse,log.opening+4*(7+5+4))
assert.equal(log.quotes.find(q=>q.merchant==='store'&&q.id==='sell-pelt').filled,2)
assert.equal(day.stores.pack.pelt,0)
assert(markdown(data(log)).includes('Sold 14/16'))
assert(markdown(data(log)).includes('Sold at a premium 4'))
assert(report(data(log)).includes('Mitten order'))
assert(day.stores.quality.straps&&log.counts.fittings)
assert(log.counts['paid repairs']&&day.stores.durability.coat===100)
assert.deepEqual(faults(log),[])
assert(markdown(data(log)).includes('Orders above merchant demand 1'))
console.log('Tiered prices, partial demand, paid repairs, pack fitting and merchant reports passed')

const independent=trial(options({preset:'wilderness'}),3)
const winter=simulate(independent)
assert.deepEqual(faults(winter),[])
assert.equal(winter.end,'completed')
assert(winter.counts['action.takeCatch']&&winter.counts['field repairs'])
assert(winter.counts['action.reload']<=12)
assert(!winter.quotes.length&&!winter.counts.barter)
assert(winter.timeline.every(f=>f.coins===winter.opening&&f.region==='home'))
assert(!Object.keys(winter.cells).some(k=>k.startsWith('crossing,')))
assert(markdown(data(winter)).includes('1/1 stayed independent'))

const corrupt=new Day()
corrupt.observer={x:-4,z:0}
const audit=recorder(corrupt,independent)
corrupt.stores.records['trade-due']=1
corrupt.market.purse++
audit.event('start','Invalid trade')
assert.deepEqual(faults(audit.log).map(f=>f.kind).sort(),['independence','purse'])
console.log('Independent winter, finite ammunition, field care and injected trade faults passed')
