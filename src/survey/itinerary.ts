import {smooth} from '../climate'
import {height,path} from './land'
import {stations,trailhead,hollow} from '../survival/expedition'
import {stockReport} from '../survival/larder'
import {assessJourney} from '../survival/journey'
import type {Day} from '../survival/day'

export const ends=[trailhead,...stations]
const miles=new Float64Array(2001),eastward=miles.slice(),westward=miles.slice()
const heights=miles.slice()
const ix=(x:number)=>Math.round(x)+1000
// Integrate the actual sloping tread once. Compare loaded walking time to
// daylight and forecast needs without advancing any real clocks or stores.
function measure(){
  if(miles[2000])return
  let z=0,y=0
  for(let i=0;i<=2000;i++){
    const x=i-1000,v=path(x),h=height(x,v)
    if(i){
      const d=Math.hypot(1,v-z),length=Math.hypot(d,h-y),cost=length/(h<0?.68:1)
      miles[i]=miles[i-1]+length
      eastward[i]=eastward[i-1]+cost*(1+.49*Math.max(0,h-y)/d)
      westward[i]=westward[i-1]+cost*(1+.49*Math.max(0,y-h)/d)
    }
    heights[i]=h
    z=v;y=h
  }
}
export function section(from:number,to:number){
  measure()
  return Math.round(Math.abs(miles[ix(to)]-miles[ix(from)]))
}
export function hours(day:Day,from:number,to:number){
  measure()
  const costs=to>from?eastward:westward
  return Math.abs(costs[ix(to)]-costs[ix(from)])*.45/(60*2.25*day.stores.slow*day.body.speedFactor)
}
export const ridge=(y:number)=>smooth(50,92,y)
export function hazards(day:Day,from:number,to:number,depart=false){
  const time=hours(day,from,to)
  const {env,stores,body}=day,p=stores.pack,risks:string[]=[]
  const forecast=assessJourney(day,Math.ceil(time*60),t=>ridge(heights[ix(from+(to-from)*t)]))
  if(env.hour<env.sunrise||time>env.daylightRemaining)risks.push('Walking in darkness')
  if(forecast.risks.includes('warmth')||env.temperature<0||body.warmth<35)risks.push('Cold exposure')
  if(forecast.risks.includes('thirst')||!p.canteen||!day.water)risks.push('Dehydration')
  if(forecast.risks.includes('hunger')||!stockReport(day,p).ready)risks.push('Hunger')
  if(forecast.risks.includes('fatigue')||body.fatigue>85)risks.push('Exhaustion')
  if(depart){
    if(!p.bedroll)risks.push('No bedroll')
    if(!p.canvas)risks.push('No rain cover')
    if(!p.steel||!p.branches||!p.tinder||!p.wood)risks.push('Incomplete fire kit')
  }
  return risks
}
export function profile(x:number){
  measure()
  const u=(i:number)=>8+i*.172,v=(i:number)=>73-heights[i]*.55
  const line=Array.from({length:401},(_,n)=>u(5*n).toFixed(1)+','+v(5*n).toFixed(1)).join(' ')
  return `<svg class="trace" viewBox="0 0 360 103" role="img" aria-label="Trail elevation and position">
    <defs><pattern id="hatch" patternUnits="userSpaceOnUse" width="4" height="6"><path d="M0 6L4 0" stroke-width=".7"/></pattern></defs>
    <path opacity=".45" d="M8 73H352M8 46H352M8 18H352" stroke-dasharray="2 4" stroke-width=".8"/>
    <polygon points="8,74 ${line} 352,74" fill="url(#hatch)" opacity=".55"/>
    <polyline points="${line}"/>
    ${ends.map(({x},i)=>`<circle cx="${u(ix(x))}" cy="${v(ix(x))}" r="3" fill="#f7dfab"/><text y="92" x="${u(ix(x))}" text-anchor="${i===0?'start':i===ends.length-1?'end':'middle'}">${['West','Cinder','Ford','Granite','Hollow'][i]}</text>`).join('')}
    <path transform="translate(${u(ix(x))},${v(ix(x))})" d="M0 -6l-5 -10h10Z" fill="#9f3e17" stroke="none"/>
  </svg>`
}
export const terminus=stations[hollow].x
