import type {Day} from './day'
import {food,foodDates,foodLife,perishableKeys,type Food,type Perishable,type Stock} from './supplies'

// A day's food for the journal represents light activity and a night's
// rest. Only portions the player can eat now count towards that estimate.
export const dailyRation=65
const dry=new Set<Perishable>(['dried','driedHare','smoked','driedBerries','driedMushrooms'])

function degrees(day:Day,stock:Stock){
  const {stores,body,env,upstream,reach}=day
  if(stock===stores.pack)return day.inside?body.indoorTemp:day.air.temperature
  if(stock===stores.chest)return body.indoorTemp
  // Cool air through the back wall, some heat from the cabin.
  if(stock===stores.larder)return env.temperature*.7+body.indoorTemp*.3-3
  if(stock===reach.fork||stock===reach.landing||stock===reach.winterPost)return upstream.temperature
  return day.camps.find(c=>c.stock===stock)?.region==='crossing'?upstream.temperature:env.temperature
}

// Food loses one minute of shelf life per minute in mild weather. Even a
// frozen cache ages slowly. Dry stores are less sensitive to temperature.
function rate(temp:number,shelved:boolean,item:Perishable){
  const heat=Math.min(1,Math.max(0,(temp-20)/14))
  const cold=Math.min(1,Math.max(0,(5-temp)/15))
  if(dry.has(item)){
    const shelter=shelved?(item==='smoked'?.12:.3):1
    return shelter*(1+.22*heat-.15*cold)
  }
  return (shelved?.4:1)*(1+1.1*heat-.86*cold)
}

export function lifeLeft(day:Day,stock:Stock,item:Perishable){
  const first=foodDates(stock)[item][0]
  if(!first)return 0
  const ageing=rate(degrees(day,stock),stock===day.stores.larder,item)
  return Math.max(0,Math.ceil((first-Math.floor(day.body.minutes))/ageing))
}

export function stockReport(day:Day,stock:Stock){
  let ready=stock.bread,raw=0,stable=stock.bread,nutrition=stock.bread*food.bread.nutrition
  let soon:{item:Perishable,minutes:number}|undefined
  for(const item of perishableKeys){
    const count=stock[item]
    if(!count)continue
    if(Object.hasOwn(food,item)){
      ready+=count
      nutrition+=food[item as Food].nutrition*count
    }else raw+=count
    if(dry.has(item))stable+=count
    const minutes=lifeLeft(day,stock,item)
    if(!soon||minutes<soon.minutes)soon={item,minutes}
  }
  return {ready,raw,days:nutrition/dailyRation,dry:stable,soon}
}

// Shift the sorted dates by only the difference from ordinary ageing.
// Dates stay in ordinary minutes across transfers. Moving a portion to
// a cooler shelf changes only how quickly it will age from now on.
function temper(day:Day,stock:Stock,now:number){
  const temp=degrees(day,stock),shelved=stock===day.stores.larder
  if(!shelved&&temp>=5&&temp<=20)return
  const dates=foodDates(stock)
  for(const key of perishableKeys){
    if(!stock[key])continue
    const shift=1-rate(temp,shelved,key)
    const queue=dates[key]
    for(let i=0;i<queue.length;i++){
      queue[i]=Math.min(now+foodLife[key],Math.round((queue[i]+shift)*1e5)/1e5)
    }
  }
}

export function tendFood(day:Day,now:number){
  const {stores}=day,storage=day.storage
  temper(day,stores.pack,now)
  for(const stock of storage)temper(day,stock,now)
  day.spoiled+=stores.expire(storage,now)
}
