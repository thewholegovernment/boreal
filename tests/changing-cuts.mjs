// Same cut at home and in a streamed harvest window. Check the drawn
// instances as well as the action ledger through unloading and recovery.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export {Scene,Vector3} from 'three'
    export {resources} from './src/survival/resources'
    export {Day} from './src/survival/day'
    export {newCuts,validCuts,markCut} from './src/changing/cuts'`},
  platform:'node',format:'esm',bundle:true,write:false
})
const {Scene,Vector3,resources,Day,newCuts,markCut,validCuts}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))

const records={},cuts=newCuts()
for(let i=0;i<129;i++){
  const id='tree-'+i
  records[id]=3
  markCut(cuts,id,i+.75)
}
assert.equal(Object.keys(cuts).length,128)
assert(!Object.hasOwn(cuts,'tree-0'))
assert.equal(cuts['tree-1'],1)
assert(validCuts(cuts,129,records))
const bad=[null,[],'foo',{'tree-1':1.2},{'tree-1':-1},{'tree-1':130},{'tree-999':3},
  {'tree-1-a':1},{'branches-1':1},{'tree-0':1,...cuts},JSON.parse('{"__proto__":0}')]
for(const value of bad)assert(!validCuts(value,129,records))
assert(!validCuts({'tree-0':0},0,{'tree-0':2}))
markCut(cuts,'tree-129',121*1440)
assert.deepEqual(cuts,{'tree-129':121*1440})

for(const streamed of [false,true]){
  const day=new Day(),scene=new Scene(),p=new Vector3(),rows=[['tree',0,0,0,.53]]
  const args=[scene,()=>true,day.stores.records,rows,()=>0,day.env]
  const area=streamed?resources(...args,{day,region:'crossing'},16):resources(...args,{day,region:'home'})
  const site=id=>area.sites.find(s=>s.id==='tree-0'+id)
  function draw(){
    area.update(0,day.env,p)
    const layer=name=>scene.getObjectByName(name)
    for(const mesh of scene.children){
      assert(mesh.count<=mesh.instanceMatrix.count)
      assert(mesh.instanceMatrix.array.every(Number.isFinite))
      if(mesh.instanceColor)assert(mesh.instanceColor.array.every(Number.isFinite))
    }
    return Object.fromEntries(['stump','slash','moss','seedling','snag','log'].map(n=>[n,layer(n).count]))
  }
  const hit=()=>assert(area.hit(site(''),0))
  day.body.minutes=12.7
  day.env.snow=0
  if(streamed){
    const retired=site('')
    area.replace(rows)
    assert.equal(area.hit(retired,0),false)
    assert.deepEqual(day.stores.records,{})
  }
  hit();hit()
  assert.deepEqual(day.changes.cuts,{})
  hit()
  assert.deepEqual(day.changes.cuts,{'tree-0':12})
  assert.equal(draw().slash,0)
  area.advance(2)
  assert.equal(draw().slash,1)
  day.body.minutes=43
  hit()
  assert.equal(draw().log,2)
  assert(area.hit(site('-a'),0))
  assert.equal(draw().log,1)
  const old={...day.stores.records}
  function rebuild(){
    if(streamed){
      area.replace([])
      assert.equal(draw().stump,0)
      area.replace(rows)
    }else area.restore()
  }
  const fresh=draw()
  assert.equal(fresh.seedling,0)
  assert.equal(fresh.moss,0)
  const freshRed=scene.getObjectByName('stump').instanceColor.getX(0)
  day.env.snow=.95
  assert.equal(draw().slash,0)
  day.env.snow=0
  rebuild()
  assert.deepEqual(draw(),fresh)
  day.body.minutes+=20*1440
  rebuild()
  assert.equal(draw().slash,0)
  assert.equal(draw().moss,1)
  assert(scene.getObjectByName('stump').instanceColor.getX(0)<freshRed)
  day.body.minutes+=110*1440
  rebuild()
  const mature=draw()
  assert.equal(mature.seedling,1)
  assert.equal(mature.log,1)
  assert.equal(mature.snag,0)
  assert.deepEqual(day.stores.records,old)
  assert.deepEqual(day.changes.cuts,{'tree-0':12})
  assert(validCuts(day.changes.cuts,day.body.minutes,day.stores.records))
  day.changes.cuts=newCuts()
  rebuild()
  assert.deepEqual(draw(),mature)
  assert(site('').disabled&&site('-a').disabled&&!site('-b').disabled)
}
console.log('Cut-site aging, snow, streamed recovery, legacy stumps and bounded history passed')
