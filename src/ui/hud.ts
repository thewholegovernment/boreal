import type {Day} from '../survival/day'
import {weatherNames,type Weather} from '../climate'
import {$} from '../input'
import {icon} from './icons'
import './hud.css'

const meters=['health','hunger','thirst','warmth','fatigue','stamina'] as const
const skies:Record<Weather,string>={
  clear:'sun',partly:'cloud',overcast:'cloud',rain:'rain',downpour:'rain',storm:'storm',
  mist:'mist',fog:'mist',flurries:'snow',snowfall:'snow',blizzard:'snow'
}
const season=(d:number)=>d<60||d>=335?'Winter':d<152?'Spring':d<244?'Summer':'Autumn'
const time=(minutes:number)=>(Math.floor(minutes/60)%12||12)+':'+String(minutes%60).padStart(2,'0')

function dial(name:typeof meters[number]){
  return `<span class="meter ${name}">
    <svg class="dial" viewBox="-25 -25 50 50" aria-hidden="true">
      <circle class="track" r="20.3"/>
      <circle class="level" r="20.3" pathLength="100" stroke-dasharray="100" transform="rotate(-90)"/>
      <path class="bezel" d="M-23.7 0h2m43.4 0h2M0-23.7v2M0 21.7v2"/>
    </svg>${icon(name)}
  </span>`
}

// Every hour occupies 7.5 degrees. The luminous portion of the arc grows
// in summer and recedes in winter, leaving both dark intervals visible.
const hourAngle=(h:number)=>(h-12)*7.5
const ticks=Array.from({length:25},(_,i)=>
  `<path transform="rotate(${hourAngle(i)} 48 49)" d="M48 4v${i%6===0?5:i%3===0?3:1.8}"/>`
).join('')
const almanac=`<svg class="solar" viewBox="0 0 96 58" aria-hidden="true">
  <path class="sky" d="M7 49a41 41 0 0 1 82 0Z"/>
  <path class="hours" d="M7 49a41 41 0 0 1 82 0" pathLength="24"/>
  <path class="light" d="M7 49a41 41 0 0 1 82 0" pathLength="24"/>
  <g class="ticks">${ticks}</g>
  <path class="ridge" d="M1 49h94M10 47l11-7 4 2 7-3 8 6 7-2 7 2 6-3 3 1 9-5 3 2 3-1 10 8m-67-7-3 5m12-4-3 5m45-8 4 7M43 52h10"/>
  <g class="marker">
    <circle cx="48" cy="8" r="5.4"/>
    <path d="M48 0v2m0 12v2m-8-8h2m12 0h2m-14-6 2 2m8 8 2 2m-12 0 2-2m8-8 2-2"/>
  </g>
</svg><span class="forecast"></span>`

export function hud(day:Day,open:(screen:'status'|'satchel')=>void){
  const el=document.createElement('div')
  el.id='hud'
  el.innerHTML=`
    <button id="conditionDials" aria-label="View condition" title="View condition">
      ${meters.map(dial).join('')}
    </button>
    <button id="dayDial" aria-label="Weather and daylight">
      <span class="skyDial">${almanac}</span>
      <span class="almanac">
        <span class="season"></span>
        <span class="dialTime"><time></time> <span class="meridiem"></span></span>
      </span>
    </button>
    <button id="satchelBtn" title="Satchel" aria-label="Open satchel">${icon('satchel')}</button>`
  document.querySelector('main')!.append(el)
  $('conditionDials').onclick=$('dayDial').onclick=()=>open('status')
  $('satchelBtn').onclick=()=>open('satchel')
  $('menu').innerHTML=icon('menu')
  $('run').innerHTML=icon('run')
  $('stick').insertAdjacentHTML('beforeend',`<svg class="compass" viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="44" stroke-dasharray="1 4.5"/>
    ${[0,90,180,270].map(a=>`<path transform="rotate(${a} 50 50)" d="M50 0l4 11-4-2-4 2Z"/>`).join('')}
    </svg>`)
  const {body}=day
  const dials=meters.map(name=>{
    const meter=el.querySelector<HTMLElement>('.meter.'+name)!
    const level=meter.querySelector('.level')!
    let last=-1
    return ()=>{
      const value=body[name]
      // Every dial drains toward danger, even the needs which rise with time.
      const percent=Math.round(name==='stamina'?100*value/body.maxStamina:
        name==='health'||name==='warmth'?value:100-value)
      if(percent===last)return
      last=percent
      level.setAttribute('stroke-dashoffset',String(100-percent))
      if(name==='stamina')meter.classList.toggle('full',percent===100)
      meter.classList.toggle('low',percent<=35)
      meter.classList.toggle('critical',percent<=15)
    }
  })
  const calendar=el.querySelector('.season')!,timeFace=el.querySelector('time')!
  const ampm=el.querySelector('.meridiem')!,forecast=el.querySelector('.forecast')!
  const daylight=el.querySelector('.light')!,marker=el.querySelector('.marker')!
  let lastTime=-1,lastDay=-1,lastCount=-1,lastSky='',lastDaylight=false
  return function update(){
    const env=day.air
    for(const dial of dials)dial()
    const minutes=Math.floor(env.hour*60)%1440,daytime=env.hour>=env.sunrise&&env.hour<env.sunset
    if(lastDay===env.day&&lastCount===day.days&&minutes===lastTime&&lastSky===env.weather&&daytime===lastDaylight)return
    if(lastDay!==env.day||lastCount!==day.days){
      lastDay=env.day
      lastCount=day.days
      calendar.textContent=season(env.day)+' · Day '+day.days
      daylight.setAttribute('stroke-dasharray','0 '+env.sunrise+' '+env.dayLength+' 24')
    }
    if(lastSky!==env.weather||daytime!==lastDaylight){
      const orb=daytime?'sun':'moon'
      lastDaylight=daytime
      lastSky=env.weather
      forecast.innerHTML=(env.weather==='partly'?'<span class="behindCloud">'+icon(orb)+'</span>':'')+
        icon(env.weather==='clear'?orb:skies[env.weather])
    }
    marker.classList.toggle('night',!daytime)
    marker.setAttribute('transform','rotate('+hourAngle(env.hour)+' 48 49)')
    lastTime=minutes
    timeFace.textContent=time(minutes)
    ampm.textContent=minutes<720?'am':'pm'
    const weather=weatherNames[env.weather]
    const label=calendar.textContent+' · '+time(minutes)+' '+ampm.textContent+' · '+weather
    $('dayDial').title=label
    $('dayDial').setAttribute('aria-label',label)
  }
}
