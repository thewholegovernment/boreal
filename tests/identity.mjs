// Run with node tests/identity.mjs. No browser or user save is involved.
import {strict as assert} from 'node:assert'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export {Scene,Vector3} from 'three'
    export {homeHarvests} from './src/survival/homeHarvests'
    export {resources} from './src/survival/resources'`},
  platform:'node',format:'esm',bundle:true,write:false
})
const {Scene,Vector3,homeHarvests,resources}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))

// Pin the accepted id, position and rotation of each v1 root, captured
// from ee6a93e using its original terrain, vegetation and cabin obstacles.
// New serials and reordering do not require changing this fingerprint.
const original=homeHarvests.filter(([,serial])=>serial<304).sort((a,b)=>a[1]-b[1])
const rows=original.map(([kind,serial,...pose])=>[kind+'-'+serial,...pose])
assert.equal(rows.length,304)
assert.equal(createHash('sha256').update(JSON.stringify(rows)).digest('hex'),
  'f4468f7222fe62d8c110c75baf25d66e42924776f25d3715ee6c37b593ae5eab')

// Saved via ee6a93e's journal after felling, bucking and taking only
// the first of two logs, then chopping a second spruce twice.
const save=JSON.parse(readFileSync(new URL('fixtures/cabin-v1.json',import.meta.url),'utf8'))
assert.equal(save.version,1)
const ledger=save.stores.records
const added=['tree',99999,0,0,.7]
const byId=woods=>Object.fromEntries(woods.sites.map(s=>[s.id,s]))
const before=byId(resources(new Scene(),()=>true,ledger))
const placements=[added,...homeHarvests.slice().reverse()]
const edited=resources(new Scene(),()=>false,ledger,placements)
const after=byId(edited)
for(const site of Object.values(before))assert.deepEqual(after[site.id],site)
assert.equal(after['tree-0-a'].disabled,true)
assert.equal(after['tree-0-b'].disabled,false)
assert.equal(after['branches-4'].disabled,true)
assert.equal(after['tree-1'].kind,'tree')
assert.equal(after['tree-99999'].disabled,false)
assert.throws(()=>resources(new Scene(),()=>true,{},[added,added]),/harvest serial/)

// A neighboring region can share the ledger, even at overlapping local
// coordinates. Its logs must land on that region's ground.
const scene=new Scene()
const other=resources(scene,()=>true,ledger,[['tree',99998,4,-4.15,.6]],()=>30)
const [tree,a,b]=other.sites
for(let i=0;i<3;i++)other.hit(tree,0)
other.advance(2)
assert.equal(tree.kind,'trunk')
other.hit(tree,0)
other.hit(a,0)
assert.equal(b.disabled,false)
other.update(0,{snow:0,wetness:0},new Vector3(4,30,-4.15))
const active=scene.children.filter(m=>m.count>0)
assert(active.length>0)
for(const mesh of active)assert(mesh.instanceMatrix.array[13]>=30)
edited.restore()
for(const site of Object.values(before))assert.deepEqual(after[site.id],site)
console.log('Preserved 304 v1 sites, two-log harvest state, reordered terrain and independent regional placement.')
