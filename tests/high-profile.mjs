// node tests/high-profile.mjs
// Time the production tile handler on one Node worker thread. Intercept
// postMessage before transfer so we can count exactly the exported buffers.
// No renderer, village architecture, actor updates, or message-copy times.
import assert from 'node:assert/strict'
import {cpus,availableParallelism} from 'node:os'
import {isMainThread,parentPort,Worker} from 'node:worker_threads'
import {build} from 'esbuild'

const areas=[
  ['Fir Cathedral',-461,689],
  ['Alderwick',350,980],
  ['Three Sisters',653,-323],
  // River level moves the water sheet at render time. Flooding the ford
  // doesn't rebuild the static geometry sampled here.
  ['Beaver Flats ford',166,516]
]
const rounds=3
const sum=xs=>xs.reduce((a,b)=>a+b,0)
const round=n=>Math.round(n*100)/100
function stats(xs){
  const a=xs.slice().sort((a,b)=>a-b),mid=Math.floor(a.length/2)
  return {median:round(a.length%2?a[mid]:(a[mid-1]+a[mid])/2),p95:round(a[Math.ceil(.95*a.length)-1])}
}

if(isMainThread){
  const worker=new Worker(new URL(import.meta.url))
  worker.once('message',report=>console.log(JSON.stringify(report,null,2)))
  worker.once('exit',code=>assert.equal(code,0))
}else{
  const source=await build({
    stdin:{resolveDir:process.cwd(),contents:`
      import './src/high/worker'
      export {Stream,limit} from './src/survey/stream'
      export {side} from './src/survey/land'`},
    platform:'node',target:'node22',format:'esm',bundle:true,minify:true,write:false
  })
  // Node 24+ can isolate thread time from other process threads. On
  // earlier Node versions label the wider process CPU measurement.
  const cpu=process.threadCpuUsage??process.cpuUsage
  let start,tile,samples=[]
  globalThis.self={postMessage(data,{transfer}){
    const {user,system}=cpu(start)
    samples.push({ms:(user+system)/1000,bytes:sum(transfer.map(b=>b.byteLength)),
      trees:data.trees.length,water:!!data.field})
    tile=data
  }}
  const {Stream,limit,side}=await import('data:text/javascript;base64,'+
    Buffer.from(source.outputFiles[0].contents).toString('base64'))
  async function measure(x,z){
    samples=[]
    // Retain all 36 tiles as the game would during one full window fill.
    const stream=new Stream(async data=>{
      start=cpu()
      self.onmessage({data})
      return tile
    },()=>()=>{})
    stream.focus(x,z)
    await new Promise(resolve=>setImmediate(resolve))
    if(stream.error)throw stream.error
    assert(stream.full&&stream.count===limit&&samples.length===limit)
    return samples
  }
  for(const [,x,z] of areas)await measure(x,z)
  const results=areas.map(()=>[])
  // Rotate the first site on each pass to distribute warm-up effects.
  for(let r=0;r<rounds;r++)for(let n=0;n<areas.length;n++){
    const i=(n+r)%areas.length,[,x,z]=areas[i]
    results[i].push(await measure(x,z))
  }
  const rows=areas.map(([name,x,z],i)=>{
    const passes=results[i],all=passes.flat(),first=passes[0]
    for(const pass of passes.slice(1))for(const key of ['trees','bytes','water'])
      assert.deepEqual(pass.map(t=>t[key]),first.map(t=>t[key]))
    return {name,x,z,perTile:{
      cpuMs:stats(all.map(t=>t.ms)),trees:stats(first.map(t=>t.trees)),
      transferKiB:stats(first.map(t=>t.bytes/1024))},
      fullWindow:{medianCpuMs:stats(passes.map(pass=>sum(pass.map(t=>t.ms)))).median,
        trees:sum(first.map(t=>t.trees)),waterTiles:first.filter(t=>t.water).length,
        transferMiB:round(sum(first.map(t=>t.bytes))/1048576)}}
  })
  parentPort.postMessage({
    node:process.version,cpu:cpus()[0]?.model,parallelism:availableParallelism(),
    timer:process.threadCpuUsage?'thread CPU':'process CPU',sideMetres:side,
    tilesPerWindow:limit,warmupWindows:areas.length,measuredWindowsPerSite:rounds,rows
  })
}
