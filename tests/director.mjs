import assert from 'node:assert/strict'
import {build} from 'esbuild'
const bundle=await build({entryPoints:['src/animation/director.ts'],bundle:true,write:false,platform:'node',format:'esm'})
const {Director}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const fixture={id:'stride',duration:2,stance:'walk',events:[{at:0,name:'plant'},{at:.5,name:'transfer'}],breaks:[.5]}
const director=new Director([fixture])
const seen=[]
const action={action:'stride',speed:2,repetitions:3,onEvent:(e,n)=>seen.push(e.name+n),onComplete:reason=>seen.push(reason)}
director.start(action)
director.advance(3.5)
assert.deepEqual(seen,['plant0','transfer0','plant1','transfer1','plant2','transfer2','finished'])
assert(!director.playing)
seen.length=0
director.start({...action,interruptWhen:()=>true})
director.advance(1)
assert.deepEqual(seen,['plant0','transfer0','interrupted'])
assert.equal(director.time,1)
seen.length=0
director.start({...action,duration:2.7})
director.advance(2)
assert.deepEqual(seen,['plant0','transfer0','plant1','finished'])
director.seek(.2)
director.read()
assert.equal(seen.length,4,'scrubbing must not emit gameplay events')
console.log('Animation events, repeats, duration, interruption and silent seeking passed')
