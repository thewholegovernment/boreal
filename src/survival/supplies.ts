export const food={
  berries:{name:'Wild berries',nutrition:10,water:8},
  mushrooms:{name:'Chanterelles',nutrition:12,water:3},
  bread:{name:'Hardtack',nutrition:28,water:-2},
  dried:{name:'Dried venison',nutrition:36,water:-4},
  cooked:{name:'Roast venison',nutrition:52,water:4}
}
export type Food=keyof typeof food
export function supplies(){
  return {axe:1,hatchet:1,knife:1,steel:1,canteen:1,pot:1,coat:1,satchel:1,bedroll:0,canvas:0,
    wood:2,branches:2,tinder:2,log:0,berries:0,mushrooms:0,bread:2,dried:2,raw:0,cooked:0}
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
  satchel:{name:'Leather satchel',category:'Clothing',weight:.63,
    description:'A stout shoulder strap and deep pouch. Wear it to carry nine more kilograms.'},
  bedroll:{name:'Wool bedroll',category:'Tools',weight:1.6,
    description:'A thick wool blanket for a night on the trail. Choose level, dry ground to unroll it.'},
  canvas:{name:'Canvas fly',category:'Tools',weight:1.25,
    description:'Oiled canvas and hemp cord. Pitch it over your bedroll for cover from wind and rain.'},
  wood:{name:'Split firewood',category:'Materials',weight:1.25,
    description:'Add a piece to the flames or bank it in the woodpile for a colder day.'},
  branches:{name:'Kindling',category:'Materials',weight:.22,
    description:'Dry sticks gathered beneath the trees. Pair with tinder to start a fire.'},
  tinder:{name:'Dry tinder',category:'Materials',weight:.03,
    description:'Fine bark and shavings gathered with fallen branches. Catches a spark readily.'},
  log:{name:'Spruce log',category:'Materials',weight:9,
    description:'Split at the block, or set down and cut with a hatchet. Yields seven billets, kindling and tinder.'},
  berries:{name:food.berries.name,category:'Food',weight:.12,
    description:'A handful of forest berries. A little nourishment and a welcome drink.'},
  mushrooms:{name:food.mushrooms.name,category:'Food',weight:.11,
    description:'Golden caps gathered in the shade. A light woodland snack.'},
  bread:{name:food.bread.name,category:'Food',weight:.16,
    description:'Twice-baked biscuits for the trail. Best taken with a drink.'},
  dried:{name:food.dried.name,category:'Food',weight:.14,
    description:'Salted strips, ready to eat. Filling, though they leave a thirst.'},
  raw:{name:'Raw venison',category:'Food',weight:.38,
    description:'A haunch cut into portions. Roast a piece over a steady flame before eating.'},
  cooked:{name:food.cooked.name,category:'Food',weight:.3,
    description:'Tender meat browned over a fire. A hearty meal after a day in the woods.'}
}
const keys=Object.keys(items) as Item[]
const hands:Item[]=['axe','hatchet','knife','steel','canteen','pot']
const withoutBag=17, withBag=26
const mass=(kg:number)=>Math.round(kg*100)/100
const count=(n:number)=>Number.isSafeInteger(n)&&n>0

export function emptyStock(){return Object.fromEntries(keys.map(k=>[k,0])) as Stock}

export class Stores {
  pack=supplies()
  chest:Stock={...emptyStock(),raw:3,dried:2,bread:2,wood:3,tinder:2,branches:2,bedroll:1,canvas:1}
  pile=3
  round=false
  records:Record<string,number>={}
  water=2 // The canteen retains its contents in the chest.
  equipped:Partial<Record<Item,boolean>>={
    axe:false,hatchet:false,knife:false,steel:false,canteen:false,pot:false,coat:true,satchel:true
  }
  // Gear is individual. Its condition follows it between chest and pack.
  durability:Partial<Record<Item,number>>={
    axe:100,hatchet:100,knife:100,steel:100,canteen:100,pot:100,coat:100,satchel:100
  }
  get provisions(){
    const {raw,dried,bread,berries,cooked,mushrooms}=this.chest
    return raw+dried+bread+berries+cooked+mushrooms
  }
  amount(item:Item){return items[item].weight+(item==='canteen'?.25*this.water:0)}
  get weight(){
    let kg=0
    for(const key of keys)kg+=this.pack[key]*this.amount(key)
    return mass(kg)
  }
  get capacity(){return this.equipped.satchel&&this.pack.satchel?withBag:withoutBag}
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
    if(item==='satchel')return this.weight+this.amount(item)<=withBag
    return this.fits(this.amount(item)*n)
  }
  canEquip(item:Item){return item==='coat'||item==='satchel'||hands.includes(item)}
  unique(item:Item){return this.canEquip(item)||item==='bedroll'||item==='canvas'}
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
  transfer(item:Item,n:number,toChest:boolean,container=this.chest,campCache=false){
    if(item==='log')return 'Set down the log first'
    if(toChest&&campCache&&(item==='bedroll'||item==='canvas'))return 'Keep the shelter kit with you'
    const from=toChest?this.pack:container,to=toChest?container:this.pack
    if(!count(n)||n>from[item])return 'That quantity is unavailable'
    if(!toChest&&!this.room(item,n))return 'Make room in your satchel'
    if(toChest&&item==='satchel'&&this.weight-this.amount(item)>withoutBag)return 'Lighten your load first'
    if(this.unique(item)&&(n!==1||to[item]))return 'Only one of each tool or garment'
    if(this.canEquip(item))this.equipped[item]=!toChest&&item==='satchel'
    from[item]-=n
    to[item]+=n
    return (toChest?'Stored ':'Took ')+items[item].name.toLowerCase()+(n>1?' × '+n:'')
  }
}
