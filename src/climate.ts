// Forecast samples are six hours apart. Interpolate physical quantities
// between samples so weather changes do not switch whole effects on and off.
export function smooth(a:number,b:number,x:number){
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
  return t*t*(3-2*t)
}
export const clamp=(x:number)=>Math.max(0,Math.min(1,x))
export const mix=(a:number,b:number,k:number)=>a+(b-a)*k
export const weatherNames={
  clear:'Clear',partly:'Partly cloudy',overcast:'Overcast',
  rain:'Light rain',downpour:'Heavy rain',storm:'Thunderstorm',
  mist:'Light mist',fog:'Dense fog',flurries:'Light snow',snowfall:'Heavy snow',blizzard:'Blizzard'
}
export type Weather=keyof typeof weatherNames
// cloud, fog, wind, rain, snow, thunder
const profiles:Record<Weather,number[]>={
  clear:[.03,0,.12,0,0,0],partly:[.42,.03,.22,0,0,0],overcast:[.92,.18,.32,0,0,0],
  rain:[.8,.19,.22,.36,0,0],downpour:[.97,.35,.55,.93,0,0],storm:[1,.44,.84,1,0,1],
  mist:[.47,.49,.09,0,0,0],fog:[.81,1,.04,0,0,0],
  flurries:[.68,.21,.25,0,.36,0],snowfall:[.92,.49,.45,0,.96,0],blizzard:[1,.88,1,0,1,0]
}
export function conditions(type:Weather,intensity:number){
  const [cloud,fog,wind,rain,snow,thunder]=profiles[type]
  return {cloud:cloud*intensity,fog:fog*intensity,wind:wind*intensity,rain:rain*intensity,
    snowfall:snow*intensity,thunder:thunder*intensity}
}
function hash(i:number){
  const x=Math.sin(i*12.9898+5.43)*43758.5453
  return x-Math.floor(x)
}
function front(index:number){
  index=(index+1460)%1460
  const date=index/4+1
  const temperature=3-16.7*Math.cos((date-20)*Math.PI*2/365)
    +4*Math.sin(index*.37)-2.8*Math.sin(index*.113)
  const damp=smooth(0,11,temperature)*(1-smooth(11,20,temperature))
  const chance=hash(index),precip=.22+.19*damp
  let type:Weather
  if(chance<precip){
    type=temperature<1?(chance<.021?'blizzard':chance<.085?'snowfall':'flurries'):
      chance<.042&&temperature>14?'storm':chance<.099?'downpour':'rain'
  }else if(chance<precip+.08+.12*damp&&index%4<2)type=chance<precip+.043?'fog':'mist'
  else type=chance<.54?'overcast':chance<.75?'partly':'clear'
  // The arrival afternoon is fair, with unbroken light at the cabin.
  if(index===922||index===923)type='clear'
  const intensity=.77+.23*hash(index+441)
  return {type,intensity,temperature, ...conditions(type,intensity)}
}
const fronts=Array.from({length:1460},(_,i)=>front(i))
export function forecast(date:number){
  const t=(date-1)*4,index=Math.floor(t)%1460
  const a=fronts[index],b=fronts[(index+1)%1460],f=smooth(.12,.94,t%1)
  const weather=f<.5?a.type:b.type
  const cloud=mix(a.cloud,b.cloud,f)
  const temperature=mix(a.temperature,b.temperature,f)+Math.cos(2*Math.PI*(date-.62))*(5-3*cloud)
  const total=mix(a.rain+a.snowfall,b.rain+b.snowfall,f)
  const rain=total*smooth(-.7,2,temperature)
  return {weather,temperature,cloud,rain,snowfall:total-rain,
    intensity:mix(a.intensity,b.intensity,f),thunder:mix(a.thunder,b.thunder,f),
    fog:mix(a.fog,b.fog,f),wind:mix(a.wind,b.wind,f),
    bearing:78+63*Math.sin(t*.16)+39*Math.sin(t*.412)}
}

// Approximate annual reserves used when seeking directly to a calendar date.
export function groundNormals(date:number){
  const snow=smooth(302,349,date)+1-smooth(71,122,date)
  const ice=smooth(311,362,date)+1-smooth(78,121,date)
  const wetness=.08+.72*smooth(63,101,date)*(1-smooth(108,148,date))+.19*smooth(236,293,date)*(1-smooth(307,332,date))
  return {snow,ice,wetness}
}
