import type {Day} from '../survival/day'
import {plan,stops,type Plan} from '../high/roads'
import {radius,walkHeight} from '../high/land'
import {floodsAt} from '../crossing/land'
import {icon} from './icons'
import {plate,shows} from './atlasInk'
import './atlas.css'

const pages=[
  ['River basin','Select a name. Red marks the walk. Return home via Portage.'],
  ['North country','Take a rod to the lake. Leave daylight for the heights and return through Birch Vale.'],
  ['South country','Wet ground slows the river road. The freight road through Fir Cathedral stays dry.'],
  ['Alderwick','The landing lies behind the store. Look for the crescent on the inn above the green.']
]

// Sample the climb once on selection. The clock advances on the same
// stride at either playback speed. Allow for a burden and current condition,
// but a worsening storm, fatigue or a ford can still change the arrival.
function estimate(path:Plan,day:Day){
  let cost=path.distance
  for(let i=1;i<path.line.length;i++){
    const [x,z]=path.line[i-1],[u,v]=path.line[i]
    if(radius(x,z)<120)continue
    const d=Math.hypot(u-x,v-z)
    if(!d)continue
    const n=Math.ceil(d/3),step=d/n
    let h=walkHeight(x,z)
    for(let k=1;k<=n;k++){
      const y=walkHeight(x+(u-x)*k/n,z+(v-z)*k/n)
      cost+=Math.hypot(step,y-h)*(1+.49*Math.max(0,y-h)/step)-step
      h=y
    }
  }
  const rate=2.25*day.stores.slow*day.body.speedFactor*(day.stores.pack.log?.85:1)
  return Math.max(1,Math.round(cost*(day.env.speed||.45)/rate))
}

export function atlas(sheet:HTMLElement,day:Day,rose:string,sketch:()=>void,back:()=>void,close:()=>void){
  const travelling=day.away&&!day.expedition.out
  const flood=day.reach.level>=floodsAt
  const [x,z]=travelling&&day.observer?[day.observer.x,day.observer.z]:stops.Portage
  const names=Object.keys(stops).sort((a,b)=>stops[a][1]-stops[b][1])
  let destination=z>750?'Portage':'Alderwick'
  let page=0,via:string|undefined

  sheet.className='river-chart atlas'
  sheet.innerHTML=`<div class="chart-map"></div>
    <div class="chart-edge">
      <h2>High Water</h2>
      <div class="atlas-page"><button data-prev aria-label="Previous region">${icon('left')}</button>
        <h3></h3><button data-next aria-label="Next region">${icon('right')}</button></div>
      <p class="atlas-note"></p>
      <div class="atlas-journey">
        <button class="atlas-destination" aria-label="Choose destination" aria-expanded="false">${icon('trail')}<span></span><i>▾</i></button>
        <div class="atlas-way"><button data-direct>Shortest</button><button data-freight>Freight road</button></div>
        <div class="atlas-distance" aria-live="polite"></div>
        ${travelling?`<div class="atlas-walk"><button data-pace="1">Walk 1×</button><button data-pace="3">Walk 3×</button></div>`
        :'<p>Take the ochre trail east from home to begin.</p>'}
      </div>
      <button data-local>Portage sketches</button>
    </div>
    <button class="chart-close" aria-label="Close map">${icon('close')}</button>`
  const button=(q:string)=>sheet.querySelector<HTMLButtonElement>(q)!
  const index=button('.atlas-destination'),edge=sheet.querySelector<HTMLElement>('.chart-edge')!
  const map=sheet.querySelector<HTMLElement>('.chart-map')!
  const pace=sheet.querySelectorAll<HTMLButtonElement>('[data-pace]')
  const summary=sheet.querySelector<HTMLElement>('.atlas-distance')!
  const label=index.querySelector('span')!
  const way=sheet.querySelector<HTMLElement>('.atlas-way')!
  const direct=button('[data-direct]'),freight=button('[data-freight]')
  direct.onclick=()=>{via=undefined;preview()}
  freight.onclick=()=>{via='Fir Cathedral';preview()}
  let drawing:ReturnType<typeof plate>
  function preview(){
    label.textContent=destination
    index.setAttribute('aria-label','Choose destination · '+destination)
    const options=(destination==='Alderwick'&&z<775)||(destination==='Portage'&&z>435)
    way.hidden=!options
    if(!options)via=undefined
    direct.setAttribute('aria-pressed',String(!via))
    freight.setAttribute('aria-pressed',String(!!via))
    const path=plan(x,z,destination,day.reach.level,via)
    const warning=flood&&page!==3?'Fords flooded. Use a bridge at Slate Falls, the portage or Sawyers’ Bridge.':''
    sheet.querySelector('.atlas-note')!.textContent=warning||pages[page][1]
    const arrived=path&&path.distance<3
    for(const b of pace)b.disabled=!path||arrived||day.inside
    drawing.select(destination,path?.line)
    if(!path)summary.textContent='Walk to within 5 m of a trail to follow it.'
    else if(!travelling&&arrived)summary.textContent='Starting point in High Water'
    else if(arrived)summary.textContent='You have arrived'
    else if(travelling&&day.inside)summary.textContent='Step outside to follow a trail.'
    else{
      const metres=Math.round(path.distance)
      const minutes=estimate(path,day)
      const duration=(minutes>=60?Math.floor(minutes/60)+' h ':'')+minutes%60+' min'
      const late=travelling&&(day.env.hour<day.env.sunrise||day.env.hour+minutes/60>=day.env.sunset)
      const note=late?'Partly after dark':via?'Via Fir Cathedral':travelling?'Steer to leave the trail':'From the portage'
      summary.innerHTML=`${metres.toLocaleString('en-US')} m · about ${duration}<em class="${late?'flood':''}">${note}</em>`
    }
  }
  function turn(delta:number){
    page=(page+delta+pages.length)%pages.length
    if(!shows(page,destination))destination=page===1?'Slate Falls':'Alderwick'
    sheet.querySelector('h3')!.textContent=pages[page][0]
    drawing=plate(map,page,rose,day.camps,flood,name=>{destination=name;preview()})
    preview()
  }
  // A separate index keeps every stop accessible even in the crowded portage.
  index.onclick=()=>{
    const list=document.createElement('div')
    list.className='atlas-index'
    list.innerHTML='<h3>Destinations</h3><div></div><button>Cancel</button>'
    const panel=list.querySelector('div')!
    const dismiss=()=>{
      list.remove()
      edge.inert=false
      map.inert=false
      index.setAttribute('aria-expanded','false')
      index.focus({preventScroll:true})
    }
    list.querySelector('button')!.onclick=dismiss
    names.forEach(name=>{
      const b=document.createElement('button')
      b.textContent=name
      b.setAttribute('aria-pressed',String(name===destination))
      b.onclick=()=>{
        destination=name
        dismiss()
        if(!shows(page,name))turn((shows(1,name)?1:2)-page)
        else preview()
      }
      panel.append(b)
    })
    edge.after(list)
    edge.inert=true
    map.inert=true
    index.setAttribute('aria-expanded','true')
    panel.querySelector<HTMLButtonElement>('[aria-pressed=true]')!.focus()
  }
  for(const b of pace)b.onclick=()=>{
    close()
    const detail={destination,pace:Number(b.dataset.pace),...(via?{via}:{})}
    window.dispatchEvent(new CustomEvent('walk-high',{detail}))
  }
  button('[data-local]').onclick=sketch
  button('[data-prev]').onclick=()=>{if(!edge.inert)turn(-1)}
  button('[data-next]').onclick=()=>{if(!edge.inert)turn(1)}
  button('.chart-close').onclick=back
  turn(0)
}
