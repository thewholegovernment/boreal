import {weatherNames} from '../climate'
import {Day} from './day'
import type {Item} from './supplies'
import type {Play} from './play'

const key='boreal.survival'+(new URLSearchParams(globalThis.location?.search).has('test')?'.test':'')

// Keep the date and weather inputs. Solar vectors and seasonal lighting are
// derived on restore. Temporary developer overrides never confer immunity.
function snapshot(day:Day,x:number,z:number,yaw:number){
  const {rate,unlimited,invulnerable,...body}=day.body
  const {year,day:date,hour,automatic,weather,intensity,temperature,bearing,wind,
    rain,snowfall,cloud,fog,thunder,ice,snow,wetness}=day.env
  return {
    version:1,position:{inside:day.inside,x,z,yaw},body,stores:{...day.stores},
    boiled:day.boiled,
    environment:{year,day:date,hour,automatic,weather,intensity,temperature,bearing,
      wind,rain,snowfall,cloud,fog,thunder,ice,snow,wetness}
  }
}
type Page=ReturnType<typeof snapshot>
const fresh=()=>snapshot(new Day(),0,1,Math.atan2(.45,1))
const schema=fresh()
const count=(n:number)=>Number.isSafeInteger(n)&&n>=0
const ratio=(n:number)=>n>=0&&n<=1

// Validate before changing any live object. The only variable-length map is
// the harvest ledger. Preserve both felling coordinates with its stage.
function matches(model:unknown,value:unknown):boolean{
  if(typeof model==='number')return Number.isFinite(value)
  if(typeof model!=='object')return typeof model===typeof value
  if(!value||typeof value!=='object'||Array.isArray(value)||!model)return false
  if(model===schema.stores.records)return Object.entries(value).every(([id,n])=>
    /^(tree|branches|berries|mushrooms)-\d+(-a|-b|-yaw|-side)?$/.test(id)&&Number.isFinite(n))
  return Object.keys(model).length===Object.keys(value).length&&
    Object.entries(model).every(([k,v])=>matches(v,Reflect.get(value,k)))
}
function decode(raw:string):Page{
  const page=JSON.parse(raw) as Page
  if(page?.version!==1||!matches(schema,page))throw Error('Unknown save format')
  const {body:b,stores,environment:e}=page,{records}=stores
  for(const [id,n] of Object.entries(records)){
    if(!/^tree-\d+$/.test(id))continue
    if(!count(n)||n>4||n>0&&!Number.isFinite(records[id+'-yaw'])||n>=3&&Math.abs(records[id+'-side'])!==1)
      throw Error('Invalid timber record')
  }
  for(const id of Object.keys(stores.equipped) as Item[]){
    if(stores.pack[id]+stores.chest[id]>1||stores.equipped[id]&&!stores.pack[id])
      throw Error('Inconsistent tool ownership')
  }
  if(!count(e.day)||e.day<1||e.day>365||!count(e.year)||e.hour<0||e.hour>=24||
    !Object.hasOwn(weatherNames,e.weather)||![e.cloud,e.fog,e.rain,e.snowfall,e.wind,e.ice,e.snow,e.wetness].every(ratio)||
    ![...Object.values(stores.pack),...Object.values(stores.chest),stores.pile,stores.water].every(count)||
    stores.water>3||stores.pack.log>1||stores.chest.log||b.cause||b.health<=0||b.minutes<0||
    ![b.health,b.thirst,b.hunger,b.fatigue,b.warmth,b.stamina,b.wetness].every(n=>ratio(n/100))||
    ![b.camp,b.hearth].every(f=>f.fuel>=0&&ratio(f.intensity)&&ratio(f.embers)))
    throw Error('Invalid save data')
  return page
}

export type Journal=ReturnType<typeof journal>
export function journal(day:Day, play:Play){
  let active=false,age=0,error='',raw:string|null=null
  const unavailable='Storage unavailable. This journey cannot be saved.'
  try{raw=localStorage.getItem(key)}catch{error=unavailable}

  function save(){
    // A death or a title-screen preview must never overwrite a live save.
    if(!active||day.body.cause||day.body.health<=0)return false
    age=0
    const {position,rotation}=play.root
    try{
      if(localStorage.getItem(key)!==raw){
        error='Another tab changed this save. Reload to continue.'
        return false
      }
      const next=JSON.stringify(snapshot(day,position.x,position.z,rotation.y))
      localStorage.setItem(key,next)
      raw=next
      error=''
      return true
    }catch{error=unavailable;return false}
  }
  function load(page:Page){
    // relocate emits changed. Hold autosaves until all references agree.
    active=false
    const defaults=new Day()
    const {body,stores,env}=day
    Object.assign(body,defaults.body,page.body)
    Object.assign(env,defaults.env,page.environment)
    env.advance(0)
    // Site renderers retain the original ledger object through new games.
    const records=stores.records
    for(const id of Object.keys(records))delete records[id]
    Object.assign(records,page.stores.records)
    Object.assign(stores,page.stores,{records})
    day.boiled=page.boiled
    play.wild.restore()
    const pos=page.position
    play.relocate(pos.inside,pos,pos.yaw)
    age=0
    active=true
    error=''
  }
  function begin(){
    if(raw){
      try{localStorage.setItem(key+'.previous',raw)}catch{error=unavailable}
    }
    load(fresh())
    return save()
  }
  function resume(){
    if(!raw)return false
    let page:Page
    try{page=decode(raw)}catch{
      error='This save is unreadable or from a different version.'
      return false
    }
    const {inside,x,z}=page.position
    if(!(inside?play.room:play.nav).open(x,z)){
      error='The saved position is inaccessible.'
      return false
    }
    load(page)
    return true
  }
  function tick(dt:number){
    if(active&&(age+=dt)>=15)save()
  }
  play.events.changed=save
  window.addEventListener('pagehide',save)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save()})
  return {save,begin,resume,tick,
    get pending(){return raw!==null},
    get error(){return error},
    get description(){
      if(!raw)return ''
      try{
        const {position,body,environment}=decode(raw)
        const minutes=Math.floor(environment.hour*60)
        const time=[Math.floor(minutes/60),minutes%60].map(n=>String(n).padStart(2,'0')).join(':')
        return 'Day '+(1+Math.floor((480+body.minutes)/1440))+' · '+time+' · '+(position.inside?'Cabin':'Woodland')
      }catch{return 'Unreadable save'}
    },
    inspect(){
      if(!raw)return error||'No saved journey'
      try{return JSON.stringify(decode(raw),null,2)}catch{return 'Unreadable save'}
    }
  }
}
