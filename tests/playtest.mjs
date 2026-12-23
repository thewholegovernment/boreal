import assert from 'node:assert/strict'
import {load} from '../tools/playtest/load.mjs'
const {Day,options,trial,recorder}=await load(`
  export {Day} from './src/survival/day'
  export * from './src/playtest/config'
  export * from './src/playtest/record'`)
assert.throws(()=>options({days:'-4'}))
assert.throws(()=>options({preset:'__proto__'}))
const c=options({preset:'overnight'}),d=new Day()
d.observer={x:0,z:1}
const a=recorder(d,trial(c,1))
d.advance(1,'idle')
a.event('idle','observe')
assert.equal(a.log.findings.length,0)
d.stores.pack.raw++
a.event('cook','test')
assert.equal(a.log.findings[0].kind,'food ledger')
d.stores.pack.raw--
assert.equal(a.log.findings[0].pack.raw,1)
console.log('Trial limits and injected inventory fault passed')
const {simulate}=await load("export {simulate} from './src/playtest/run'")
const trip=trial(options({preset:'expedition',days:7}),1)
const r=simulate(trip)
assert.deepEqual(r,simulate(trip))
assert(r.counts.trail>3&&r.counts['visited Portage'])
assert(r.counts.drink&&r.counts.eat&&r.counts['action.sleep'])
assert(r.findings.every(f=>f.kind==='death'))
const hunt=simulate(trial(options({preset:'hunting'}),0))
assert(hunt.counts['action.dress']>0&&hunt.counts['action.dress']<=12)
console.log('Repeatable expedition, portage, real needs and limited hunting charges passed')
