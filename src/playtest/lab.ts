import './lab.css'
import {people,presets,seasons,kits,skies,options} from './config'
import {report,type Report} from './report'

const form=document.querySelector('form')!
const output=document.querySelector('output')!
const cancel=document.querySelector<HTMLButtonElement>('#cancel')!
const start=document.querySelector<HTMLButtonElement>('#start')!
const download=document.querySelector<HTMLAnchorElement>('#download')!
const result=document.querySelector('#report')!
const select=(key:string)=>form.elements.namedItem(key) as HTMLSelectElement
for(const [key,list] of Object.entries({persona:['mixed',...people],preset:Object.keys(presets),
  season:Object.keys(seasons),weather:skies,kit:kits})){
  for(const name of list)select(key).add(new Option(name[0].toUpperCase()+name.slice(1),name))
}
function fill(c:ReturnType<typeof options>){
  for(const [key,val] of Object.entries(c))select(key).value=String(val)
}
try{fill(options(Object.fromEntries(new URLSearchParams(location.search))))}
catch{fill(options({}));output.textContent='Invalid trial link. Loaded quick settings.'}
select('preset').onchange=()=>{
  const {days,players,season}=options({preset:select('preset').value})
  select('season').value=season
  select('players').value=String(players)
  select('days').value=String(days)
}
form.onsubmit=e=>{
  e.preventDefault()
  const c=options(Object.fromEntries(new FormData(form)))
  const worker=new Worker(new URL('./worker.ts',import.meta.url),{type:'module'})
  const now=performance.now()
  const data:Report={runs:[],requested:c.players,checks:[],revision:'local simulation',seconds:0}
  for(const field of form.querySelectorAll<HTMLInputElement|HTMLSelectElement>('input,select'))field.disabled=true
  start.disabled=true;cancel.hidden=false;download.hidden=true
  URL.revokeObjectURL(download.href)
  result.replaceChildren()
  output.textContent='Starting '+c.players+' trials…'
  function finish(message:string){
    worker.terminate()
    output.textContent=message
    for(const field of form.querySelectorAll<HTMLInputElement|HTMLSelectElement>('input,select'))field.disabled=false
    start.disabled=false;cancel.hidden=true
    if(!data.runs.length)return
    data.seconds=(performance.now()-now)/1000
    result.innerHTML=report(data)
    download.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
    download.hidden=false
  }
  cancel.onclick=()=>finish('Stopped after '+data.runs.length+' trials.')
  worker.onerror=e=>finish('Trial stopped. '+e.message)
  worker.onmessage=e=>{
    data.runs.push(e.data)
    output.textContent=data.runs.length+' / '+c.players+' · '+e.data.config.persona+' · '+e.data.end
    if(data.runs.length===c.players)finish('Completed all '+c.players+' trials.')
  }
  worker.postMessage(c)
}
