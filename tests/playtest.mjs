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
const {canopy,density,sightlines,report,markdown}=await load(`
  export * from './src/canopy'
  export * from './src/playtest/report'`)
const p={x:0,y:0,z:0},m=[1,0,0,0,0,.8,.6,0,0,-.6,.8,0,0,0,0,1]
const camera={matrixWorldInverse:{elements:m}}
const grove=[-3,-1,1,3].flatMap(x=>[5,8,11].map(z=>({x,z,y:0,height:9,kind:'birch'})))
assert.equal(density(grove,p,m,0),0)
assert.equal(density(grove.slice(3,4),p,m,1),0)
assert.equal(density(grove.map(t=>({...t,kind:'snag'})),p,m,1),0)
assert(density(grove,p,m,1)>.8)
const deer=d.wildlife.meadow={x:3,z:0,down:-1,cleared:false}
const check=t=>sightlines(t,d,p,camera,grove,0,false,()=>0)
check(0)
assert.equal(canopy.recovery.w,0)
deer.down=0
check(2)
assert(canopy.recovery.w>.98)
deer.cleared=true
check(4)
assert(canopy.recovery.w<.01)
deer.cleared=false
d.body.minutes=18*60
check(6)
assert(canopy.recovery.w<.01)
const data={runs:[r],requested:1,seconds:1,revision:'test',checks:[{name:'test',ok:false,seconds:1,detail:'<fault>'}]}
assert(markdown(data).includes('1 browser checks'))
assert(report(data).includes('&lt;fault&gt;'))
assert(!report(data).includes('<fault>'))
console.log('Single trees, bare woods, dense crowns, live and expired quarry, report encoding passed')
const field=simulate(trial(options({preset:'overnight',days:10}),2))
assert(field.counts['action.pitch']&&field.counts['visited Portage']&&!field.counts['route closed'])
const smoke=simulate(trial(options({preset:'overnight',days:10}),1))
assert(smoke.counts['put by']>0&&smoke.counts['action.takeCatch']>0)
console.log('Remembering the route after fishing, pitching, traps and stores passed')
