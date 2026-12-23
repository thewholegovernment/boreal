import type {Day} from './day'

// Customer's footing in the carpenter's world coordinates. Shared with
// the counter geometry, contextual actions and the headless player.
export const merchants={
  store:{name:'Moss General Store',keeper:'Gideon Moss',x:369.38,z:976.84,hours:'8 am – 6 pm',shifts:[[8,18]]},
  smith:{name:'Bell’s Forge',keeper:'Hector Bell',x:338.33,z:985.1,hours:'7 am – noon · 2 – 6 pm',shifts:[[7,12],[14,18]]},
  fur:{name:'Vale’s Fur Stall',keeper:'Nell Vale',x:378,z:987.05,hours:'9 am – 5 pm',shifts:[[9,17]]},
  tavern:{name:'The Moon Tavern',keeper:'Mara Vale',x:356.52,z:969.48,hours:'6 am – 10 pm',shifts:[[6,22]]}
} as const
export type Merchant=keyof typeof merchants
export const isMerchant=(id:string):id is Merchant=>Object.hasOwn(merchants,id)
export const forgeClosed=(air:Pick<Day['air'],'rain'|'snowfall'|'wind'>)=>Math.max(air.rain,air.snowfall,air.wind)>.65
export function shut(day:Day,id:Merchant){
  const {hour}=day.air
  if(id==='smith'&&forgeClosed(day.air))return 'Forge closed in foul weather · Hector is at the Moon'
  if(!merchants[id].shifts.some(([start,stop])=>hour>=start&&hour<stop))
    return 'Closed · '+merchants[id].hours
}
export const isOpen=(day:Day,id:Merchant)=>!shut(day,id)
