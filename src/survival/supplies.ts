export const food={
  berries:{name:'Wild berries',nutrition:10,water:8},
  mushrooms:{name:'Chanterelles',nutrition:12,water:3},
  bread:{name:'Hardtack',nutrition:28,water:-2},
  dried:{name:'Dried venison',nutrition:36,water:-4},
  cooked:{name:'Roast venison',nutrition:52,water:4},
  roastHare:{name:'Roast hare',nutrition:32,water:3},
  roastTrout:{name:'Roast trout',nutrition:42,water:6},
  smoked:{name:'Smoked trout',nutrition:34,water:-4},
  driedHare:{name:'Smoked hare',nutrition:27,water:-3},
  driedBerries:{name:'Dried berries',nutrition:9,water:-1},
  driedMushrooms:{name:'Dried chanterelles',nutrition:11,water:-2}
}
export type Food=keyof typeof food
export function supplies(){
  return {axe:1,hatchet:1,knife:1,steel:1,canteen:1,pot:1,coat:1,satchel:1,bedroll:0,canvas:0,rod:0,
    wood:2,branches:2,tinder:2,log:0,berries:0,mushrooms:0,bread:2,dried:2,raw:0,cooked:0,
    trout:0,dressed:0,roastTrout:0,smoked:0,gun:0,shot:0,hide:0,pelt:0,hare:0,roastHare:0,
    snare:0,boxTrap:0,leather:0,fur:0,lining:0,driedHare:0,driedBerries:0,driedMushrooms:0}
}
export type Stock=ReturnType<typeof supplies>
export type Item=keyof Stock
export type Category='Food'|'Tools'|'Materials'|'Clothing'
interface Definition {
  name:string
  description:string
  weight:number // dry kilograms per unit
  category:Category
}
export const items:Record<Item,Definition>={
  axe:{name:'Felling axe',category:'Tools',weight:1.85,
    description:'A broad iron bit on an ash haft. Fell standing deadwood and split rounds at the block.'},
  hatchet:{name:'Belt hatchet',category:'Tools',weight:.78,
    description:'A short haft for close work. Cut a trunk into logs or split a log on the trail.'},
  knife:{name:'Hunting knife',category:'Tools',weight:.28,
    description:'A narrow steel blade in a leather sheath. Kept sharp for fine work.'},
  steel:{name:'Flint and steel',category:'Tools',weight:.15,
    description:'Strike a spark into tinder. A dry stick will keep the first flame alive.'},
  canteen:{name:'Canteen',category:'Tools',weight:.36,
    description:'Holds three drinks. Fill it at the water’s edge and boil its contents over a fire.'},
  pot:{name:'Cooking pot',category:'Tools',weight:1.44,
    description:'An iron pot with a swinging bail. Set it over a good fire to boil water.'},
  coat:{name:'Wool coat',category:'Clothing',weight:1.95,
    description:'Heavy wool keeps out the cold. Dry it by a fire after a long spell of rain.'},
  lining:{name:'Fur lining',category:'Clothing',weight:.84,
    description:'Hare fur sewn to soft buckskin. Wear under your wool coat for extra warmth.'},
  satchel:{name:'Leather satchel',category:'Clothing',weight:.63,
    description:'A stout shoulder strap and deep pouch. Wear it to carry nine more kilograms.'},
  bedroll:{name:'Wool bedroll',category:'Tools',weight:1.6,
    description:'A thick wool blanket for a night on the trail. Choose level, dry ground to unroll it.'},
  canvas:{name:'Canvas fly',category:'Tools',weight:1.25,
    description:'Oiled canvas and hemp cord. Pitch it over your bedroll for cover from wind and rain.'},
  rod:{name:'Willow fishing rod',category:'Tools',weight:.55,
    description:'Willow, line and hook. Look for rising rings a few paces upstream of the cabin bridge.'},
  gun:{name:'Flintlock long gun',category:'Tools',weight:3.6,
    description:'A long iron barrel in a maple stock. Carries a single shot.'},
  shot:{name:'Powder & ball',category:'Tools',weight:.04,
    description:'One charge of powder and a lead ball for the long gun.'},
  snare:{name:'Cord snare',category:'Materials',weight:.12,
    description:'A light coil of cord. Look for a hare run below the falls and set the snare there.'},
  boxTrap:{name:'Box trap',category:'Materials',weight:1.7,
    description:'A small wooden trap. Set it on a hare run and return to check it.'},
  wood:{name:'Split firewood',category:'Materials',weight:1.25,
    description:'Add a piece to the flames or bank it in the woodpile for a colder day.'},
  branches:{name:'Kindling',category:'Materials',weight:.22,
    description:'Dry sticks gathered beneath the trees. Pair with tinder to start a fire.'},
  tinder:{name:'Dry tinder',category:'Materials',weight:.03,
    description:'Fine bark and shavings gathered with fallen branches. Catches a spark readily.'},
  log:{name:'Spruce log',category:'Materials',weight:9,
    description:'Split at the block, or set down and cut with a hatchet. Yields seven billets, kindling and tinder.'},
  hide:{name:'Deer hide',category:'Materials',weight:1.9,
    description:'Take it to the hide frame beside the cabin to make buckskin.'},
  pelt:{name:'Hare pelt',category:'Materials',weight:.22,
    description:'Work the skin on the hide frame beside the cabin to dress the fur.'},
  leather:{name:'Buckskin',category:'Materials',weight:.72,
    description:'Soft, pliable deer leather. Sew it to dressed hare fur for a warm lining.'},
  fur:{name:'Dressed fur',category:'Materials',weight:.18,
    description:'A supple hare skin with the fur intact. Pair it with buckskin for a lining.'},
  berries:{name:food.berries.name,category:'Food',weight:.12,
    description:'A juicy handful. Eat fresh or dry over an outdoor fire for winter.'},
  mushrooms:{name:food.mushrooms.name,category:'Food',weight:.11,
    description:'Golden caps from the shade. Eat soon or dry over an outdoor fire.'},
  bread:{name:food.bread.name,category:'Food',weight:.16,
    description:'Twice-baked biscuits that keep through the winter. Best taken with a drink.'},
  dried:{name:food.dried.name,category:'Food',weight:.14,
    description:'Cured strips, ready to eat. Filling, though they leave a thirst.'},
  raw:{name:'Raw venison',category:'Food',weight:.38,
    description:'Roast a portion or slice it with a knife and smoke it over an outdoor fire.'},
  cooked:{name:food.cooked.name,category:'Food',weight:.3,
    description:'Tender meat browned over a fire. A hearty meal after a day in the woods.'},
  hare:{name:'Hare meat',category:'Food',weight:.32,
    description:'Lean meat. Roast it now or cut strips with a knife and smoke them outdoors.'},
  roastHare:{name:food.roastHare.name,category:'Food',weight:.26,
    description:'Browned over the coals. A light meal after a morning on the trail.'},
  trout:{name:'Brook trout',category:'Food',weight:.7,
    description:'A whole fish from cold water. Clean it with a hunting knife before cooking.'},
  dressed:{name:'Cleaned trout',category:'Food',weight:.48,
    description:'Roast for a hearty meal or smoke over an outdoor fire for the trail.'},
  roastTrout:{name:food.roastTrout.name,category:'Food',weight:.39,
    description:'Tender flakes of fish with crisp skin. Eat soon while the flesh is fresh.'},
  smoked:{name:food.smoked.name,category:'Food',weight:.23,
    description:'Firm, dry fish cured in wood smoke. Keeps well for a long journey.'},
  driedHare:{name:food.driedHare.name,category:'Food',weight:.16,
    description:'Thin strips of hare cured in wood smoke. Light enough for a long stretch of trail.'},
  driedBerries:{name:food.driedBerries.name,category:'Food',weight:.05,
    description:'Sweet, wrinkled fruit. Put by a few handfuls for the lean months.'},
  driedMushrooms:{name:food.driedMushrooms.name,category:'Food',weight:.05,
    description:'Golden slivers with a deep woodland scent. Keep them dry in the larder.'}
}
const keys=Object.keys(items) as Item[]
const provisions=keys.filter(k=>items[k].category==='Food')
const hands:Item[]=['axe','hatchet','knife','steel','canteen','pot','rod','gun']
const withoutBag=17, withBag=26
const mass=(kg:number)=>Math.round(kg*100)/100
const count=(n:number)=>Number.isSafeInteger(n)&&n>0

export function emptyStock(){return Object.fromEntries(keys.map(k=>[k,0])) as Stock}

// Absolute deadlines in survival minutes, adjusted as food warms or cools.
// A transfer always moves the oldest portions and their dates together.
export const fishLife={trout:12*60,dressed:24*60,roastTrout:36*60,smoked:12*24*60}
export type Fish=keyof typeof fishLife
export function isFish(item:Item):item is Fish{return Object.hasOwn(fishLife,item)}
export const fishKeys=Object.keys(fishLife) as Fish[]
export const foodLife={
  ...fishLife,raw:36*60,hare:24*60,cooked:48*60,roastHare:36*60,berries:48*60,mushrooms:24*60,
  dried:60*1440,driedHare:40*1440,driedBerries:60*1440,driedMushrooms:60*1440
}
export type Perishable=keyof typeof foodLife
export const perishableKeys=Object.keys(foodLife) as Perishable[]
export function isPerishable(item:Item):item is Perishable{return Object.hasOwn(foodLife,item)}
type Deadlines=Record<Perishable,number[]>
const expiry=new WeakMap<Stock,Deadlines>()
export function foodDates(stock:Stock):Deadlines{
  let dates=expiry.get(stock)
  if(!dates){
    // Initial pack, cabin and canoe provisions start aging on minute zero.
    dates=Object.fromEntries(perishableKeys.map(k=>[k,Array<number>(stock[k]).fill(foodLife[k])])) as Deadlines
    expiry.set(stock,dates)
  }
  return dates
}
export const fishDates=foodDates
function spoil(stock:Stock,now:number){
  const dates=foodDates(stock)
  let lost=0
  for(const item of perishableKeys){
    const queue=dates[item]
    let n=0
    while(n<queue.length&&queue[n]<=now)n++
    if(n){
      queue.splice(0,n)
      stock[item]-=n
      lost+=n
    }
  }
  return lost
}

function moveStack(from:Stock,to:Stock,item:Item,n:number){
  if(from===to||!count(n)||n>from[item]||!Number.isSafeInteger(to[item]+n))return false
  if(isPerishable(item)){
    const source=foodDates(from)[item],dest=foodDates(to)[item]
    if(source.length!==from[item]||dest.length!==to[item])return false
    for(const t of source.splice(0,n))dest.push(t)
    dest.sort((a,b)=>a-b)
  }
  from[item]-=n
  to[item]+=n
  return true
}

export class Stores {
  pack=supplies()
  chest:Stock={...emptyStock(),raw:3,dried:2,bread:2,wood:3,tinder:2,branches:2,bedroll:1,canvas:1,
    rod:1,gun:1,shot:12,snare:2,boxTrap:1}
  larder=emptyStock()
  pile=3
  round=false
  records:Record<string,number>={}
  water=2 // The canteen retains its contents in the chest.
  loaded=false // A loaded charge travels with the gun, outside the shot stack.
  equipped:Partial<Record<Item,boolean>>={
    axe:false,hatchet:false,knife:false,steel:false,canteen:false,pot:false,coat:true,satchel:true,
    rod:false,gun:false,lining:false
  }
  // Gear is individual. Its condition follows it between chest and pack.
  quality={temper:false,straps:false,wool:false}
  durability:Partial<Record<Item,number>>={
    axe:100,hatchet:100,knife:100,steel:100,canteen:100,pot:100,coat:100,satchel:100,rod:100,gun:100
  }
  get provisions(){
    let n=0
    for(const item of provisions)n+=this.chest[item]
    return n
  }
  amount(item:Item){
    const contents=item==='canteen'?.25*this.water:item==='gun'&&this.loaded?items.shot.weight:0
    return items[item].weight+contents
  }
  get weight(){
    let kg=0
    for(const key of keys)kg+=this.pack[key]*this.amount(key)
    return mass(kg)
  }
  get capacity(){return this.equipped.satchel&&this.pack.satchel?this.bagLimit:withoutBag}
  private get bagLimit(){return withBag+(this.quality.straps?4:0)}
  get insulation(){
    const worn=Math.max(0,50-(this.durability.coat??100))*.003
    return (this.equipped.coat?.65-worn+(this.quality.wool?.11:0):.17)+(this.equipped.lining?.21:0)
  }
  get slow(){
    const load=this.weight/this.capacity
    return Math.max(.6,1-Math.max(0,load-.55)*.56)
  }
  fits(kg:number){return mass(this.weight+kg)<=this.capacity}
  room(item:Item,n=1){
    if(!count(n))return false
    // One log lies across the shoulder, outside the satchel. Its mass still
    // contributes to speed and stamina costs, even for a full pack.
    if(item==='log')return !this.pack.log&&n===1&&this.weight+items.log.weight<=29
    if(this.unique(item)&&(this.pack[item]||n>1))return false
    if(item==='satchel')return this.weight+this.amount(item)<=this.bagLimit
    return this.fits(this.amount(item)*n)
  }
  canEquip(item:Item){return item==='coat'||item==='satchel'||item==='lining'||hands.includes(item)}
  unique(item:Item){return item==='bedroll'||item==='canvas'||(this.canEquip(item)&&item!=='lining')}
  equip(item:Item){
    if(!this.pack[item]||!this.canEquip(item))return 'Cannot equip this item'
    const wear=!this.equipped[item]
    if(!wear&&item==='satchel'&&this.weight>withoutBag)return 'Lighten your load first'
    if(wear&&hands.includes(item)){
      if(this.pack.log)return 'Set down the log first'
      for(const key of hands)this.equipped[key]=false
    }
    this.equipped[item]=wear
    return items[item].name+(wear?' equipped':' put away')
  }
  takeCampKit(){
    if(!this.chest.bedroll||!this.chest.canvas||this.pack.bedroll||this.pack.canvas)
      return 'The complete kit must be in the chest'
    if(!this.fits(this.amount('bedroll')+this.amount('canvas')))return 'Make room in your satchel'
    this.transfer('bedroll',1,false)
    this.transfer('canvas',1,false)
    return 'Took bedroll and canvas'
  }
  takeHuntingKit(){
    const shots=Math.min(this.chest.shot,12)
    if(this.chest.gun!==1||this.pack.gun||!count(shots))return 'The gun and shot must be in the chest'
    if(!this.fits(this.amount('gun')+this.amount('shot')*shots))return 'Make room in your satchel'
    this.transfer('gun',1,false)
    this.transfer('shot',shots,false)
    return 'Took long gun and '+shots+(shots===1?' shot':' shots')
  }
  takeTrapKit(){
    const {snare,boxTrap}=this.chest
    if(!snare&&!boxTrap)return 'No traps in the chest'
    if(!this.fits(this.amount('snare')*snare+this.amount('boxTrap')*boxTrap))return 'Make room in your satchel'
    if(snare)this.transfer('snare',snare,false)
    if(boxTrap)this.transfer('boxTrap',boxTrap,false)
    return 'Took '+[snare&&snare+(snare===1?' snare':' snares'),boxTrap&&'a box trap'].filter(Boolean).join(' and ')
  }
  addFood(item:Perishable,n:number,now:number){
    if(!isPerishable(item)||!Number.isFinite(now)||now<0||!this.room(item,n))return false
    const queue=foodDates(this.pack)[item]
    if(queue.length!==this.pack[item])return false
    const deadline=Math.ceil(now)+foodLife[item]
    for(let i=0;i<n;i++)queue.push(deadline)
    queue.sort((a,b)=>a-b)
    this.pack[item]+=n
    return true
  }
  removeFood(item:Perishable,n:number){
    if(!isPerishable(item))return false
    const queue=foodDates(this.pack)[item]
    if(!count(n)||n>queue.length||queue.length!==this.pack[item])return false
    queue.splice(0,n)
    this.pack[item]-=n
    return true
  }
  addFish(item:Fish,n:number,now:number){return this.addFood(item,n,now)}
  removeFish(item:Fish,n:number){return this.removeFood(item,n)}
  remaining(stock:Stock,item:Perishable,now:number){
    const next=foodDates(stock)[item][0]??0
    return Math.min(foodLife[item],Math.max(0,Math.ceil(next-Math.floor(now))))
  }
  expire(stocks:Stock[],now:number){
    const minute=Math.floor(now)
    const lost=spoil(this.pack,minute)
    for(const stock of stocks)if(stock!==this.pack)spoil(stock,minute)
    return lost
  }
  putBy(item:Item){
    if(items[item].category!=='Food')return 'Only food belongs in the larder'
    const n=this.chest[item]
    if(!moveStack(this.chest,this.larder,item,n))return 'Nothing to put by'
    return 'Put by '+items[item].name.toLowerCase()+(n>1?' × '+n:'')
  }
  transfer(item:Item,n:number,toChest:boolean,container=this.chest,campCache=false){
    if(container===this.larder&&items[item].category!=='Food')return 'Only food belongs in the larder'
    if(item==='log')return 'Set down the log first'
    if(toChest&&campCache&&(item==='bedroll'||item==='canvas'))return 'Keep the shelter kit with you'
    const from=toChest?this.pack:container,to=toChest?container:this.pack
    if(!count(n)||n>from[item])return 'That quantity is unavailable'
    if(!toChest&&!this.room(item,n))return 'Make room in your satchel'
    if(toChest&&item==='satchel'&&this.weight-this.amount(item)>withoutBag)return 'Lighten your load first'
    if(this.unique(item)&&(n!==1||to[item]))return 'Only one of each tool or garment'
    if(!moveStack(from,to,item,n))return 'That quantity is unavailable'
    // A worn lining stays on when only spare copies move.
    if(this.canEquip(item)&&!this.pack[item])this.equipped[item]=false
    if(!toChest&&item==='satchel')this.equipped.satchel=true
    return (toChest?'Stored ':'Took ')+items[item].name.toLowerCase()+(n>1?' × '+n:'')
  }
}
