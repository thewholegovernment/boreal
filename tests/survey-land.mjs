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
// Water, the front edge of Upper Ledge and the Granite Woods bank all
// cross tile boundaries. Adjacent workers must agree about shared vertices.
for(const [i,j] of [[-1,-1],[2,-2],[8,-2]]){
  const tile=g.build(i,j)
  for(const d of [1,stride]){
    const next=g.build(i+Number(d===1),j+Number(d===stride))
    for(const [field,width] of [['pos',3],['normal',3],['cover',4],['relief',1],['field',4]]){
      if(field==='field'&&i!==-1)continue
      for(let q=0;q<=res;q++){
        const k=q*(d===1?stride:1)
        for(let c=0;c<width;c++)assert.equal(tile[field][(k+d*res)*width+c],next[field][k*width+c],field+' border')
      }
    }
  }
}
function relief(x,z){
  const t=g.build(g.tile(x),g.tile(z))
  const step=g.side/res
  return t.relief[((z-t.j*g.side)*stride+x-t.i*g.side)/step]
}
assert(relief(205,-25)>80&&relief(205,-22)<-80,'Bank crest and foot')
assert(relief(70,-34)<-80&&Math.abs(relief(70,-32))<30&&relief(70,-28)>80,'Foot, trail and exposed rim')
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
// A widened rock base must not be open footing at knee or torso height.
stream.focus(54,-21)
await settle()
for(let i=0;i<=3;i++)for(let j=-2;j<=0;j++){
  const p=g.build(i,j).stone.pos
  for(let k=0;k<p.length;k+=3){
    const x=p[k],z=p[k+2]
    if(x<16||x>94||Math.abs(z-path(x))>8)continue
    const h=p[k+1]-stream.floor(x,z)
    if(h>.42&&h<2)assert(!stream.open(x,z),'Inside a rock at '+x+', '+z)
  }
}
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
for(const name of ['Granite Woods','Upper ledge']){
  const {x,z}=g.stops[name]
  stream.focus(x,z)
  await settle()
  assert(stream.open(x,z)&&Math.abs(z-path(x))<=1.1,name+' must allow following the trail')
}
stream.focus(0,0)
await settle()
assert(stream.open(0,0))
assert(!stream.open(0,7))
assert.deepEqual(g.build(-1,-1),A)
console.log({length,rise,drop,tiles:stream.built,evicted:stream.evicted,blocked:blocked.length,first:blocked.slice(0,4),last:blocked.slice(-3)})
assert.equal(blocked.length,0)
