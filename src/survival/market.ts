// One ledger per journey. Stock and buying orders are finite. Looking at
// a price never advances the supply clock or modifies a player's inventory.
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
export const catalog:Record<Merchant,Line[]>={
  store:[
    ...shelf('buy',[['bread',4,14],['dried',7,9],['shot',3,16],['wood',4,16],['tinder',2,8],['branches',2,10]]),
    ...shelf('sell',[['smoked',5,8],['driedHare',4,8],['driedBerries',3,10],['driedMushrooms',4,8],['hide',9,3],['pelt',3,6],['wood',1,12]])
  ],
  fur:[
    ...shelf('sell',[['hide',14,6],['pelt',5,12],['leather',22,5],['fur',9,10],['lining',38,2]]),
    ...shelf('buy',[['leather',39,3],['fur',18,5]])
  ],
  smith:[
    ...shelf('buy',[['shot',2,24]]),
    ...shelf('sell',[['wood',2,12],['leather',17,4]])
  ],
  tavern:[
    ...shelf('sell',[['raw',4,10],['hare',3,12],['dressed',4,10],['smoked',6,6],['berries',1,12],['mushrooms',2,9],['wood',2,14]])
  ]
}
export function validMarket(m:Market,now:number){
  if(!m||typeof m!=='object'||Object.keys(m).length!==3||
     !Number.isSafeInteger(m.purse)||m.purse<0||!Number.isFinite(m.bedUntil)||m.bedUntil<0||
     m.bedUntil>now+1440||!m.lots||typeof m.lots!=='object'||Array.isArray(m.lots))return false
  return Object.entries(m.lots).every(([id,t])=>{
    const line=Object.entries(catalog).flatMap(([shop,goods])=>goods.filter(g=>shop+'/'+g.id===id))[0]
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
function quote(d:Day,id:Merchant,line:Line):Offer{
  const {stores:s,market:m,env}=d,{item,kind}=line
  const lot=supply(d,id,line),stock=line.limit-lot.used
  const cold=env.winter
  const seasonal=['wood','dried','bread','hide','pelt','leather','fur','lining','smoked','driedHare'].includes(item)
  const price=Math.max(1,Math.round(line.price*(1+(seasonal?.32*cold:0))))
  const note=stock===0?'More in '+Math.ceil((lot.at+line.interval-d.body.minutes)/60)+' h':
    price>line.price?'Winter demand':undefined
  const here=d.observer,stand=merchants[id]
  let reason=shut(d,id)
  if(!d.away||!here||Math.hypot(here.x-stand.x,here.z-stand.z)>3)reason='Visit the counter'
  else if(d.body.cause||s.pack.log)reason='Set down your load'
  else if(!stock)reason=kind==='sell'?'Order filled':'Sold out'
  let max=stock
  if(kind==='sell'){
    // An equipped lining must stay on the wearer.
    max=Math.min(stock,s.pack[item]-(s.equipped[item]?1:0))
    if(isPerishable(item)){
      const queue=foodDates(s.pack)[item]
      if(queue.length!==s.pack[item]||queue[0]<=d.body.minutes)max=0
    }
    if(!max)reason??=s.equipped[item]?'Unequip before selling':'None to sell'
  }else{
    max=Math.min(stock,Math.floor(m.purse/price))
    if(!max)reason??='Not enough coin'
    while(max>0&&!s.room(item,max))max--
    if(!max)reason??='Make room in your satchel'
  }
  return {...line,price,note,stock,max:reason?0:max,reason}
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
  if(n>fresh.max||fresh.price!==offer.price||offer.stock!==fresh.stock)return fail('Terms changed · Review the order')
  const {stores:s,market:m}=d,{item,kind,price}=fresh
  const balance=m.purse+(kind==='sell'?1:-1)*price*n
  if(!Number.isSafeInteger(balance)||balance<0)return fail('Check your purse')
  const lot=supply(d,id,line)
  if(isPerishable(item)){
    if(!(kind==='sell'?s.removeFood(item,n):s.addFood(item,n,d.body.minutes)))return fail('Check your provisions')
  }else s.pack[item]+=kind==='sell'?-n:n
  m.purse=balance
  m.lots[id+'/'+line.id]={used:lot.used+n,at:lot.at}
  return {ok:true,message:(kind==='sell'?'Sold ':'Bought ')+fresh.name+' × '+n+' · '+money(price*n)}
}
