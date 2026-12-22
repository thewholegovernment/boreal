import assert from 'node:assert/strict'
import {build} from 'esbuild'

const bundling=await build({
  stdin:{resolveDir:process.cwd(),contents:`
    export {stormView} from './src/changing/stormView'
    export {Day} from './src/survival/day'
    export {Group,Vector3} from 'three'
  `},platform:'node',format:'esm',bundle:true,write:false
})
const {stormView,Day,Group,Vector3}=await import('data:text/javascript;base64,'+Buffer.from(bundling.outputFiles[0].contents).toString('base64'))
const parent=new Group(),draw=stormView(parent),day=new Day()
day.env.automatic=false
day.env.seek(220)
day.body.minutes=200
const gale={at:200,bearing:89,force:.95,seed:725}
const trees=Array.from({length:100},(_,i)=>({
  x:(i%10-5)*3,z:(Math.floor(i/10)-5)*3,y:0,seed:2033*i,height:8,
  kind:['birch','pine','aspen','snag','fir'][i%5]
}))
const f={day,player:new Vector3(),trees,height:(x,z)=>.1*x+.03*z,open:()=>true}
draw(f)
assert.equal(parent.children.length,0)
day.changes.home.gale=gale
draw(f)
const mesh=parent.children[0],g=mesh.geometry
assert(mesh.visible)
const pos=g.attributes.position
const field=()=>pos.array.slice(0,2*g.drawRange.count)
const fresh=field(),version=pos.version
assert(fresh.length>1000)
for(let i=0;i<fresh.length;i+=3){
  const above=fresh[i+1]-f.height(fresh[i],fresh[i+2])
  assert(above>0&&above<.44)
}
for(let i=0;i<180;i++)draw(f)
assert.equal(pos.version,version,'Static litter should not update every frame')
day.region='crossing'
draw(f)
assert.equal(mesh.visible,false)
day.changes.crossing.gale={...gale,bearing:265}
draw(f)
assert(mesh.visible)
assert.notDeepEqual(field(),fresh)
day.region='home'
f.trees=[]
draw(f)
assert.equal(mesh.visible,false)
f.trees=structuredClone(trees)
day.changes.home.gale=structuredClone(gale)
draw(f)
assert.deepEqual(field(),fresh,'Same visit after streaming and save round trip')
day.body.minutes+=6*1440
draw(f)
assert(field().length<fresh.length)
assert(mesh.visible)
day.body.minutes+=4*1440
draw(f)
assert.equal(mesh.visible,false)
day.body.minutes=gale.at
f.open=()=>false
draw(f)
assert.equal(mesh.visible,false)
assert.equal(parent.children.length,1)
console.log('Storm litter · paths, geometry, cache, direction, revisit and decay OK')
