// One ledger per journey. Stock and buying orders are finite. Looking at
// a price never advances the supply clock or modifies a player's inventory.
import {closedAt} from '../high/roads'
import {maintain,improved,type Upgrade,type Tool} from './gear'
import type {Day} from './day'
import {items,foodDates,isPerishable,type Item} from './supplies'
import {merchants,shut,type Merchant} from './merchants'
export {merchants,isOpen,type Merchant} from './merchants'

interface Entry {
  id:string
  kind:'buy'|'sell'|'service'
  item:Item
  name:string
  description:string
  price:number
}
export interface Offer extends Entry {
  stock:number
  max:number
  reason?:string
  note?:string
  premium?:number
}
export interface Line extends Entry {
  limit:number
  interval:number
}
type Lot={used:number,at:number}
export const newMarket=()=>({purse:24,bedUntil:0,lots:{} as Record<string,Lot>})
export type Market=ReturnType<typeof newMarket>
export function money(pence:number){
  const s=Math.floor(pence/12),d=pence%12
  return s?(s+'s'+(d?' '+d+'d':'')):d+'d'
}

// Prices are whole pence. Each merchant has a different trade and outlet
// for the goods they take in. Weekly orders renew one unit at a time.
type Goods=[Item,number,number][]
function shelf(kind:'buy'|'sell',goods:Goods):Line[]{
  return goods.map(([item,price,limit])=>({
    kind,item,price,limit,id:kind+'-'+item,name:items[item].name,description:items[item].description,
    interval:Math.ceil(7*1440/limit)
  }))
}
function service(id:string,item:Item,name:string,description:string,price:number,limit=1,interval=1440):Line{
  return {id,kind:'service',item,name,description,price,limit,interval}
}
function repair(item:Tool,price:number){
  return service('repair-'+item,item,items[item].name,'Have it put in good order now. You can also tend it yourself in your satchel for free in 20 minutes.',price,5,120)
}
export const lodging=9
export const prepaid=(d:Day)=>d.market.bedUntil>d.body.minutes
export function takeBed(d:Day,booked:boolean){
  if(prepaid(d))d.market.bedUntil=0
  else if(!booked&&d.market.purse>=lodging)d.market.purse-=lodging
  else return false
  return true
}
export const catalog:Record<Merchant,Line[]>={
  store:[
    ...shelf('buy',[['bread',4,14],['dried',7,9],['shot',3,16],['wood',4,16],['tinder',2,8],['branches',2,10]]),
    ...shelf('sell',[['smoked',5,8],['driedHare',4,8],['driedBerries',3,10],['driedMushrooms',4,8],['hide',9,3],['pelt',3,6],['wood',1,12]])
  ],
  fur:[
    service('wool','coat','Double wool','Have Nell face your coat with fulled wool. Adds 11 points of insulation, even over your own fur lining.',78),
    service('straps','satchel','Pack straps','Fit broad hide straps and a second gusset. Carry another 4 kg while wearing the satchel.',60),
    repair('coat',3),repair('rod',2),
    ...shelf('sell',[['hide',14,6],['pelt',5,12],['leather',22,5],['fur',9,10],['lining',38,2]]),
    ...shelf('buy',[['leather',39,3],['fur',18,5]])
  ],
  smith:[
    service('temper','axe','Steel axe bits','New steel edges for your axe and hatchet. Restores both tools and halves future edge wear.',54),
    repair('axe',3),repair('hatchet',2),repair('knife',2),repair('gun',4),
    ...shelf('buy',[['shot',2,24]]),
    ...shelf('sell',[['wood',2,12],['leather',17,4]])
  ],
  tavern:[
    service('stew','cooked','Hunter’s stew','Venison, barley and roots from the kitchen pot. Served hot with a heel of bread.',5,6,180),
    service('cider','berries','Orchard cider','A mug of fresh pressed cider. Quenches thirst and takes the edge off hunger.',2,8,120),
    service('ale','bread','Small beer','A mild table beer from the cask. A little more filling than cider.',2,10,120),
    service('bed','bedroll','A bed for one','One sleep on the left under wool. Lie down within 24 hours. You can also pay at the bed.',lodging),
    service('warm','wood','By the stove','Dry your clothes and warm your hands by the iron stove for half an hour.',0),
    ...shelf('sell',[['raw',4,10],['hare',3,12],['dressed',4,10],['smoked',6,6],['berries',1,12],['mushrooms',2,9],['wood',2,14]])
  ]
}
const stocked=(line:Line)=>line.id!=='bed'&&line.id!=='warm'&&!Object.hasOwn(improved,line.id)
const lots=new Map<string,Line>()
for(const [id,lines] of Object.entries(catalog)){
  for(const line of lines)if(stocked(line))lots.set(id+'/'+line.id,line)
}
export function validMarket(m:Market,now:number){
  if(!m||typeof m!=='object'||Object.keys(m).length!==3||
     !Number.isSafeInteger(m.purse)||m.purse<0||!Number.isFinite(m.bedUntil)||m.bedUntil<0||
     m.bedUntil>now+1440||!m.lots||typeof m.lots!=='object'||Array.isArray(m.lots))return false
  return Object.entries(m.lots).every(([id,t])=>{
    const line=lots.get(id)
    return !!line&&!!t&&Object.keys(t).length===2&&Number.isSafeInteger(t.used)&&t.used>=1&&t.used<=line.limit&&
      Number.isSafeInteger(t.at)&&t.at>=0&&t.at<=now
  })
}
function supply(d:Day,id:Merchant,line:Line){
  const old=d.market.lots[id+'/'+line.id],now=Math.floor(d.body.minutes)
  if(!old)return {used:0,at:now}
  const returned=Math.floor((now-old.at)/line.interval)
  return returned>=old.used?{used:0,at:now}:{used:old.used-returned,at:old.at+returned*line.interval}
}
// Five-day buying lists. One offer per shop may pay a premium, limited
// to the first few pieces. A filled order cannot be reset by reopening
// the stall, leaving the district or changing the weather.
const orders:Record<Merchant,[Item,string][]> = {
  store:[['smoked','Portage provisions'],['driedBerries','Winter stores'],['driedHare','Freight crew'],['driedMushrooms','Mill pantry']],
  smith:[['wood','Charcoal for the forge'],['leather','New bellows']],
  fur:[['pelt','Mitten order'],['leather','Saddler’s order'],['fur','A winter hood'],['hide','Tannery shipment']],
  tavern:[['dressed','Fish supper'],['raw','Venison pie'],['mushrooms','Autumn broth'],['hare','Hare stew']]
}
function prices(d:Day,id:Merchant,line:Line,lot:Lot){
  const {kind,item,limit}=line,{env}=d
  const stock=limit-lot.used
  let price=line.price,note='',premium=0
  const flood=d.reach.level>=closedAt
  if(kind!=='service'){
    const cold=['wood','dried','bread','hide','pelt','leather','fur','lining','smoked','driedHare'].includes(item)
    if(cold&&env.winter>.2){
      price+=Math.round(price*env.winter*.32)
      if(price>line.price)note='Winter demand'
    }
    if(kind==='buy'){
      if(flood&&['shot','bread','dried','tinder'].includes(item)){
        price++;note='Freight delayed by high water'
      }
      if(stock<=Math.ceil(limit/3)){
        price+=Math.ceil(price*.18);note='Short supply'
      }
    }else{
      const list=orders[id]
      const [wanted,purpose]=list[Math.floor(d.body.minutes/7200)%list.length]
      if(item===wanted)premium=Math.max(0,Math.ceil(limit/3)-lot.used)
      if(premium){
        price+=Math.ceil(line.price*.25)
        note=purpose+' · '+premium+' at this price'
      }else if(stock<=Math.ceil(limit/3)){
        price=Math.max(1,price-Math.ceil(line.price*.2))
        note='Stores nearly full'
      }
      // Even across seasons a supplier cannot earn coin immediately
      // re-selling the village's own wood or leather.
      if(item==='wood')price=Math.min(price,3)
    }
  }
  if(!stock)note='Next in '+Math.ceil((lot.at+line.interval-d.body.minutes)/60)+' h'
  return {price,note,premium,stock}
}

// Regional handbill and conversations use exactly the live buying prices.
// Distance and hours are checked separately, when the goods change hands.
export function wanted(d:Day,id:Merchant){
  for(const line of catalog[id]){
    if(line.kind!=='sell')continue
    const bid=prices(d,id,line,supply(d,id,line))
    if(bid.premium)return {...bid,name:line.name,item:line.item}
  }
}
function quote(d:Day,id:Merchant,line:Line):Offer{
  const {stores:s,market:m}=d,{item,kind}=line
  const terms=prices(d,id,line,supply(d,id,line))
  const {price,stock,premium}=terms
  let note=terms.note
  const here=d.observer,stand=merchants[id]
  let reason=shut(d,id)
  if(!d.away||!here||Math.hypot(here.x-stand.x,here.z-stand.z)>3)reason='Visit the counter'
  else if(d.body.cause||s.pack.log)reason='Set down your load'
  else if(!stock)reason=kind==='sell'?'Order filled':'Sold out'
  // A stack stops at the next change of price. The player sees and
  // accepts a new quote before another penny or item changes hands.
  const last=Math.ceil(line.limit/3)
  const batch=premium||(stock>last?stock-last:stock)
  let max=batch
  if(kind==='service'){
    max=1
    if(line.id==='bed'&&prepaid(d))reason??='Already paid · Lie down on the left'
    if(line.id.startsWith('repair-')){
      const left=s.durability[item]??100
      note=Math.ceil(left)+'% condition'
      if(!s.pack[item])reason??='Bring your '+items[item].name.toLowerCase()
      else if(left>=100)reason??='Already in good order'
    }
    if(Object.hasOwn(improved,line.id)){
      if(s.quality[line.id as Upgrade])reason??='Already fitted'
      else if(line.id==='temper'&&(!s.pack.axe||!s.pack.hatchet))reason??='Bring your axe and hatchet'
      else if(!s.pack[item])reason??='Bring your '+items[item].name.toLowerCase()
      note='Permanent fitting'
    }
    if(m.purse<price)reason??='Not enough coin'
  }else if(kind==='sell'){
    // An equipped lining must stay on the wearer.
    max=Math.min(batch,s.pack[item]-(s.equipped[item]?1:0))
    if(isPerishable(item)){
      const queue=foodDates(s.pack)[item]
      if(queue.length!==s.pack[item]||queue[0]<=d.body.minutes)max=0
    }
    if(!max)reason??=s.equipped[item]?'Unequip before selling':'None to sell'
  }else{
    max=Math.min(batch,Math.floor(m.purse/price))
    if(!max)reason??='Not enough coin'
    while(max>0&&!s.room(item,max))max--
    if(!max)reason??='Make room in your satchel'
  }
  return {...line,price,note,stock,premium,max:reason?0:max,reason}
}
export function offers(d:Day,id:Merchant){
  return catalog[id].map(line=>quote(d,id,line))
}
export function trade(d:Day,id:Merchant,offer:Offer,n:number){
  const fail=(message:string)=>({ok:false,message})
  const line=catalog[id].find(l=>l.id===offer.id)
  if(!line||!Number.isSafeInteger(n)||n<1)return fail('Invalid order')
  // Requote at the exchange, including any changes during an animation.
  const fresh=quote(d,id,line)
  if(fresh.reason)return fail(fresh.reason)
  if(offer.kind!==fresh.kind||offer.item!==fresh.item||n>fresh.max||fresh.price!==offer.price||offer.stock!==fresh.stock)return fail('Terms changed · Review the order')
  const {stores:s,market:m}=d,{item,kind,price}=fresh
  const balance=m.purse+(kind==='sell'?1:-1)*price*n
  if(!Number.isSafeInteger(balance)||balance<0)return fail('Check your purse')
  const lot=supply(d,id,line)
  if(kind==='service'){
    const body=d.body
    switch(line.id){
      case 'bed': m.bedUntil=body.minutes+1440;break
      case 'stew': body.eat(54,16);body.warmth=Math.min(100,body.warmth+10);break
      case 'cider': body.eat(4,38);break
      case 'ale': body.eat(12,26);break
      case 'warm': break // Thermal effect is integrated while beside the stove.
      case 'wool':case 'straps':case 'temper':
        s.quality[line.id]=true
        maintain(d,item)
        if(line.id==='temper')maintain(d,'hatchet')
        body.insulation=s.insulation
        break
      default:
        if(!line.id.startsWith('repair-')||!maintain(d,item))return fail('Unavailable')
    }
  }else if(isPerishable(item)){
    if(!(kind==='sell'?s.removeFood(item,n):s.addFood(item,n,d.body.minutes)))return fail('Check your provisions')
  }else s.pack[item]+=kind==='sell'?-n:n
  m.purse=balance
  if(stocked(line))m.lots[id+'/'+line.id]={used:lot.used+n,at:lot.at}
  // The kitchen can serve more bowls after a delivery. No overflow
  // credit or permanent stockpile when the pot is already full.
  if(id==='tavern'&&kind==='sell'&&['raw','hare','dressed','mushrooms'].includes(item)){
    const stew=supply(d,id,lots.get('tavern/stew')!)
    if(stew.used>n)m.lots['tavern/stew']={used:stew.used-n,at:stew.at}
    else delete m.lots['tavern/stew']
  }
  if(kind==='service')return {ok:true,message:(line.id==='bed'?'Bed paid · Left of the bar':line.name)+(price?' · '+money(price):'')}
  return {ok:true,message:(kind==='sell'?'Sold ':'Bought ')+fresh.name+' × '+n+' · '+money(price*n)}
}
