import {strict as assert} from 'node:assert'
import {build} from 'esbuild'
const {outputFiles}=await build({
  entryPoints:['src/survival/supplies.ts'],format:'esm',platform:'node',write:false,bundle:true
})
const {Stores,items,food,emptyStock,isFish,fishLife,isPerishable,foodLife,foodDates,perishableKeys}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))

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

const line=new Stores()
assert(line.canEquip('rod')&&line.unique('rod')&&!line.equipped.rod)
assert.equal(line.chest.rod,1)
assert.equal(line.pack.rod,0)
line.transfer('rod',1,false)
assert.equal(line.weight,12.09)
assert(!line.room('rod'))
line.equip('axe')
line.equip('rod')
assert(line.equipped.rod&&!line.equipped.axe)
const cache=emptyStock()
line.transfer('rod',1,true,cache,true)
assert.equal(cache.rod,1)
assert(!line.equipped.rod)

assert.deepEqual(fishLife,{trout:720,dressed:1440,roastTrout:2160,smoked:17280})
assert(!isFish('raw')&&!isFish('rod'))
assert(!food.trout&&!food.dressed)
assert.deepEqual([food.roastTrout.nutrition,food.roastTrout.water],[42,6])
assert.deepEqual([food.smoked.nutrition,food.smoked.water],[34,-4])
const catchBag=new Stores()
for(const [item,life] of Object.entries(fishLife)){
  assert(isFish(item))
  assert(catchBag.addFish(item,1,2.2))
  assert.equal(catchBag.remaining(catchBag.pack,item,2.2),life)
  assert.equal(catchBag.expire([],life+2.99),0)
  assert.equal(catchBag.remaining(catchBag.pack,item,life+2.99),1)
  assert.equal(catchBag.expire([],life+3),1)
  assert.equal(catchBag.remaining(catchBag.pack,item,life+3),0)
  assert.equal(catchBag.weight,starting)
}
for(const q of [-1,0,.5,100,NaN,Infinity]){
  assert(!line.addFish('trout',q,0))
  assert(!line.removeFish('trout',q))
}
assert(!line.addFish('trout',1,NaN))
assert.equal(line.pack.trout,0)
assert(line.addFish('trout',1,0))
assert(line.addFish('trout',2,20))
assert(line.addFish('trout',1,40))
assert.equal(line.weight,14.34)
line.transfer('trout',2,true,cache,true)
assert.equal(line.remaining(cache,'trout',40),680)
assert.equal(line.remaining(line.pack,'trout',40),700)
line.transfer('trout',1,true)
line.transfer('trout',1,false,cache,true)
line.transfer('trout',2,true)
assert.equal(line.remaining(line.chest,'trout',50),670)
line.pack.wood+=11
line.pack.branches++
line.transfer('trout',1,false)
assert.equal(line.pack.trout,0,'A failed transfer keeps the original expiry')
assert.equal(line.remaining(line.chest,'trout',50),670)
line.pack.wood-=11
line.pack.branches--
line.transfer('trout',2,false)
assert.equal(line.remaining(line.chest,'trout',50),710)
assert(!line.removeFish('trout',3))
assert(line.removeFish('trout',1))
assert.equal(line.remaining(line.pack,'trout',50),690)
assert.equal(line.expire([line.chest,cache],739),0)
assert.equal(line.expire([line.chest,cache],740),1)
assert.deepEqual([line.pack.trout,cache.trout,line.chest.trout],[0,0,1])
assert.equal(line.expire([line.chest,cache],760),0)
assert.equal(line.chest.trout,0)
assert.equal(line.chest.raw,3)
assert.equal(line.weight,starting)
console.log('Rod, trout portions, staggered spoilage and oldest-first stack transfers passed')

const huntsman=new Stores()
assert(huntsman.canEquip('gun')&&huntsman.unique('gun')&&!huntsman.equipped.gun)
assert(!huntsman.loaded&&!huntsman.unique('shot')&&!huntsman.canEquip('shot'))
assert.deepEqual([huntsman.pack.gun,huntsman.pack.shot],[0,0])
assert.deepEqual([huntsman.chest.gun,huntsman.chest.shot],[1,12])
assert.equal(huntsman.takeHuntingKit(),'Took long gun and 12 shots')
assert.equal(huntsman.weight,15.62)
assert(!huntsman.room('gun'))
huntsman.equip('axe')
huntsman.equip('gun')
assert(huntsman.equipped.gun&&!huntsman.equipped.axe)
huntsman.pack.shot--
huntsman.loaded=true
assert.equal(huntsman.weight,15.62,'Loading transfers the mass of one charge to the gun')
huntsman.transfer('gun',1,true,cache,true)
assert.equal(cache.gun,1)
assert(huntsman.loaded&&!huntsman.equipped.gun)
assert.equal(huntsman.weight,11.98)
huntsman.transfer('gun',1,false,cache,true)
assert(huntsman.loaded)
assert.equal(huntsman.weight,15.62)
huntsman.loaded=false
assert.equal(huntsman.weight,15.58)
huntsman.transfer('gun',1,true)
huntsman.transfer('shot',4,true)
assert.equal(huntsman.takeHuntingKit(),'Took long gun and 4 shots')
assert.equal(huntsman.pack.shot,11)
huntsman.transfer('gun',1,true)
huntsman.takeHuntingKit()
assert.equal(huntsman.chest.gun,1,'An incomplete kit stays in the chest')
const heavy=new Stores()
heavy.pack.wood+=8
heavy.pack.branches+=3
assert(heavy.room('gun')&&heavy.room('shot',12))
heavy.takeHuntingKit()
assert.deepEqual([heavy.chest.gun,heavy.chest.shot],[1,12],'No partial kit withdrawal on a full pack')
heavy.pack.wood-=8
heavy.chest.shot=20
heavy.takeHuntingKit()
assert.equal(heavy.chest.shot,8)
assert.equal(heavy.pack.shot,12)
assert(!food.hare&&!isFish('hare')&&!isFish('roastHare'))
assert.deepEqual([food.roastHare.nutrition,food.roastHare.water],[32,3])
const foodBefore=huntsman.provisions
for(const [item,amount] of [['hide',1.9],['pelt',.22],['hare',.32],['roastHare',.26]]){
  assert.equal(huntsman.amount(item),amount)
  assert(!huntsman.unique(item))
  if(isPerishable(item))assert(huntsman.addFood(item,2,0))
  else huntsman.pack[item]=2
  huntsman.transfer(item,2,true)
  huntsman.transfer(item,1,false)
  assert.deepEqual([huntsman.pack[item],huntsman.chest[item]],[1,1])
}
assert.equal(huntsman.provisions,foodBefore+2)
console.log('Long gun ownership, loaded mass, kit transfers, hides and hare provisions passed')

const trapper=new Stores()
const trail=emptyStock()
for(const [id,amount] of [['snare',.12],['boxTrap',1.7],['leather',.72],['fur',.18],['lining',.84]]){
  assert.equal(trapper.pack[id],0)
  assert.equal(trapper.amount(id),amount)
  assert.equal(trapper.canEquip(id),id==='lining')
  assert(!trapper.unique(id))
}
assert.deepEqual([trapper.chest.snare,trapper.chest.boxTrap],[2,1])
trapper.pack.wood+=10
trapper.pack.branches++
assert(trapper.room('boxTrap')&&trapper.room('snare',2))
const tooHeavy=JSON.stringify(trapper)
trapper.takeTrapKit()
assert.equal(JSON.stringify(trapper),tooHeavy,'No partial withdrawal when the combined kit is too heavy')
trapper.pack.wood-=10
trapper.pack.branches--
assert.equal(trapper.takeTrapKit(),'Took 2 snares and a box trap')
assert.equal(trapper.weight,13.48)
assert.deepEqual([trapper.chest.snare,trapper.chest.boxTrap],[0,0])
assert.deepEqual([trapper.pack.snare,trapper.pack.boxTrap],[2,1])
trapper.transfer('snare',1,true,trail,true)
trapper.transfer('snare',1,true)
trapper.transfer('boxTrap',1,true)
assert.equal(trapper.weight,starting)
assert.equal(trapper.takeTrapKit(),'Took 1 snare and a box trap')
assert.equal(trapper.takeTrapKit(),'No traps in the chest')
assert.deepEqual([trapper.pack.snare,trail.snare,trapper.pack.boxTrap],[1,1,1])
trapper.transfer('snare',1,false,trail,true)
assert.equal(trapper.weight,13.48)
trapper.pack.lining=2
trapper.equip('axe')
assert.equal(trapper.insulation,.65)
trapper.equip('lining')
assert(trapper.equipped.axe&&trapper.equipped.coat&&trapper.equipped.lining)
assert.equal(trapper.insulation,.86)
trapper.equip('coat')
assert.equal(trapper.insulation,.38)
trapper.equip('coat')
trapper.transfer('lining',1,true,trail,true)
assert(trapper.equipped.lining)
trapper.transfer('lining',1,false,trail,true)
assert(trapper.equipped.lining)
trapper.transfer('lining',2,true)
assert(!trapper.equipped.lining&&trapper.equipped.coat&&trapper.equipped.axe)
assert.equal(trapper.insulation,.65)
assert.equal(trapper.weight,13.48)
trapper.transfer('lining',2,false)
assert(!trapper.equipped.lining)
assert.equal(trapper.weight,15.16)
console.log('Trap kit capacity, split stacks, field caches and independent lining wear passed')

assert.deepEqual(foodLife,{...fishLife,
  raw:2160,hare:1440,cooked:2880,roastHare:2160,berries:2880,mushrooms:1440,
  dried:86400,driedHare:57600,driedBerries:86400,driedMushrooms:86400})
for(const [item,weight,nutrition] of [['driedHare',.16,27],['driedBerries',.05,9],['driedMushrooms',.05,11]]){
  assert.equal(items[item].weight,weight)
  assert.equal(food[item].nutrition,nutrition)
}
for(const [item,definition] of Object.entries(items)){
  assert.equal(isPerishable(item),definition.category==='Food'&&item!=='bread')
}
for(const item of perishableKeys){
  const pantry=new Stores()
  const {pack,larder}=pantry,life=foodLife[item]
  const count=pack.dried
  pantry.transfer('dried',count,true)
  const baseline=pantry.weight
  assert(pantry.addFood(item,2,3))
  assert(pantry.addFood(item,2,11))
  assert(!pantry.addFood(item,1,NaN))
  assert(!pantry.addFood(item,0,5))
  pantry.transfer(item,3,true,larder)
  assert.deepEqual(foodDates(larder)[item],[life+3,life+3,life+11])
  assert.equal(pantry.expire([larder],life+2),0)
  pantry.transfer(item,1,false,larder)
  assert.equal(pantry.remaining(pack,item,life+2),1)
  assert.equal(pantry.expire([larder],life+3),1)
  assert.deepEqual([pack[item],larder[item]],[1,1])
  assert.equal(pantry.remaining(pack,item,life+3),8)
  assert(!pantry.removeFood(item,2))
  assert(pantry.removeFood(item,1))
  assert.equal(pantry.weight,baseline)
  assert.equal(pantry.expire([larder],life+11),0)
  assert.equal(larder[item],0)
}
const cellar=new Stores()
assert.deepEqual(foodDates(cellar.chest).raw,[2160,2160,2160])
assert.deepEqual(foodDates(cellar.pack).dried,[86400,86400])
const untouched=JSON.stringify(cellar)
cellar.transfer('axe',1,true,cellar.larder)
cellar.putBy('rod')
assert.equal(JSON.stringify(cellar),untouched)
assert(cellar.addFood('raw',1,25))
cellar.transfer('raw',1,true,cellar.larder)
cellar.pack.wood+=11
assert(!cellar.room('raw',3))
cellar.putBy('raw')
assert.equal(cellar.chest.raw,0)
assert.deepEqual(foodDates(cellar.larder).raw,[2160,2160,2160,2185])
cellar.putBy('bread')
assert.equal(cellar.larder.bread,2)
assert.equal(cellar.expire([cellar.larder],86401),2)
assert.equal(cellar.larder.raw,0)
assert.equal(cellar.larder.bread,2)
console.log('Perishable portions, sorted deadlines, larder transfers, stable hardtack and spoilage passed')
