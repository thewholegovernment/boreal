import {penalty} from './gear'
import {waterLevel} from '../land'
import {waterY} from '../crossing/land'
import type {Region} from '../crossing/basin'
import type {Choice} from './activities'
import type {Day} from './day'
import {offset} from './camp'
import type {Site} from './sites'
import {banks,type FishingBank} from './fishingBanks'
import type {Request} from '../animation/types'

export function fishingSites(region:Region):Site[]{
  return banks.filter(b=>b.region===region).map(bank=>({
    kind:'fish',id:'fish-'+bank.id,bank,stand:bank,x:bank.x,z:bank.z
  }))
}

export function floatHeight(day:Day,bank:FishingBank){
  if(day.away)return Math.max(Math.abs(bank.x),Math.abs(bank.z))>120?day.reach.level*.48:waterY(day.reach.level)
  const point=offset(bank,-.2,2)
  return waterLevel(point.x,point.z)
}

// A return time represents a place in the pool refilling. The ledger
// stays small even after years of travel. Reading it never starts a cast.
export function pool(day:Day,site:Site){
  const {air,body}=day
  const record=day.fishing[site.id]
  const capacity=day.away?4:3
  let occupied=0,first=Infinity
  for(const time of record?.returns??[])if(time>body.minutes){
    occupied++
    first=Math.min(first,time)
  }
  const available=Math.max(0,capacity-occupied)
  const eventide=Math.min(Math.abs(air.hour-air.sunrise),Math.abs(air.hour-air.sunset))<2.6
  const flood=day.away&&day.reach.level>.68
  const difficult=flood||air.wind>.63||air.daylight<.2||air.temperature<1
  const rising=available>0&&!difficult&&(eventide||air.cloud>.55&&air.rain<.42)
  const icebound=air.ice>=(day.away?.57:.47)
  const closed=icebound?'The bank is icebound':
    !available?'Let the pool rest · about '+Math.ceil((first-body.minutes)/60)+' h':undefined
  const sign=closed?available?'Ice at the bank':'Fished out':flood?'Swift current':
    difficult?'Little movement':available===1?'Few rises':rising?'Trout rising':'Open water'
  return {available,closed,rising,difficult,sign,icebound}
}

export function castChoice(day:Day,site:Site):Choice{
  const {stores,body}=day
  const {closed}=pool(day,site)
  const rod=stores.chest.rod?'Take the rod from the cabin chest':
    day.reach.landing.rod?'Retrieve the rod at the landing':day.reach.fork.rod?'Retrieve the rod at the fork':
    day.reach.winterPost.rod?'Retrieve the rod at the wintering post':'Bring your fishing rod'
  return {id:'fish',name:'Cast a line',reason:closed||(!stores.pack.rod?rod:!stores.room('trout')?
    'Make room for a trout':body.danger||undefined),effect(){
    const record=day.fishing[site.id]
    if(!record||pool(day,site).closed||!stores.pack.rod||!stores.addFood('trout',1,body.minutes))
      return 'The trout slipped free'
    const hours=(day.away?16:20)+Math.round(day.air.winter*16)
    record.returns=record.returns.filter(t=>t>body.minutes)
    // Repeated takes stagger the return of fish rather than refilling at midnight.
    record.returns.push(body.minutes+(hours+record.returns.length*5)*60)
    return 'Brook trout caught · Clean it in your satchel'
  }}
}

export function drift(day:Day,site:Site){
  const {difficult,rising,available}=pool(day,site)
  const count=day.fishing[site.id]?.attempts??0
  const seed=site.id.split('').reduce((n,ch)=>n*31+ch.charCodeAt(0)|0,day.env.day)
  const variation=Math.abs(Math.sin(seed+count*7.31))
  // Give the first fair-weather outing a forgiving introduction. On
  // difficult water or at night the same fish may take much longer.
  const interval=difficult?2:rising?5:available===1?2:4
  const bite=count===0?!difficult:(count+Math.abs(seed))%interval!==0
  const minutes=Math.round(((rising?9:difficult?24:15)+variation*8+(available===1?5:0))*(1+penalty(day,'rod')))
  return {bite,minutes,seconds:2.55+minutes*.138}
}

export const strikeWindow=3.6
type Stage='idle'|'cast'|'wait'|'bite'|'haul'|'land'
interface Hooks {
  start:(request:Request)=>void
  save:()=>void
  land:()=>void
  end:(notice?:string)=>void
}

// The cast spends its attempt on splash. Only the support cue on the
// landing clip transfers a trout. The real-time response window never
// shortens when the player accelerates the environmental clock.
export function fishingSession(day:Day,hooks:Hooks){
  let stage:Stage='idle',site:Site,plan:ReturnType<typeof drift>,time=0
  function begin(target:Site){
    const choice=castChoice(day,target)
    if(choice.reason)return hooks.end(choice.reason)
    stage='cast';site=target;time=0
    plan=drift(day,site)
    hooks.start({action:'fish-cast',repetitions:1,onEvent(cue){
      if(cue.name==='splash'){
        const record=day.fishing[site.id]??={attempts:0,returns:[]}
        record.attempts++
        hooks.save()
      }
    },onComplete(){
      stage='wait';time=0
      hooks.start({action:'fish-watch',repetitions:4})
    }})
  }
  function strike(){
    if(stage!=='bite')return false
    stage='haul';time=0
    hooks.start({action:'fish-bite',repetitions:1,onComplete(){
      hooks.start({action:'fish-haul',repetitions:1,speed:1.13,onComplete(){
        stage='land'
        hooks.start({action:'fish-land',repetitions:1,onEvent(cue){
          if(cue.name==='support')hooks.land()
        },onComplete(){hooks.end()}})
      }})
    }})
    return true
  }
  function step(dt:number){
    if(stage==='wait'){
      const elapsed=Math.min(dt,plan.seconds-time)
      const cost=plan.minutes*elapsed/plan.seconds
      time+=elapsed
      const actual=day.advance(dt,'idle',cost)
      if(actual+.0001<cost||day.body.danger)return hooks.end(day.body.danger||'Time to get ashore')
      if(time>=plan.seconds-1e-7){
        const {closed}=pool(day,site)
        if(closed||!plan.bite)return hooks.end(closed||'No bite · Try another drift')
        stage='bite';time=0
      }
    }else{
      day.advance(dt,'idle')
      time+=dt
      if(stage==='bite'&&time>=strikeWindow)return hooks.end('The trout got away')
    }
  }
  return {begin,step,strike,stop(){stage='idle';time=0},
    get stage(){return stage},
    get tug(){return stage==='bite'?Math.max(.001,time):0},
    get progress(){return stage==='bite'?1-time/strikeWindow:stage==='wait'?time/plan.seconds:0}}
}
