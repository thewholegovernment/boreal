import type {Environment} from './environment'
import {weatherNames,type Weather} from './climate'
import {presets,applyPreset} from './presets'
import {$,field} from './input'

const two=(n:number)=>String(n).padStart(2,'0')
const clock=(minutes:number)=>two(Math.floor(minutes/60))+':'+two(minutes%60)
const seasons=['Spring','Summer','Autumn','Winter']
const starts=[60,152,244,335,425]
const lengths=[31,28,31,30,31,30,31,31,30,31,30,31]
const select=(id:string)=>$<HTMLSelectElement>(id)

export function environmentUI(e:Environment){
  const hour=field('hour'),time=$('clockTime'),speed=select('speed')
  const light=$('light'),icon=light.querySelector('use')!
  const panel=$('panel'),tools=$('tools'),climate=$<HTMLDetailsElement>('climate')
  const automatic=field('automatic'),season=select('season'),date=field('date')
  const weather=select('weather'),preset=select('preset')
  for(const [k,p] of Object.entries(presets))preset.add(new Option(p.label,k))
  seasons.forEach((s,i)=>season.add(new Option(s,String(i))))
  for(const [k,name] of Object.entries(weatherNames))weather.add(new Option(name,k))
  const displays:(()=>void)[]=[]
  function slider(id:string,title:string,get:()=>number,set:(x:number)=>void,min=0,max=100,unit='%'){
    const row=document.createElement('label'),input=document.createElement('input'),output=document.createElement('output')
    row.className='variable'
    Object.assign(input,{id,type:'range',min,max,step:1})
    input.setAttribute('aria-label',title)
    row.append(title,input,output)
    $(id==='progress'?'calendar':'sliders').append(row)
    input.oninput=()=>{set(input.valueAsNumber);refresh(true)}
    displays.push(()=>{
      const value=Math.round(get())
      if(input.valueAsNumber!==value&&!input.matches(':active'))input.valueAsNumber=value
      const text=value+unit
      if(output.textContent!==text){output.textContent=text;input.setAttribute('aria-valuetext',text)}
    })
  }
  const offset=()=>e.day<60?e.day+365:e.day
  const index=()=>starts.findIndex(x=>x>offset())-1
  function changeDate(day:number){
    e.automatic=true;e.seek((day-1)%365+1);refresh(true)
  }
  slider('progress','Progress',()=>{
    const i=index()
    return (offset()-starts[i])*100/(starts[i+1]-starts[i]-1)
  },x=>{
    const i=index()
    changeDate(starts[i]+Math.round((starts[i+1]-starts[i]-1)*x/100))
  })
  type Variable='temperature'|'wind'|'bearing'|'snow'|'ice'|'wetness'|'fog'
  function adjust(id:Variable,name:string,scale=100,min=0,max=100,unit='%'){
    slider(id,name,()=>e[id]*scale,x=>{e.automatic=false;e[id]=x/scale;e.advance(0)},min,max,unit)
  }
  adjust('temperature','Air temp.',1,-40,40,'°C')
  slider('intensity','Intensity',()=>e.intensity*100,x=>{
    const {wind,fog}=e
    e.setWeather(e.weather,x/100)
    e.wind=wind;e.fog=fog;e.advance(0)
  })
  adjust('wind','Wind',22,0,22,' m/s')
  adjust('bearing','Toward',1,0,360,'°')
  adjust('snow','Snow')
  adjust('ice','Ice')
  adjust('wetness','Wetness')
  adjust('fog','Fog')
  let previousDark:boolean|undefined,previousMinute=-1,lastUpdate=-Infinity
  function refresh(force=false){
    const dark=e.dusk>.48
    if(dark!==previousDark){
      previousDark=dark
      icon.setAttribute('href',dark?'#moon':'#sun')
      light.title=dark?'Switch to afternoon':'Switch to dusk'
      light.setAttribute('aria-label',light.title)
    }
    if(panel.hidden||tools.hidden)return
    const now=performance.now()
    if(!force&&now-lastUpdate<100)return
    lastUpdate=now
    speed.value=String(e.speed)
    automatic.checked=e.automatic
    const minute=hour.matches(':active')?hour.valueAsNumber:Math.floor(e.hour*60+1e-8)%1440
    if(minute!==previousMinute){
      previousMinute=minute
      time.textContent=clock(minute)
      hour.setAttribute('aria-valuetext',time.textContent)
      hour.valueAsNumber=minute
    }
    if(!climate.open)return
    season.value=String(index())
    weather.value=e.weather
    let month=0,day=e.day
    while(day>lengths[month])day-=lengths[month++]
    if(document.activeElement!==date)date.value=e.year+'-'+two(month+1)+'-'+two(day)
    const times='Sunrise '+clock(Math.round(e.sunrise*60))+' · Sunset '+clock(Math.round(e.sunset*60))
    if($('sunTimes').textContent!==times)$('sunTimes').textContent=times
    for(const display of displays)display()
  }
  preset.onchange=()=>{
    if(preset.value)applyPreset(e,preset.value)
    preset.value='';refresh(true)
  }
  automatic.onchange=()=>{e.automatic=automatic.checked;e.advance(0);refresh(true)}
  weather.onchange=()=>{e.setWeather(weather.value as Weather);refresh(true)}
  date.onchange=()=>{
    if(!date.value||!date.validity.valid)return
    const [year,month,day]=date.value.split('-').map(Number)
    e.year=year
    changeDate(lengths.slice(0,month-1).reduce((a,b)=>a+b,0)+Math.min(day,lengths[month-1]))
  }
  season.onchange=()=>changeDate(starts[Number(season.value)]+45)
  light.onclick=()=>{e.toggleLight();refresh(true)}
  hour.oninput=()=>{e.setHour(hour.valueAsNumber/60);refresh(true)}
  speed.onchange=()=>{e.speed=Number(speed.value);refresh(true)}
  $('dev').addEventListener('click',()=>refresh(true))
  climate.ontoggle=()=>refresh(true)
  refresh()
  return refresh
}
