import type {Choice} from './activities'
import type {Day} from './day'
import {campTime,maxCamps,maxDrops,distance,nextId,offset,ringAt,type Camp,type Drop} from './camp'
import {dry,type Ground,type Pitch} from './pitch'
import type {Site,Stand} from './sites'
import {items} from './supplies'

const full='Make room in your satchel'
const busy='Free your hands first'
const cached=(c:Camp)=>Object.values(c.stock).some(n=>n>0)
const lit=(c:Camp)=>c.fire.fuel>0||c.fire.embers>0

export function campSites(day:Day){
  const sites:Site[]=[]
  for(const c of day.camps){
    if(c.region!==day.region)continue
    const base={camp:c,x:c.x,z:c.z}
    if(c.bed)sites.push({...base,id:'blanket-'+c.id,kind:'bed',stand:{x:c.x,z:c.z,yaw:c.yaw+Math.PI/2}})
    if(c.ring)sites.push({...base,...ringAt(c),id:'ring-'+c.id,kind:'fire',
      stand:{...offset(c,0,.83),yaw:c.yaw}})
  }
  for(const d of day.drops){
    if(d.region!==day.region)continue
    sites.push({id:'drop-'+d.id,x:d.x,z:d.z,kind:'bundle',drop:d,
      stand:{...offset(d,0,-.48),yaw:d.yaw}})
  }
  return sites
}

function work(day:Day,id:string,name:string,minutes:number,effect:()=>string,reason?:string):Choice{
  return {id,name:name+' · '+minutes+' min',minutes,clip:'camp-lash',work:'labor',timed:true,
    repeats:minutes>10?2:1,speed:1.25,effect,reason:reason||day.body.danger||(!day.body.canWork?'Catch your breath':undefined)}
}

export function makePitch(day:Day,{camp:c}:Pitch){
  const {pack}=day.stores
  const need=()=>day.camps.length>=maxCamps?'Clear an old fire ring first':pack.log?busy:
    c.bed&&!pack.bedroll?'Bring your bedroll':c.cover&&!pack.canvas?'Bring your canvas':undefined
  return work(day,'pitch',c.cover?'Pitch shelter':c.bed?'Unroll bedding':'Lay fire ring',campTime(c.bed,c.cover),()=>{
    if(need()||day.camps.some(other=>other.id===c.id))return 'Choose a new site'
    if(c.bed)pack.bedroll--
    if(c.cover)pack.canvas--
    day.camps.push(c)
    return c.bed?'Camp made · Tend the fire or rest':'Stones laid · Add tinder and kindling'
  },need())
}

export function campChoices(day:Day,c:Camp):Choice[]{
  const {stores:s}=day,{pack}=s
  const choices:Choice[]=[]
  const mass=(c.bed?s.amount('bedroll'):0)+(c.cover?s.amount('canvas'):0)
  const clear=()=>{
    if(c.bed)pack.bedroll++
    if(c.cover)pack.canvas++
    c.cover=c.bed=false
  }
  if(c.bed){
    if(c.cover)choices.push(work(day,'strike','Take down canvas',5,()=>{
      if(!c.cover||!s.room('canvas'))return full
      pack.canvas++;c.cover=false
      return 'Canvas folded'
    },s.room('canvas')?undefined:full))
    else choices.push(work(day,'cover','Raise canvas',10,()=>{
      if(!pack.canvas||c.cover)return 'Bring your canvas'
      pack.canvas--;c.cover=true
      return 'Sheltered from rain'
    },!pack.canvas?'Bring your canvas':undefined))
    if(c.ring&&(cached(c)||lit(c)))choices.push(work(day,'roll','Take bedding · Leave ring',5,()=>{
      if(!s.fits(mass))return full
      clear()
      return 'Bedding packed · Ring and cache left behind'
    },!s.fits(mass)?full:undefined))
  }
  const reason=()=>lit(c)?'Put out the fire and embers':cached(c)?'Empty the camp cache':!s.fits(mass)?full:undefined
  choices.push(work(day,'pack',c.bed?'Pack up camp':'Clear fire ring',c.cover?9:c.bed?5:2,()=>{
    const i=day.camps.indexOf(c)
    if(i<0||reason())return reason()||'Camp already packed'
    clear()
    day.camps.splice(i,1)
    return 'Camp cleared'
  },reason()))
  return choices
}

// Reserve the place where the load actually touches down. Rotating in
// place lets the woodsman use the clear side of a tree or steep bank.
export function putDown(day:Day,ground:Ground,pos:Stand,item:Drop['item'],count:number){
  const {pack}=day.stores
  if(day.inside||!Number.isSafeInteger(count)||count<1||pack[item]<count||day.drops.length>=maxDrops)return
  if(pack.log&&item!=='log')return
  for(let i=0;i<16;i++){
    const yaw=pos.yaw+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/8
    const stand={x:pos.x,z:pos.z,yaw}
    const d:Drop={...offset(stand,0,.48),yaw,id:nextId(day.drops),region:day.region,item,count}
    const y=ground.height(d.x,d.z)
    const span=item==='log'?.74:.35
    if(![-span,0,span].every(side=>{
      const p=offset(d,side,0)
      return ground.open(p.x,p.z)&&dry(day.away,p.x,p.z)&&Math.abs(ground.height(p.x,p.z)-y)<.26
    }))continue
    if(day.drops.some(other=>other.region===d.region&&distance(other,d)<.77))continue
    if(day.camps.some(c=>c.region===d.region&&(distance(ringAt(c),d)<.95||c.bed&&distance(c,d)<1.32)))continue
    const site:Site={id:'set-down',kind:'haul',x:d.x,z:d.z,stand}
    const choice:Choice={id:'drop',name:'Set down '+items[item].name.toLowerCase(),
      clip:item==='log'?'lower-log':item==='wood'?'lower-wood':'lower-sticks',cue:'Release',effect(){
        if(pack[item]<count||day.drops.length>=maxDrops)return 'Load unavailable'
        pack[item]-=count
        day.drops.push(d)
        return 'Set down '+items[item].name.toLowerCase()+' × '+count
      }}
    return {choice,site}
  }
}

// A field cut trades time for access to firewood without the block. It
// yields the same mass. Never add supplies until the final hatchet strike.
export function fieldCut(day:Day,remove:()=>void|boolean):Choice{
  const {stores:s}=day,{pack}=s
  const reason=()=>!pack.hatchet?'Bring a hatchet':!s.fits(s.amount('log'))?full:undefined
  return {...work(day,'hew','Cut firewood here',14,()=>{
    if(reason())return reason()!
    if(remove()===false)return 'Log unavailable'
    pack.wood+=7;pack.branches++;pack.tinder++
    return 'Seven billets, kindling and tinder'
  },reason()),clip:'trim',height:.264,speed:1.07,repeats:4,cue:'wood-impact'}
}

export function takeLoad(day:Day,d:Drop):Choice[]{
  const {stores:s}=day
  const {item,count}=d
  const take=(n:number):Choice=>({
    id:n===count?'retrieve':'one',name:n===count?'Pick up '+items[item].name.toLowerCase()+(n>1?' × '+n:''):'Take one',
    reason:!s.room(item,n)?full:undefined,clip:item==='log'?'lift-log':item==='branches'?'pick-branches':'lift-wood',
    cue:item==='log'?'Lift off':item==='branches'?'Lift fork':'Take',
    effect(){
      const i=day.drops.indexOf(d)
      if(i<0||n>d.count||!s.room(item,n))return full
      s.pack[item]+=n;d.count-=n
      if(!d.count)day.drops.splice(i,1)
      return 'Picked up '+items[item].name.toLowerCase()+' × '+n
    }
  })
  const choices=[take(count)]
  if(count>1)choices.push(take(1))
  if(item==='log')choices.push(fieldCut(day,()=>{
    const i=day.drops.indexOf(d)
    if(i>=0)day.drops.splice(i,1)
    return i>=0
  }))
  return choices
}
