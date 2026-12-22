import {strict as assert} from 'node:assert'
import {build} from 'esbuild'
const {outputFiles}=await build({
  stdin:{resolveDir:process.cwd(),contents:`
    export * from './src/survey/land'
    export {build} from './src/survey/tile'
    export {Stream,limit} from './src/survey/stream'`},
  logLevel:'silent',platform:'node',format:'esm',bundle:true,write:false
})
const g=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const {height,path,stride,res}=g
const A=g.build(-1,-1)
for(const d of [1,stride]){
  const B=g.build(d===1?0:-1,d===1?-1:0)
  for(let j=0;j<=res;j++){
    for(const [field,width] of [['pos',3],['normal',3],['cover',4],['field',4]]){
      const k=j*(d===1?stride:1)
      for(let c=0;c<width;c++)assert.equal(A[field][(k+d*res)*width+c],B[field][k*width+c],field+' border')
    }
  }
}
const live=new Set()
const stream=new g.Stream(async({i,j})=>g.build(i,j),tile=>{
  const k=g.key(tile.i,tile.j)
  assert(!live.has(k))
  live.add(k)
  assert(live.size<=g.limit)
  assert(tile.brush.pos.length<65536*3)
  return ()=>assert(live.delete(k))
})
const settle=async()=>{
  await new Promise(resolve=>setImmediate(resolve))
  if(stream.error)throw stream.error
  assert.equal(stream.count,g.limit)
}
stream.focus(-960,-1145)
stream.focus(951,1160)
await settle()
assert(stream.discarded>0)
assert(!stream.open(0,0))
const blocked=[]
let rise=0,drop=0,length=0,previous={x:-998,z:path(-998),y:height(-998,path(-998))}
for(let j=-9980;j<=9980;j++){
  const x=j/10,z=path(x)
  stream.focus(x,z)
  if(!stream.full)await settle()
  const y=stream.floor(x,z)
  if(!stream.open(x,z))blocked.push([x,z])
  length+=Math.hypot(x-previous.x,z-previous.z,y-previous.y)
  rise+=Math.max(0,y-previous.y)
  drop+=Math.max(0,previous.y-y)
  previous={x,y,z}
}
stream.focus(0,0)
await settle()
assert(stream.open(0,0))
assert(!stream.open(0,7))
assert.deepEqual(g.build(-1,-1),A)
console.log({length,rise,drop,tiles:stream.built,evicted:stream.evicted,blocked:blocked.length,first:blocked.slice(0,4),last:blocked.slice(-3)})
assert.equal(blocked.length,0)
