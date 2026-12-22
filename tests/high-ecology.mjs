// Run with node tests/high-ecology.mjs. Inspect the worker's actual stands
// and collision footprints without tessellating all 4.8 km² at once.
// The portage and the village interiors have separate live browser tests.
import assert from 'node:assert/strict'
import {build as bundle} from 'esbuild'
const result=await bundle({
  stdin:{resolveDir:process.cwd(),contents:`
    import {Scene} from 'three'
    import {relics} from './src/high/relics'
    import {waterworks} from './src/high/waterworks'
    export const works=relics(new Scene()),bankside=waterworks(new Scene())
    export {build,placements} from './src/high/tile'
    export {tile,key,stride,res} from './src/survey/land'
    export {bank,harvests,track,radius,reserved,passTerrain,floodBar,crossing} from './src/high/land'
    export {routes,plan,stops} from './src/high/roads'
    export {ranges} from './src/survival/ranges'
    export {runs} from './src/survival/runs'
    export {banks} from './src/survival/fishingBanks'
    export {windfallSites} from './src/survival/windfallSites'
    export {offset} from './src/survival/camp'
    export {outerPatches} from './src/crossing/outlands'
    `},platform:'node',format:'esm',bundle:true,write:false
})
const g=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
const {key,bank,tile,build,stride,res,works,passTerrain}=g
const outer=(x,z)=>g.radius(x,z)>=120
const here=s=>s.region==='crossing'&&outer(s.x??s.path[0][0],s.z??s.path[0][1])

// Independent neighbouring workers need identical pigment, normals,
// elevation, curvature and wet edges. Revisit after changing load order.
for(const [i,j] of [[-8,-17],[27,-14],[-26,-27],[6,21],[-17,8],[17,5],[-13,26]]){
  const a=build(i,j)
  for(const d of [1,stride]){
    const b=build(i+Number(d===1),j+Number(d===stride))
    for(const [field,w] of [['pos',3],['normal',3],['cover',4],['relief',1],['field',4]]){
      if(!a[field]||!b[field])continue
      for(let q=0;q<=res;q++){
        const k=q*(d===1?stride:1)
        for(let c=0;c<w;c++)assert.equal(a[field][w*(k+d*res)+c],b[field][k*w+c],field+' seam '+[i,j])
      }
    }
  }
  assert.deepEqual(build(i,j),a)
}

const clearings=new Map()
function patch(i,j){
  if(!outer(24*i+12,24*j+12))return []
  const k=key(i,j)
  if(clearings.has(k))return clearings.get(k)
  const {solids,trees}=g.placements(i,j)
  for(const {x,z} of trees)assert(!g.reserved(x,z),'Obstructed clearing '+[x,z])
  for(const {x,z} of solids)assert(g.track(x,z)>=1.65,'Obstructed trail '+[x,z])
  for(const [kind,,x,z] of g.harvests(i,j)){
    assert(!solids.some(p=>(x-p.x)**2+(z-p.z)**2<(p.r+.25)**2),'Buried resource '+[x,z])
    if(kind==='tree')solids.push({x,z,r:.26})
  }
  clearings.set(k,solids)
  return solids
}
function obstacle(x,z,level){
  if(!passTerrain(x,z,level))return 'ground'
  if(g.crossing(x,z))return
  if(!works.open(x,z))return 'relic'
  if(!g.bankside.open(x,z))return 'abutment'
  for(let i=tile(x-4);i<=tile(x+4);i++)for(let j=tile(z-4);j<=tile(z+4);j++)
    for(const c of patch(i,j))if((x-c.x)**2+(z-c.z)**2<(c.r+.23)**2)return 'wood or rock'
}
const issues=new Map()
let samples=0
function inspect(id,x,z){
  if(!outer(x,z))return
  samples++
  for(const level of [.1,.98]){
    if(level>.62&&g.floodBar(x,z)&&bank(x,z)<.2)continue
    const problem=obstacle(x,z,level)
    if(problem&&!issues.has(id))issues.set(id,{x,z,problem,level})
  }
}
function checkLine(id,points){
  for(let k=1;k<points.length;k++){
    const [x,z]=points[k-1],[u,v]=points[k],n=Math.ceil(Math.hypot(x-u,z-v)*10)
    for(let i=0;i<=n;i++)inspect(id,x+(u-x)*i/n,z+(v-z)*i/n)
  }
}
for(const {id,path} of g.ranges.filter(here))checkLine(id,path)
for(const {id,x,z} of g.runs.filter(here))inspect(id,x,z)
for(const [_,x,z,id] of g.outerPatches)inspect(id,x,z)
for(const s of g.windfallSites.filter(here))for(const d of [-.854,-.48,0]){
  const {x,z}=g.offset(s,0,d)
  inspect(s.id,x,z)
}
for(const s of g.banks.filter(here)){
  inspect(s.id,s.x,s.z)
  const p=g.offset(s,-.2,2)
  assert(bank(p.x,p.z)<0,'Fishing line lands on dry ground at '+s.id)
}
const bed=works.sites.find(s=>s.kind==='bed')
assert(works.roof(bed.x,bed.z))
checkLine('bed approach',[[bed.x,bed.z+3],[bed.x,bed.z]])
for(const {name,line} of g.routes)checkLine(name,line)
assert(passTerrain(166,516,.1)&&!passTerrain(166,516,.98))
assert(passTerrain(163,516,.98,{x:164,z:516})&&!passTerrain(165,516,.98,{x:164,z:516}))

// A closed ford still has a usable approach on each bank. Only the
// submerged leg should disappear. Verify the dry plan in both directions.
for(const [name,goal] of Object.entries(g.stops)){
  for(const level of [.08,.99]){
    const path=g.plan(...g.stops.Portage,name,level)
    assert.deepEqual(path?.line.at(-1),goal,name+' not reachable')
    assert(g.plan(...goal,'Portage',level))
  }
}
const ford=g.plan(155,516,'Birch Vale',.1),detour=g.plan(155,516,'Birch Vale',.99)
assert(detour.distance>ford.distance+240)
assert(detour.line.some(([x,z])=>x===268&&z===754))
assert(!g.plan(-866,-489,'Alderwick',.1))
function view(x,z){
  const forest=[]
  for(let i=tile(x)-1;i<=tile(x)+1;i++)
  for(let j=tile(z)-1;j<=tile(z)+1;j++)forest.push(...g.placements(i,j).trees)
  return forest
}
const spruce=view(-461,689),meadow=view(-418,227),burn=view(-412,-272),vale=view(417,129)
assert(spruce.length>5*meadow.length)
assert(spruce.some(t=>t.height>14))
assert(burn.filter(t=>t.kind==='snag'&&t.darkening>.5).length>burn.length*.45)
assert(vale.filter(t=>t.kind==='birch').length>vale.length*.46)
console.log({tiles:clearings.size,samples,routes:g.routes.length,ranges:g.ranges.filter(here).length,
  banks:g.banks.filter(here).length,warrens:g.runs.filter(here).length,issues})
assert.equal(issues.size,0)
