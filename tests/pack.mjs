import {strict as assert} from 'node:assert'
import {build} from 'esbuild'
const {outputFiles}=await build({
  entryPoints:['src/survival/supplies.ts'],format:'esm',platform:'node',write:false,bundle:true
})
const {Stores,items}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))

const s=new Stores()
assert.equal(s.capacity,26)
assert.equal(s.weight,11.54)
assert.equal(s.slow,1)
assert.deepEqual(Object.keys(s.pack).sort(),Object.keys(items).sort())

// Work with a partial stack. Loaded speed falls until some wood is stored.
assert(s.fits(s.amount('branches')*3+s.amount('tinder')))
s.pack.branches+=3;s.pack.tinder++
assert(s.room('log'))
s.pack.log=1
assert(!s.room('log'))
s.transfer('log',1,true)
assert.equal(s.pack.log,1)
s.pack.log=0
assert(s.room('wood',4))
s.pack.wood+=4
assert(s.slow<1)
s.equip('satchel')
assert(s.equipped.satchel)
const count=s.chest.wood+s.pack.wood
s.transfer('wood',4,true)
assert.equal(s.pack.wood,2)
assert.equal(s.slow,1)
assert.equal(count,s.chest.wood+s.pack.wood)

// Invalid or excessive quantities never change either container.
const before=JSON.stringify(s)
for(const q of [Infinity,NaN,-2,0,1.6,99]){
  for(const deposit of [true,false])s.transfer('wood',q,deposit)
  assert.equal(JSON.stringify(s),before)
}
s.equip('satchel')
assert.equal(s.capacity,17)
assert(!s.room('wood',7))
s.transfer('wood',7,false)
assert.equal(s.pack.wood,2)
s.transfer('satchel',1,true)
assert(!s.equipped.satchel)
s.transfer('satchel',1,false)
assert(s.equipped.satchel)
s.transfer('wood',7,false)
assert.equal(s.pack.wood,count)
assert.equal(s.chest.wood,0)
assert(!s.room('log'))

s.equip('hatchet')
s.equip('axe')
assert.equal(s.equipped.hatchet,false)
assert(s.equipped.axe&&s.equipped.coat&&s.equipped.satchel)
s.durability.axe=81
s.transfer('axe',1,true)
assert.equal(s.equipped.axe,false)
s.equip('axe')
assert.equal(s.equipped.axe,false)
s.transfer('axe',1,false)
assert.equal(s.durability.axe,81)
assert.equal(s.pack.axe,1)
assert(!s.room('axe'))

const kg=s.weight
s.water--
assert.equal(s.weight,kg-.25)
s.transfer('canteen',1,true)
assert.equal(s.weight,Math.round((kg-.86)*100)/100)
s.transfer('canteen',1,false)
assert.equal(s.water,1)
assert.equal(s.weight,kg-.25)
console.log('Pack capacity, loads, gear, canteen and atomic chest transfers passed')

const gear=new Stores()
const starting=gear.weight
assert.deepEqual([gear.pack.bedroll,gear.pack.canvas],[0,0])
assert.deepEqual([gear.chest.bedroll,gear.chest.canvas],[1,1])
assert.equal(gear.takeCampKit(),'Took bedroll and canvas')
assert.equal(gear.weight,14.39)
for(const item of ['bedroll','canvas']){
  assert(!gear.canEquip(item)&&gear.unique(item)&&!gear.room(item))
  assert(!gear.equipped[item])
  const cache={...gear.chest}
  gear.transfer(item,1,true,cache,true)
  assert.equal(cache[item],0)
  assert.equal(gear.pack[item],1)
  gear.transfer(item,1,true,cache)
  assert.equal(cache[item],1)
  assert.equal(gear.pack[item],0)
  gear.transfer(item,1,false,cache)
  assert.equal(cache[item],0)
  assert.equal(gear.pack[item],1)
}
gear.transfer('canvas',1,true)
gear.takeCampKit()
assert.deepEqual([gear.chest.bedroll,gear.chest.canvas],[0,1])
gear.transfer('bedroll',1,true)
assert.equal(gear.weight,starting)
gear.pack.wood+=10
assert(gear.room('bedroll')&&gear.room('canvas'))
gear.takeCampKit()
assert.deepEqual([gear.chest.bedroll,gear.chest.canvas],[1,1])
assert.deepEqual([gear.pack.bedroll,gear.pack.canvas],[0,0])
console.log('Camp gear weight, atomic kit withdrawal and cache restrictions passed')
