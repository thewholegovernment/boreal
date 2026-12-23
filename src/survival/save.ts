import {newMarket,validMarket} from './market'
import {newChanges,validChanges} from '../changing/history'
import {validConversations} from '../folk/memory'
import {radius,passTerrain} from '../high/land'
import {weatherNames} from '../climate'
import {east,south} from '../survey/land'
import {newReach,postStores} from '../crossing/basin'
import {newExpedition,stations,gameURL} from './expedition'
import {Day} from './day'
import {maxCamps,maxDrops,ringAt,type Camp,type Drop} from './camp'
import {emptyStock,foodDates,foodLife,fishKeys,isFish,items,perishableKeys,type Item,type Stock} from './supplies'
import {validWildlife} from './wildlife'
import {validLine} from './trapline'
import {newWoodland,validWoodland} from './woodland'
import type {Play} from './play'

const key='boreal.survival'+(new URLSearchParams(globalThis.location?.search).has('test')?'.test':'')

// Keep the date and weather inputs. Solar vectors and seasonal lighting are
// derived on restore. Temporary developer overrides never confer immunity.
function snapshot(day:Day,x:number,z:number,yaw:number){
  const {rate,unlimited,invulnerable,...body}=day.body
  const {year,day:date,hour,automatic,weather,intensity,temperature,bearing,wind,
    rain,snowfall,cloud,fog,thunder,ice,snow,wetness}=day.env
  return {
    version:13,market:day.market,changes:day.changes,expedition:day.expedition,position:{region:day.region,inside:day.inside,x,z,yaw},body,stores:{...day.stores},reach:day.reach,
    woodland:day.woodland,conversations:day.conversations,
    camps:day.camps,drops:day.drops,boiled:day.boiled,wildlife:day.wildlife,line:day.line,
    fishing:day.fishing,freshness:[day.stores.pack,...day.storage].map(foodDates),
    environment:{year,day:date,hour,automatic,weather,intensity,temperature,bearing,
      wind,rain,snowfall,cloud,fog,thunder,ice,snow,wetness}
  }
}
type Page=ReturnType<typeof snapshot>
const fresh=()=>snapshot(new Day(),0,1,Math.atan2(.45,1))
const schema=fresh()
const campSchema:Camp={id:0,region:'home',x:0,z:0,yaw:0,bed:false,cover:false,ring:false,
  fire:{fuel:0,intensity:0,embers:0},stock:emptyStock()}
const dropSchema:Drop={id:0,region:'home',x:0,z:0,yaw:0,item:'wood',count:1}
const count=(n:number)=>Number.isSafeInteger(n)&&n>=0
const ratio=(n:number)=>n>=0&&n<=1

// The larder comes after every camp so the old trout queues keep their indices.
function oldStocks({stores,reach,camps}:Page){
  return [stores.pack,stores.chest,reach.fork,reach.landing,...camps.map(c=>c.stock)]
}
function stocksOf(page:Page){return [...oldStocks(page),page.reach.winterPost,page.stores.larder,...page.expedition.camps.map(c=>c.stock)]}
function validDates(page:Page,stocks:Stock[],legacy=false){
  const now=Math.ceil(page.body.minutes)
  const keys=legacy?fishKeys:perishableKeys
  return Array.isArray(page.freshness)&&page.freshness.length===stocks.length&&page.freshness.every((dates,i)=>
    dates&&typeof dates==='object'&&Object.keys(dates).length===keys.length&&keys.every(item=>{
      const queue=dates[item],life=foodLife[item]
      return Array.isArray(queue)&&queue.length===stocks[i][item]&&queue.every((t,j)=>
        (legacy?Number.isSafeInteger(t)&&t>=life&&t<=now+life:
          Number.isFinite(t)&&t>0&&t<=now+life+1e-6)&&(!j||t>=queue[j-1]))
    }))
}

function within(region:Camp['region'],{x,z}:Pick<Camp,'x'|'z'>){
  return region==='crossing'?Math.abs(x)<=east&&Math.abs(z)<=south:
    region==='home'&&Math.max(Math.abs(x),Math.abs(z))<=108
}
// The arrays need their own entry schema even when a new journey is empty.
function placements(shape:Camp|Drop,value:unknown,max:number){
  if(!Array.isArray(value)||value.length>max)return false
  const ids=new Set<number>()
  for(const site of value){
    if(!matches(shape,site)||!count(site.id)||!site.id||ids.has(site.id))return false
    ids.add(site.id)
    if(!within(site.region,site))return false
  }
  return true
}
function matches(model:unknown,value:unknown):boolean{
  if(typeof model==='number')return Number.isFinite(value)
  if(typeof model!=='object')return typeof model===typeof value
  if(model===schema.expedition.camps)return Array.isArray(value)&&
    (!value.length||value.length===stations.length&&value.every((c,i)=>matches(campSchema,c)&&
      c.id===i+1&&c.region==='home'&&c.x===stations[i].x&&c.z===stations[i].z&&c.yaw===0&&
      c.ring&&(!c.cover||c.bed)&&!c.stock.canvas&&!c.stock.bedroll))
  if(model===schema.camps)return placements(campSchema,value,maxCamps)
  if(model===schema.drops)return placements(dropSchema,value,maxDrops)
  if(model===schema.wildlife)return validWildlife(value)
  if(model===schema.freshness)return Array.isArray(value)
  if(!value||typeof value!=='object'||Array.isArray(value)||!model)return false
  // These records depend on elapsed time and other ledgers. Validate below.
  if(model===schema.market||model===schema.line||model===schema.woodland||model===schema.changes||model===schema.conversations)return true
  if(model===schema.fishing)return Object.entries(value).every(([id,pool])=>
    /^[a-z]+(?:-[a-z]+)*$/.test(id)&&id!=='constructor'&&pool&&Object.keys(pool).length===2&&
    count(pool.attempts)&&Array.isArray(pool.returns)&&pool.returns.length<=6&&
    pool.returns.every((t:number)=>Number.isFinite(t)&&t>=0))
  if(model===schema.stores.records)return Object.entries(value).every(([id,n])=>
    /^(trade-(shot|bread|due))$/.test(id)?Number.isSafeInteger(n)&&Number(n)>=0:
    /^(tree|branches|berries|mushrooms)-\d+(-a|-b|-yaw|-side)?$/.test(id)&&Number.isFinite(n))
  return Object.keys(model).length===Object.keys(value).length&&
    Object.entries(model).every(([k,v])=>matches(v,Reflect.get(value,k)))
}
// Add only fields that did not exist in the earlier version. Mixed-version
// pages must fail without overwriting supplies or reseeding a journey.
function introduce<T extends object>(target:T,fields:Partial<T>){
  if(Object.keys(fields).some(k=>Object.hasOwn(target,k)))throw Error('Conflicting save versions')
  Object.assign(target,fields)
}
function decode(raw:string):Page{
  const page=JSON.parse(raw) as Page
  const cabinOnly=page?.version===1
  const beforeFishing=page?.version<=3
  if(page?.version===1||page?.version===2){
    introduce(page,{camps:[],drops:[]})
    introduce(page.stores.pack,{bedroll:0,canvas:0})
    introduce(page.stores.chest,{bedroll:1,canvas:1})
    // V1 serials stay attached to the exact shipped sites (homeHarvests.ts).
    if(page.version===1){
      introduce(page.position,{region:'home'})
      introduce(page,{reach:newReach()})
    }else{
      if(page.position.region==='crossing'&&page.stores.pack.log)throw Error('Invalid trail load')
      introduce(page.reach.fork,{bedroll:0,canvas:0})
      introduce(page.reach.landing,{bedroll:0,canvas:0})
    }
    page.version=3
  }
  if(page?.version===3||page?.version===4){
    const {pack,chest,equipped,durability}=page.stores
    // V1 received new, current-format caches above. Upgrade only old stocks.
    const stocks=oldStocks(page)
    const older=cabinOnly?[pack,chest]:stocks
    if(page.version===3){
      for(const stock of older)
        introduce(stock,{rod:stock===chest?1:0,trout:0,dressed:0,roastTrout:0,smoked:0})
      introduce(equipped,{rod:false})
      introduce(durability,{rod:100})
      introduce(page,{fishing:{}})
    }
    for(const stock of older)
      introduce(stock,{gun:stock===chest?1:0,shot:stock===chest?12:0,hide:0,pelt:0,hare:0,roastHare:0})
    introduce(equipped,{gun:false})
    introduce(durability,{gun:100})
    introduce(page.stores,{loaded:false})
    introduce(page,{wildlife:{}})
    page.version=5
  }
  if(page?.version===5){
    const {pack,chest,equipped}=page.stores
    for(const stock of cabinOnly?[pack,chest]:oldStocks(page)){
      introduce(stock,{snare:stock===chest?2:0,boxTrap:stock===chest?1:0,leather:0,fur:0,lining:0})
    }
    introduce(equipped,{lining:false})
    introduce(page,{line:{sets:[],rack:null}})
    page.version=6
  }
  if(page?.version===6){
    const stocks=oldStocks(page)
    if(beforeFishing?Object.hasOwn(page,'freshness'):!validDates(page,stocks,true))
      throw Error('Inconsistent fishing supplies')
    for(const stock of cabinOnly?[page.stores.pack,page.stores.chest]:stocks)
      introduce(stock,{driedHare:0,driedBerries:0,driedMushrooms:0})
    introduce(page.stores,{larder:emptyStock()})
    // Bound allocations before expanding old, untrusted counts into dates.
    // Preserve old fish ages exactly. Only previously unaged food starts fresh.
    let budget=100000
    const now=Math.ceil(page.body.minutes)
    page.freshness=stocks.map((stock,i)=>{
      for(const k of perishableKeys)
        if(!count(stock[k])||(budget-=stock[k])<0)throw Error('Invalid food count')
      const dates=foodDates(stock)
      for(const k of perishableKeys){
        if(!beforeFishing&&isFish(k))dates[k]=page.freshness[i][k]
        else dates[k].fill(now+foodLife[k])
      }
      return dates
    })
    page.freshness.push(foodDates(page.stores.larder))
    page.version=7
  }
  if(page?.version===7){
    // The earlier ledger knows which branches were taken but not when.
    // Start their wait at migration. Never clear a stump or an unclaimed log.
    introduce(page,{woodland:newWoodland(page.stores.records,page.body.minutes,page)})
    page.version=8
  }
  if(page?.version===8){
    // The v1 migration already created today's High Water. Every other
    // journey gets just the new cache. Keep the larder last after all camps.
    if(!cabinOnly)introduce(page.reach,{winterPost:postStores()})
    page.freshness.splice(-1,0,foodDates(page.reach.winterPost))
    page.version=9
  }
  if(page?.version===9){
    introduce(page,{expedition:newExpedition()})
    page.version=10
  }
  if(page?.version===10){
    introduce(page,{changes:newChanges()})
    page.version=11
  }
  if(page?.version===11){
    introduce(page,{conversations:{}})
    page.version=12
  }
  if(page?.version===12){
    introduce(page,{market:newMarket()})
    introduce(page.stores,{quality:{...schema.stores.quality}})
    page.version=schema.version
  }
  validate(page)
  return page
}

function validate(page:Page){
  if(page?.version!==schema.version||!matches(schema,page))throw Error('Unknown save format')
  const {body:b,stores,environment:e,reach,position:p}=page,{records}=stores
  if(!within(p.region,p)||(p.inside&&(p.region==='crossing'||stores.pack.log))||!ratio(reach.level))throw Error('Invalid region')
  const {camps,drops,expedition:r}=page
  if(Math.abs(r.x)>1000||Math.abs(r.z)>1200||Math.abs(r.heading)!==1||
     !count(r.trips)||!count(r.brush)||r.brush>=2**stations.length||r.walked<0||
     r.started<0||r.started>b.minutes||(!r.camps.length&&(r.out||r.trips||r.brush))||
     (r.out&&(p.region!=='home'||stores.pack.log)))throw Error('Invalid expedition')
  const allCamps=[...camps,...r.camps]
  for(const c of camps){
    if((!c.bed&&!c.ring)||(c.cover&&!c.bed)||c.stock.bedroll||c.stock.canvas||
       (c.ring&&!within(c.region,ringAt(c)))||
       (!c.ring&&(c.fire.fuel||c.fire.intensity||c.fire.embers)))throw Error('Invalid campsite')
  }
  for(const d of drops){
    if(!['wood','branches','log'].includes(d.item)||!count(d.count)||!d.count||
       (d.item==='log'&&d.count!==1))throw Error('Invalid dropped load')
  }
  const stocks=stocksOf(page)
  const total=(id:Item)=>stocks.reduce((sum,s)=>sum+s[id],0)
  const trade=['trade-shot','trade-bread','trade-due']
  if(trade.some(k=>Object.hasOwn(records,k))&&(!trade.every(k=>Object.hasOwn(records,k))||
    records['trade-shot']>12||records['trade-bread']>6||records['trade-due']>Math.ceil(b.minutes)+10080))
    throw Error('Invalid post stock')
  if(Object.values(stores.durability).some(n=>n<0||n>100))throw Error('Invalid equipment condition')
  if(!validMarket(page.market,b.minutes))throw Error('Invalid market ledger')
  if(!validChanges(page.changes,b.minutes,records))throw Error('Invalid wilderness history')
  if(!validConversations(page.conversations,b.minutes))throw Error('Invalid conversation history')
  if(!validWoodland(page.woodland,b.minutes,records))throw Error('Invalid woodland history')
  if(!validLine(page.line,b.minutes,page.wildlife))throw Error('Invalid trapline or hide frame')
  const traps=(kind:'snare'|'boxTrap')=>total(kind)+page.line.sets.filter(t=>t.kind===kind).length
  if(traps('snare')!==2||traps('boxTrap')!==1)throw Error('Inconsistent trap ownership')
  if(total('gun')!==1)throw Error('Inconsistent long gun ownership')
  if(total('rod')!==1)throw Error('Inconsistent rod ownership')
  if(!validDates(page,stocks)||(Object.keys(stores.larder) as Item[]).some(k=>stores.larder[k]&&items[k].category!=='Food'))
    throw Error('Inconsistent provisions')
  if(total('bedroll')+allCamps.filter(c=>c.bed).length!==1||
     total('canvas')+allCamps.filter(c=>c.cover).length!==1)throw Error('Inconsistent camp gear')
  for(const [id,n] of Object.entries(records)){
    if(!/^tree-\d+$/.test(id))continue
    if(!count(n)||n>4||n>0&&!Number.isFinite(records[id+'-yaw'])||n>=3&&Math.abs(records[id+'-side'])!==1)
      throw Error('Invalid timber record')
  }
  for(const id of Object.keys(stores.equipped) as Item[]){
    if((id!=='lining'&&total(id)>1)||stores.equipped[id]&&!stores.pack[id])
      throw Error('Inconsistent tool ownership')
  }
  if(!count(e.day)||e.day<1||e.day>365||!count(e.year)||e.hour<0||e.hour>=24||
    !Object.hasOwn(weatherNames,e.weather)||![e.cloud,e.fog,e.rain,e.snowfall,e.wind,e.ice,e.snow,e.wetness].every(ratio)||
    !stocks.every(s=>Object.values(s).every(count))||!count(stores.pile)||!count(stores.water)||
    stores.water>3||stores.pack.log>1||stocks.slice(1).some(s=>s.log)||b.cause||b.health<=0||b.minutes<0||
    ![b.health,b.thirst,b.hunger,b.fatigue,b.warmth,b.stamina,b.wetness].every(n=>ratio(n/100))||
    ![b.camp,b.hearth,reach.fire,...allCamps.map(c=>c.fire)].every(f=>f.fuel>=0&&ratio(f.intensity)&&ratio(f.embers)))
    throw Error('Invalid save data')
}

export type Journal=ReturnType<typeof journal>
export function journal(day:Day, play?:Play){
  // Only one renderer owns the save. During the walk we keep the original
  // cabin coordinates untouched and use a second transform for trail feet.
  let home:Page['position']|undefined
  let active=false,age=0,error='',raw:string|null=null
  const unavailable='Storage unavailable. This journey cannot be saved.'
  try{raw=localStorage.getItem(key)}catch{error=unavailable}

  function save(){
    // A death or a title-screen preview must never overwrite a live save.
    if(!active||day.body.cause||day.body.health<=0)return false
    age=0
    const root=play?.root
    const page=root?snapshot(day,root.position.x,root.position.z,root.rotation.y):
      snapshot(day,home!.x,home!.z,home!.yaw)
    if(home)page.position=home
    try{validate(page)}catch{
      error='Could not save this journey. Your last save is intact.'
      return false
    }
    try{
      if(localStorage.getItem(key)!==raw){
        error='Another tab changed this save. Reload to continue.'
        return false
      }
      const next=JSON.stringify(page)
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
    Object.assign(day.woodland,page.woodland)
    day.changes=page.changes
    day.market=page.market
    day.conversations=page.conversations
    day.sampleAir()
    day.expedition=page.expedition
    day.boiled=page.boiled
    Object.assign(day.reach,page.reach)
    day.camps.splice(0,day.camps.length,...page.camps)
    day.drops.splice(0,day.drops.length,...page.drops)
    day.fishing=page.fishing
    day.wildlife=page.wildlife
    day.line=page.line
    stocksOf(page).forEach((stock,i)=>Object.assign(foodDates(stock),page.freshness[i]))
    day.spoiled=stores.expire(day.storage,body.minutes)
    day.nearCamp=undefined
    day.sheltered=day.inBedroll=false
    day.ridge=day.windbreak=day.wading=0
    day.fireDistance=Infinity
    const pos=page.position
    if(play){
      play.wild.restore()
      play.relocate(pos.inside,pos,pos.yaw,pos.region)
    }else home=pos
    age=0
    active=true
    error=''
  }
  function begin(){
    if(!play)return false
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
    if(!play&&!page.expedition.out)return false
    if(play&&page.expedition.out){
      active=false
      location.replace(gameURL('expedition'))
      return true
    }
    const p=page.position
    // Resolve the destination before touching the current journey.
    if(play&&p.region==='crossing'){
      // On a cold start the stream still belongs to the title screen.
      // Validate against the same deterministic terrain without requiring
      // its resident mesh or the previous player's ford retreat direction.
      const open=radius(p.x,p.z)>=120?passTerrain(p.x,p.z,page.reach.level,p)
        :play.crossing().passable(p.x,p.z,page.reach.level,true)
      if(!open)Object.assign(p,{x:-25,z:3,yaw:Math.PI/2})
    }else if(play&&!(p.inside?play.room:play.nav).open(p.x,p.z)){
      Object.assign(p,p.inside?play.room.spawn:{x:0,z:1})
    }
    const version=JSON.parse(raw).version
    if(version!==schema.version){
      try{
        if(localStorage.getItem(key)!==raw){error='Another tab changed this save. Reload to continue.';return false}
        localStorage.setItem(key+'.v'+version,raw)
        const next=JSON.stringify(page)
        localStorage.setItem(key,next)
        raw=next
      }catch{error='Could not upgrade your journey. Free some storage and try again.';return false}
    }
    load(page)
    return true
  }
  function tick(dt:number){
    if(active&&(age+=dt)>=15)save()
  }
  if(play)play.events.changed=save
  window.addEventListener('pagehide',save)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save()})
  return {save,begin,resume,tick,
    get pending(){return raw!==null},
    get error(){return error},
    get description(){
      if(!raw)return ''
      try{
        const {position,body,environment,expedition}=decode(raw)
        const minutes=Math.floor(environment.hour*60)
        const time=[Math.floor(minutes/60),minutes%60].map(n=>String(n).padStart(2,'0')).join(':')
        return 'Day '+(1+Math.floor((480+body.minutes)/1440))+' · '+time+' · '+(expedition.out?'Expedition':position.inside?'Cabin':position.region==='crossing'?'High Water':'Woodland')
      }catch{return 'Unreadable save'}
    },
    inspect(){
      if(!raw)return error||'No saved journey'
      try{return JSON.stringify(decode(raw),null,2)}catch{return 'Unreadable save'}
    }
  }
}
