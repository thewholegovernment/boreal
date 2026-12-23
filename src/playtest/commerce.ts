// A trip with a real pack and purse. Provisioning happens at the cabin.
// Quotes, purchases and services happen at the corresponding counter.
import type {Day} from '../survival/day'
import type {Item} from '../survival/supplies'
import type {Position} from '../survival/sites'
import {isOpen,merchants,offers,prepaid,takeBed,trade,type Merchant,type Offer} from '../survival/market'
import type {Upgrade} from '../survival/gear'
import {stops} from '../high/roads'
import {add,type Result} from './record'

export interface Quote {
  minute:number
  merchant:Merchant
  id:string
  kind:Offer['kind']
  name:string
  premium?:number
  requested:number
  filled:number
  stock:number
  price:number
  purse:number
  note?:string
  refused?:string
}

interface Actions {
  enter():void
  walk(point:Position):void
  flag(kind:string,message:string):void
  sleep(minutes:number):boolean
}

const cargo=['pelt','hide','leather','fur'] as const
const square={x:stops.Alderwick[0],z:stops.Alderwick[1]}
const routes:Record<Merchant,[number,number][]>={
  tavern:[[354,976],[354,974],[354,969.48]],
  fur:[[359,985],[369,989],[378,990]],
  smith:[[349,992],[339,987]],
  store:[[359,985],[365,987.4],[368,984],[368.5,980]]
}

export function circuit(day:Day,log:Result,{enter,walk,flag,sleep}:Actions){
  const {stores:s,market,body:b,env}=day,{pack:p,chest}=s
  const nearby=()=>{
    const pos=day.observer
    return !!pos&&Math.hypot(pos.x-square.x,pos.z-square.z)<135&&isOpen(day,'tavern')&&env.hour<21
  }
  let spareShot=0
  const food=()=>p.bread+p.dried+p.cooked+p.roastHare+p.roastTrout+p.smoked+p.driedHare
  const cargoUnits=()=>cargo.reduce((n,k)=>n+p[k]+chest[k],0)
  const ready=()=>cargoUnits()>=3&&food()>=1&&b.thirst<52&&b.hunger<49&&
    b.warmth>62&&day.air.temperature> -14&&env.hour>=env.sunrise&&env.hour<11&&day.air.weather!=='blizzard'

  // Take only what fits and remember the powder left at home.
  // Never fetch from the chest while in High Water.
  function pack(){
    enter()
    const take=(item:Item,n:number)=>{
      for(let i=0;i<n&&chest[item]&&s.room(item);i++)s.transfer(item,1,false)
    }
    spareShot=chest.shot
    if(p.gun)s.transfer('gun',1,true)
    if(p.rod)s.transfer('rod',1,true)
    for(const item of ['tinder','branches'] as const)take(item,(day.air.temperature<4?4:2)-p[item])
    take('wood',(day.air.temperature<4?7:2)-p.wood)
    take('bread',2-food())
    for(const item of cargo)take(item,6-p[item])
    day.advance(7/env.speed,'idle')
    return !b.cause&&cargo.some(k=>p[k])
  }

  function counter(id:Merchant,serve:()=>void){
    if(b.cause)return
    if(!isOpen(day,id)){add(log.counts,'closed.'+id);return}
    for(const [x,z] of routes[id])walk({x,z})
    walk(merchants[id])
    day.sheltered=id==='store'||id==='tavern'
    serve()
    day.sheltered=false
    for(const [x,z] of [...routes[id]].reverse())walk({x,z})
    walk(square)
  }

  function order(merchant:Merchant,id:string,quantity=1){
    let left=quantity
    while(left>0&&!b.cause){
      // Confirm the next price after each tier. Only the last order
      // includes goods the merchant cannot take or the player cannot buy.
      const o=offers(day,merchant).find(row=>row.id===id)
      if(!o)break
      const requested=o.max>0&&o.max<o.stock?Math.min(left,o.max):left
      const n=Math.min(requested,o.max)
      if(!exchange(merchant,o,requested,n))break
      left-=n
      if(n===o.stock)break
    }
    return left<quantity
  }

  function exchange(merchant:Merchant,o:Offer,requested:number,n:number){
    const {id}=o,before=market.purse,stock=p[o.item]
    const sale=o.kind==='sell',result=n>0?trade(day,merchant,o,n):undefined
    const filled=result?.ok?n:0,delta=(sale?1:-1)*filled
    if(market.purse!==before+delta*o.price||market.purse<0||
      (o.kind!=='service'&&p[o.item]!==stock-delta))flag('order','Inventory or coin mismatch at '+merchant+' for '+id)
    log.quotes.push({minute:Math.floor(b.minutes),merchant,id,kind:o.kind,name:o.name,premium:o.premium,requested,filled,
      stock:o.stock,price:o.price,purse:market.purse,note:o.note,refused:filled?undefined:o.reason??result?.message})
    if(!filled)return false
    if(sale&&o.premium)add(log.counts,'premium sales',filled)
    add(log.counts,'market.'+merchant+'.'+id,filled)
    add(log.counts,sale?'earned':'spent',filled*o.price)
    if(id==='warm'){
      walk({x:354,z:970})
      walk({x:349.52,z:970.32})
      day.sheltered=true
      day.advance(4,'warm',30)
      walk({x:354,z:970})
      walk(merchants.tavern)
      day.sheltered=true
    }else day.advance((o.kind==='service'?10:3)/env.speed,'idle')
    return true
  }
  function outfit(merchant:'smith'|'fur'){
    // Each profile saves for a different improvement. Always keep
    // enough coin for a meal, a drink and a night's lodging.
    const first:Upgrade=env.winter>.3||log.config.persona==='Cautious'?'wool':
      ['Hunter','Homesteader'].includes(log.config.persona)?'temper':'straps'
    const wish:Upgrade[]=[first,'wool','straps','temper']
    const wanted=wish.find(id=>!s.quality[id])
    const rows=offers(day,merchant)
    const fitting=rows.find(o=>o.id===wanted)
    if(fitting&&market.purse>=fitting.price+16&&order(merchant,fitting.id))add(log.counts,'fittings')
    const worn=rows.find(o=>o.id.startsWith('repair-')&&p[o.item]&&(s.durability[o.item]??100)<76)
    if(worn&&market.purse>=worn.price+16&&order(merchant,worn.id))add(log.counts,'paid repairs')
  }
  function shops(){
    counter('fur',()=>{
      for(const k of cargo)order('fur','sell-'+k,p[k])
      outfit('fur')
    })
    // Leave some money for supper and the return. Check the store if
    // the forge is closed by the weather or cannot fill the whole order.
    const charges=()=>Math.min(6-p.shot-spareShot,Math.floor((market.purse-10)/3))
    counter('smith',()=>{
      order('smith','buy-shot',charges())
      outfit('smith')
    })
    counter('store',()=>{
      for(const k of ['pelt','hide'] as const)order('store','sell-'+k,p[k])
      order('store','buy-bread',3-food())
      order('store','buy-shot',charges())
      order('store','buy-tinder',2-p.tinder)
      order('store','buy-wood',2-p.wood)
    })
  }
  function tavern(){
    counter('tavern',()=>{
      for(const k of ['berries','mushrooms','raw','hare'] as const)
        if(food()>=2)order('tavern','sell-'+k,p[k])
      if(b.thirst>24){
        const drink=b.thirst<32&&b.hunger>15?'ale':'cider'
        if(order('tavern',drink))add(log.calories,drink,drink==='ale'?12:4)
      }
      if(b.hunger>22&&order('tavern','stew'))add(log.calories,'stew',54)
      if(b.warmth<60||b.wetness>25)order('tavern','warm')
      if((env.hour>=16||b.fatigue>60)&&!b.danger&&(prepaid(day)||order('tavern','bed'))){
        walk({x:354,z:968.3})
        walk({x:350.6,z:968.3})
        day.sheltered=true
        if(!b.danger&&takeBed(day,true)&&sleep(Math.min(480,Math.max(60,day.morning))))add(log.counts,'inn nights')
        walk({x:354,z:968.3})
      }
    })
  }

  function visit(){
    // A traveller who arrives after hours may pay for the night and
    // wait for the stall to open. The clock and exposure never skip ahead.
    const first=isOpen(day,'fur')
    if(first)shops()
    tavern()
    if(!first&&!b.cause){
      if(env.hour<9&&env.hour>=4&&b.hunger<56&&b.thirst<60&&b.warmth>50){
        walk({x:354,z:970})
        day.sheltered=true
        day.advance(4,'rest',Math.ceil((9-env.hour)*60))
        walk(square)
      }
      shops()
    }
    add(log.counts,'market visits')
  }
  return {ready,pack,visit,nearby}
}
