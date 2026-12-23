import type {Trial} from './config'
import type {Quote} from './commerce'
import type {Day} from '../survival/day'
import {foodDates,perishableKeys,type Stock} from '../survival/supplies'

type Counts=Record<string,number>
export function add(dict:Counts,key:string,n=1){dict[key]=(dict[key]??0)+n}
const round=(x:number)=>Math.round(x*10)/10
function sample(d:Day){
  const {body:b,air:e,observer:p}=d
  return {minute:round(b.minutes),date:e.day,year:e.year,hour:round(e.hour),weather:e.weather,
    temp:round(e.temperature),region:d.region,x:round(p?.x??0),z:round(p?.z??0),health:round(b.health),
    warmth:round(b.warmth),hunger:round(b.hunger),thirst:round(b.thirst),fatigue:round(b.fatigue),
    stamina:round(b.stamina),wet:round(b.wetness),fuel:round(d.fire.fuel),kg:round(d.stores.weight),
    coins:d.market.purse,shelter:d.inside?'cabin':d.nearCamp?'camp':d.sheltered?'under cover':'outdoors',hearth:round(b.hearth.fuel),
    water:d.water,wood:d.stores.pack.wood,tinder:d.stores.pack.tinder,sticks:d.stores.pack.branches,
    storedWood:d.stores.chest.wood+d.stores.pile,lining:!!d.stores.equipped.lining}
}
type Entry=ReturnType<typeof sample>&{choice:string,reason:string,outcome:string}
export type Finding={kind:string,detail:string,frame:ReturnType<typeof sample>,trace:Entry[],pack:Stock}
function result(config:Trial,opening:number){
  return {config,opening,quotes:[] as Quote[],minutes:0,metres:0,furthest:0,minHealth:100,end:'completed',
    counts:{} as Counts,time:{} as Counts,calories:{} as Counts,cells:{} as Counts,
    findings:[] as Finding[],last:[] as Entry[],timeline:[] as Entry[]}
}
export type Result=ReturnType<typeof result>
export function recorder(d:Day,c:Trial){
  const log=result(c,d.market.purse)
  let next=0,lastAt=0
  function flag(kind:string,detail:string){
    add(log.counts,'flag.'+kind)
    if(log.findings.some(f=>f.kind===kind)||log.findings.length>=8)return
    log.findings.push({kind,detail,frame:sample(d),trace:log.last.slice(),pack:{...d.stores.pack}})
  }
  function visit(){
    const {x,z}=d.observer!,unit=d.away?50:5
    add(log.cells,[d.region,Math.floor(x/unit),Math.floor(z/unit)].join(','))
    if(!d.away)log.furthest=Math.max(log.furthest,round(Math.hypot(x+4,z)))
  }
  function event(choice:string,reason:string,outcome='ok'){
    const frame=sample(d)
    const entry={...frame,choice,reason,outcome}
    log.last.push(entry)
    if(log.last.length>18)log.last.shift()
    if(frame.minute>=next||d.body.cause){log.timeline.push(entry);next=frame.minute+360}
    add(log.counts,choice)
    add(log.time,choice,frame.minute-lastAt)
    if(frame.minute<lastAt||Object.values(frame).some(v=>typeof v==='number'&&!Number.isFinite(v)))
      flag('clock or transform','Nonfinite state or time went backwards')
    lastAt=log.minutes=frame.minute
    log.minHealth=Math.min(log.minHealth,frame.health)
    if(!Number.isSafeInteger(frame.coins)||frame.coins<0||frame.coins!==log.opening+(log.counts.earned??0)-(log.counts.spent??0))
      flag('purse','Balance disagrees with the ledger')
    if(c.preset==='wilderness'&&(d.away||log.quotes.length||d.stores.records['trade-due']||d.market.bedUntil||
       Object.keys(d.market.lots).length||Object.values(d.stores.quality).some(Boolean)))
      flag('independence','Wilderness player relied on settlement or barter')
    if(frame.kg>d.stores.capacity+.1&&!d.stores.pack.log)flag('overload','Pack exceeds capacity')
    if(Object.values(d.stores.pack).some(n=>!Number.isSafeInteger(n)||n<0))flag('inventory','Invalid stack')
    for(const store of ['pack','chest','larder'] as const){
      const stock=d.stores[store],dates=foodDates(stock)
      for(const key of perishableKeys)if(stock[key]!==dates[key].length)
        flag('food ledger',store+' '+key+' count differs from expiration queue')
    }
    if(log.last.length===18&&log.last.every(e=>e.choice===choice&&e.x===frame.x&&e.z===frame.z))
      flag('repetition','Same decision 18 times without moving. Check policy and availability.')
    if(d.body.cause){log.end=d.body.cause;flag('death',log.end)}
    visit()
  }
  return {log,event,flag,visit}
}
