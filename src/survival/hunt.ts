import {impact,wildlifeCall} from '../sound'
import type {Request} from '../animation/types'
import type {Day} from './day'
import type {Choice} from './activities'
import {distance,offset} from './camp'
import type {Site,Stand,Position} from './sites'
import {route,advanceAnimal,alarm,type Route,type Animal,type Passable,type Track} from './wildlife'
import {ranges} from './ranges'

const {atan2,min,max,abs,PI}=Math
export const routes=ranges.map(route)
export const recoveryMinutes=(r:Route)=>(r.deer?4:2)*1440
export const gameName=(r:Route)=>r.deer?r.range.buck?'Whitetail buck':'Whitetail doe':'Snowshoe hare'
export const signName=(r:Route)=>r.deer?'Deer tracks':'Hare tracks'
export const freshness=(t:Track)=>t.age<22?'Fresh':t.age<72?'Recent':'Faint'
export const recoverable=(a:Animal,now:number)=>a.down>=0&&!a.cleared&&now-a.down<18*60
export const fallYaw=(a:Animal)=>a.yaw-PI/2
export function reloadGun(day:Day):Choice{
  const s=day.stores
  return {id:'reload',name:'Load long gun',clip:'gun-reload',speed:1.23,
    reason:!s.pack.gun?'Take the gun from storage':s.loaded?'Already loaded':!s.pack.shot?'Bring powder and ball':undefined,
    effect(){
      if(s.loaded||!s.pack.shot||!s.pack.gun)return 'Unable to load'
      s.pack.shot--;s.loaded=true
      return 'Long gun loaded · '+s.pack.shot+' spare'
    }}
}

export function dress(day:Day,r:Route,a:Animal):Choice{
  const s=day.stores,minutes=r.deer?38:12
  const mass=r.deer?5*s.amount('raw')+s.amount('hide'):s.amount('hare')+s.amount('pelt')
  function check(){
    return !recoverable(a,day.body.minutes)?'No meat left':!s.pack.knife?'Bring your hunting knife':
      !s.fits(mass)?'Make room for '+mass.toFixed(1)+' kg':day.body.danger||undefined
  }
  return {id:'dress',name:'Field dress · '+minutes+' min',minutes,work:'idle',clip:'dress-'+r.range.species,
    reason:check()||(day.body.minutes+minutes+2>=a.down+18*60?'Too late to dress':undefined),
    effect(){
      const reason=check()
      if(reason)return reason
      if(!s.addFood(r.deer?'raw':'hare',r.deer?5:1,day.body.minutes))return 'Make room in your pack'
      a.cleared=true
      if(r.deer){s.pack.hide++;return 'Venison × 5 · Deer hide'}
      s.pack.pelt++
      return 'Hare meat · Hare pelt'
    }}
}

type Stage='idle'|'raise'|'aim'|'shot'|'lower'
type Hooks={
  start:(r:Request)=>void
  save:()=>void
  end:()=>void
  notify:(notice:string)=>void
  height:(x:number,z:number)=>number
  open:Passable
  turn:(yaw:number)=>void
  fall:(id:string)=>void
  shot?:()=>void
}

// A short line through the same collision footprints used for walking.
// Keep a little clearance on either side for the stock and the barrel.
export function sight(p:Position,to:Position,open:Passable,height:Hooks['height'],deer:boolean,bed=0){
  const d=distance(p,to)
  const eye=height(p.x,p.z)+1.46,body=height(to.x,to.z)+(deer?.77-.502*bed:.16)
  const pitch=atan2(body-eye,d)
  if(abs(pitch)>.5||d<1.88)return false
  const steps=Math.ceil(d/.16)
  for(let i=1;i<steps;i++){
    const t=i/steps,x=p.x+(to.x-p.x)*t,z=p.z+(to.z-p.z)*t
    if(!open(x,z)||height(x,z)+.06>eye+(body-eye)*t)return false
  }
  return true
}

export function hunting(day:Day,p:Position,h:Hooks){
  const {stores,body}=day
  let stalking=false,stage:Stage='idle',target:Animal|undefined,quarry:Route|undefined
  let pitch=0,timer=0,clear=false,settle=0,committed=false,accurate=false
  let reading:{name:string,yaw:number,remaining:number,origin:Position}|undefined
  const state=(r:Route)=>day.wildlife[r.range.id]??=r.birth(body.minutes,day.env)
  const local=(r:Route)=>r.range.region===day.region
  function reset(){
    stalking=false;reading=undefined;stop()
    // Initialise only the visited habitats. Continue retains the positions,
    // pressure and signs of a previous visit.
    if(!day.inside)for(const r of routes)if(local(r))state(r)
  }
  function stop(){
    stage='idle';target=quarry=undefined
    timer=pitch=0;clear=committed=accurate=false
  }
  function visible(r:Route,a:Animal){
    const e=day.air
    const range=(r.deer?10.6:8.8)*(1-.49*e.fog-.23*e.snowfall)*(.65+.35*e.daylight)
    return a.down<0&&distance(p,a)<=range&&sight(p,a,h.open,h.height,r.deer,a.bed)
  }
  function find(sites:Site[]){
    if(day.inside||stores.pack.log)return
    let spoor:Site|undefined,nearest=Infinity
    for(const r of routes){
      if(!local(r))continue
      const a=state(r),d=distance(p,a)
      if(recoverable(a,body.minutes)&&d<2.65){
        sites.push({kind:'carcass',id:'carcass-'+r.range.id,x:a.x,z:a.z,quarry:r})
        continue
      }
      if(stalking&&visible(r,a)){
        sites.push({kind:'animal',id:'animal-'+r.range.id,x:a.x,z:a.z,quarry:r})
        continue
      }
      for(let i=a.tracks.length-1;i>=0;i--){
        const t=a.tracks[i],gap=distance(p,t)
        if(gap>=(stalking?2.2:1.35)||gap>=nearest)continue
        nearest=gap
        spoor={kind:'tracks',id:'tracks-'+r.range.id,x:t.x,z:t.z,quarry:r,print:t}
      }
    }
    if(spoor&&(stalking||!sites.length))sites.push(spoor)
  }

  function choices(site:Site):Choice[]{
    const r=site.quarry!,a=state(r)
    if(site.kind==='carcass')return [dress(day,r,a)]
    if(site.print){
      const print=site.print
      return [{id:'tracks',name:'Read tracks',clip:'track-prints',cue:'look ahead',effect(){
        reading={name:freshness(print)+' · '+(r.deer?'Deer':'Hare')+(print.dash?' fleeing':' feeding'),yaw:print.yaw,remaining:12,origin:print}
        stalking=true
        return ''
      }}]
    }
    const watch:Choice={id:'watch',name:'Observe',clip:'track-horizon',cue:'focus',effect(){
      const drinking=r.range.drink&&r.length-a.s<.08&&!a.flight.length&&day.air.ice<.23
      return gameName(r)+' · '+(a.flee?'Fleeing':a.alert>.32?'Alert':a.speed?'Moving':
        (a.bed??0)>.5?'Bedded':drinking?'Drinking':'Feeding')
    }}
    if(!stores.pack.gun)return [watch]
    if(!stores.loaded)return [reloadGun(day),watch]
    return [{id:'aim',name:'Take aim',reason:a.flee?'Let it settle':undefined},watch]
  }

  function prepare(site:Site):Site|undefined{
    const r=site.quarry!,a=state(r)
    if(site.kind==='animal'){
      return {...site,stand:{x:p.x,z:p.z,yaw:atan2(a.x-p.x,a.z-p.z)}}
    }
    const print=site.print
    const yaw=print?.yaw??fallYaw(a)
    let best:Stand|undefined,score=Infinity
    for(let i=0;i<16;i++){
      const angle=yaw+(i%2?1:-1)*Math.ceil(i/2)*PI/8
      const back=offset({...site,yaw:angle},print?.394:0,print?-.4:r.deer?-.562:-.431)
      if(!h.open(back.x,back.z))continue
      const change=abs(h.height(site.x,site.z)-h.height(back.x,back.z))
      const cost=i*.028+change+distance(p,back)*.025
      if(cost<score){best={...back,yaw:angle};score=cost}
    }
    return best?{...site,stand:best}:undefined
  }
  function lower(){
    if(stage!=='aim'&&stage!=='raise')return
    stage='lower'
    h.start({action:'gun-lower',speed:1.35,onComplete:h.end})
  }
  function begin(site:Site){
    const r=site.quarry!,a=state(r)
    if(!visible(r,a)||!stores.loaded||a.flee){h.end();h.notify('Lost the shot');return}
    reading=undefined
    stage='raise';quarry=r;target=a
    h.start({action:'gun-raise',onComplete(){
      h.start({action:'gun-shoulder',onComplete(){
        stage='aim';timer=0
        settle=.59+day.air.wind*.57+(1-body.stamina/100)*.85+body.fatigue*.003
        h.start({action:'gun-breathe',repetitions:3,onComplete:lower})
      }})
    }})
  }
  function steady(){
    if(stage!=='aim'||!clear||timer<settle)return false
    const window=2.6-day.air.wind*.95-body.fatigue*.005
    return (timer-settle)%3.75<window
  }
  function report(){
    if(committed||!target||!quarry||!stores.loaded)return
    committed=true
    stores.loaded=false
    impact(true)
    h.shot?.()
    const hit=accurate&&visible(quarry,target)&&!target.flee
    if(hit){
      target.down=body.minutes;target.speed=0;target.alert=0
      h.fall(quarry.range.id)
    }
    for(const r of routes)if(local(r)&&distance(p,state(r))<32)alarm(state(r),r.deer)
    h.save()
    h.notify(hit?(quarry.deer?'Deer down':'Hare down')+' · Approach with your knife':'Missed · The woods stir')
  }
  function fire(){
    if(stage!=='aim')return false
    if(!clear){lower();return true}
    accurate=steady()
    stage='shot'
    h.start({action:'gun-fire',onEvent(e){if(e.name==='muzzle-flash')report()},onComplete(){
      h.start({action:'gun-recover',onComplete(){stage='aim';lower()}})
    }})
    return true
  }
  function toggle(){
    if(day.inside||stores.pack.log||body.cause)return
    if(stage!=='idle'){lower();return}
    stalking=!stalking
    if(!stalking)reading=undefined
    h.notify(stalking?'Move quietly · Watch the wind':'Walking')
  }
  function update(dt:number,speed:number,loud:boolean){
    if(day.inside)return
    if(stores.pack.log)stalking=false
    if(reading&&((reading.remaining-=dt)<=0||distance(p,reading.origin)>2.8))reading=undefined
    for(const r of routes){
      if(!local(r))continue
      const a=state(r),now=body.minutes,d=distance(p,a)
      if(a.down>=0){
        if(a.tracks.length)advanceAnimal(r,a,now,day.air,dt,p,0,true,h.open)
        if(d>19&&now-a.down>=recoveryMinutes(r)){
          const fresh=r.birth(now,day.env)
          if(distance(p,fresh)>19&&h.open(fresh.x,fresh.z))day.wildlife[r.range.id]=fresh
        }
        continue
      }
      if(d>24&&!a.flee&&now-a.seen<6)continue
      const fleeing=a.flee>0
      advanceAnimal(r,a,now,d>24?day.env:day.air,dt,p,loud?5:speed,stalking&&!loud,h.open)
      if(!fleeing&&a.flee){
        wildlifeCall(r.deer?'hoof':'rustle',a.x,a.z)
        // A white flag tail carries alarm to the next animal before it
        // catches the player's scent. No relay to unrelated ranges.
        if(r.range.herd)for(const other of routes){
          if(other===r||other.range.herd!==r.range.herd)continue
          const b=state(other)
          if(!b.flee&&b.down<0&&distance(a,b)<10)alarm(b,true)
        }
      }
    }
    if((stage==='raise'||stage==='aim')&&quarry&&target){
      const d=distance(p,target)
      if(d>13||target.flee){h.notify('It bolted');lower();return}
      h.turn(atan2(target.x-p.x,target.z-p.z)+atan2(.2,d))
      pitch=atan2(h.height(target.x,target.z)-h.height(p.x,p.z)+(quarry.deer?-.69-.502*(target.bed??0):-1.3),d)
      if(stage==='aim'){
        timer+=dt
        clear=visible(quarry,target)
      }
    }
  }
  return {find,choices,prepare,begin,fire,toggle,update,reset,stop,
    get stalking(){return stalking},get reading(){return reading},get stage(){return stage},
    get pitch(){return pitch},get clear(){return clear},get steady(){return steady()},
    get progress(){return stage==='aim'?min(1,timer/settle):0},
    get target(){return target},get quarry(){return quarry}}
}
