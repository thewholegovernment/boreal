import type {Region} from '../crossing/basin'
import {patches,snags} from '../crossing/land'
import {distance,ringAt,type Camp,type Drop} from './camp'
import type {Day} from './day'
import {homeHarvests} from './homeHarvests'
import type {Position} from './sites'
import {windfallSites,type WindfallSite} from './windfallSites'

interface Accumulation {timber:number;twigs:number}
type Fall={stage:'fallen'|'log'|'spent';at:number}
export interface Woodland {
  home:Accumulation
  crossing:Accumulation
  falls:Record<number,Fall>
  brush:Record<number,number>
}

const dayLength=1440
const regions:Region[]=['home','crossing']
const openings=(region:Region)=>windfallSites.filter(s=>s.region===region).sort((a,b)=>a.id-b.id)
const sites={home:openings('home'),crossing:openings('crossing')}
const timber={home:homeHarvests.filter(([kind])=>kind==='tree'),crossing:snags}
const twigs={
  home:homeHarvests.filter(([kind])=>kind==='branches').map(([,id,x,z])=>({id,x,z})),
  crossing:patches.filter(([kind])=>kind==='branches').map(([,x,z,id])=>({id,x,z}))
}
const door={x:-4.17,z:.05}
const brushIds=new Set([...twigs.home,...twigs.crossing].map(s=>String(s.id)))
const fallIds=new Set(windfallSites.map(s=>String(s.id)))
const fallLimit={home:12,crossing:2}
type Occupied={camps:Camp[];drops:Drop[]}

// No new wood on a bed, in the traveller's view, or on someone's stack.
// Check both regions even when the corresponding scene has never loaded.
function vacant(area:Occupied,region:Region,p:Position,observer?:Position){
  return !(observer&&distance(p,observer)<19)&&
    !area.camps.some(c=>c.region===region&&(distance(c,p)<3.6||c.ring&&distance(ringAt(c),p)<2.7))&&
    !area.drops.some(d=>d.region===region&&distance(d,p)<2.5)
}

// A player may have bucked a nearby tree and left one or both logs
// lying in this gap. Reserve its landing until the second load is taken.
function unclaimed(p:WindfallSite,records:Record<string,number>){
  return timber[p.region].some(([,id,x,z])=>{
    if(Math.abs(x-p.x)>6||Math.abs(z-p.z)>6)return false
    const key='tree-'+id
    return records[key]>=3&&(!records[key+'-a']||!records[key+'-b'])
  })
}

export function newWoodland(records:Record<string,number>={},minutes=0,area:Occupied={camps:[],drops:[]}):Woodland{
  const at=Math.floor(minutes)
  const w:Woodland={home:{timber:0,twigs:0},crossing:{timber:0,twigs:0},falls:{},brush:{}}
  for(const id of brushIds)if(records['branches-'+id])w.brush[+id]=at
  // A handful of older falls are already out in the forest on arrival.
  // Nothing is added to a player's stores or to a felled tree.
  for(const region of regions){
    let left=region==='home'?5:1
    for(const s of sites[region]){
      if(!vacant(area,region,s)||unclaimed(s,records))continue
      w.falls[s.id]={stage:'fallen',at}
      if(!--left)break
    }
  }
  return w
}

export function validWoodland(value:unknown,minutes:number,records:Record<string,number>){
  const w=value as Woodland
  const object=(v:unknown)=>!!v&&typeof v==='object'&&!Array.isArray(v)
  const stamp=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<=minutes
  const fraction=(n:number)=>Number.isFinite(n)&&n>=0&&n<1
  if(!object(w)||Object.keys(w).length!==4||!object(w.falls)||!object(w.brush))return false
  for(const region of regions){
    const rates=w[region]
    if(!object(rates)||Object.keys(rates).length!==2||!fraction(rates.timber)||!fraction(rates.twigs))return false
    if(sites[region].filter(s=>w.falls[s.id]?.stage==='fallen').length>fallLimit[region])return false
  }
  for(const [id,f] of Object.entries(w.falls)){
    if(!fallIds.has(id)||!object(f)||Object.keys(f).length!==2||!stamp(f.at)||
      !['fallen','log','spent'].includes(f.stage))return false
  }
  for(const [id,t] of Object.entries(w.brush))if(!brushIds.has(id)||!stamp(t))return false
  for(const id of brushIds){
    const record=records['branches-'+id]
    if(record!==undefined&&(record!==1||!stamp(w.brush[+id])))return false
  }
  return true
}

// A fixed tie-breaker per hour keeps locations independent of frame rate,
// camera, array order and the number of times the player has reloaded.
function score(id:number,now:number){
  let x=Math.imul(id,0x9e3779b1)^Math.imul(now/60,0x85ebca77)
  x=Math.imul(x^(x>>>16),0x7feb352d)
  return (x^(x>>>15))>>>0
}

function blowDown(day:Day,region:Region,now:number,observer?:Position){
  const {falls}=day.woodland
  const gaps=sites[region]
  if(gaps.filter(s=>falls[s.id]?.stage==='fallen').length>=fallLimit[region])return
  let best:WindfallSite|undefined,rank=-1
  for(const s of gaps){
    const old=falls[s.id]
    // Leave a worked log until collected. The same gap will not produce
    // another sound length for at least seven weeks after that.
    if(old&&(old.stage!=='spent'||now-old.at<(52+s.id*17%35)*dayLength))continue
    const weight=score(s.id,now)
    if(weight<=rank||!vacant(day,region,s,observer)||unclaimed(s,day.stores.records))continue
    rank=weight
    best=s
  }
  if(best){
    falls[best.id]={stage:'fallen',at:now}
    day.woodRevision++
  }
}

function shakeLoose(day:Day,region:Region,now:number,wind:number,observer?:Position){
  const {records}=day.stores
  let best=-1,rank=-1
  for(const s of twigs[region]){
    if(!records['branches-'+s.id])continue
    const near=region==='home'&&distance(s,door)<16
    if(near&&wind<.5)continue
    const wait=(near?45:region==='home'?16:9)+s.id*17%15
    if(now-day.woodland.brush[s.id]<wait*dayLength)continue
    const weight=score(s.id,now)
    if(weight<=rank||!vacant(day,region,s,observer))continue
    rank=weight
    best=s.id
  }
  if(best>=0){
    delete records['branches-'+best]
    day.woodRevision++
  }
}

export function tendWoodland(day:Day,now:number,travelling:boolean){
  // Accumulate exposure once per elapsed hour, including nights and
  // journeys. Discard excess when every site is full or unsuitable.
  for(const region of regions){
    const air=region==='home'?day.env:day.upstream
    const supply=day.woodland[region]
    const frost=Math.min(1,Math.max(0,(4-air.temperature)/10))
    const gust=Math.min(1,Math.max(0,(air.wind-.27)/.55))
    const stress=.28+.43*frost+.32*air.snowfall+1.15*gust
    const observer=day.region===region&&!day.inside&&!travelling?day.observer:undefined
    supply.timber+=Math.min(1.5,stress)/(region==='home'?24:144)
    supply.twigs+=(1.15+.55*frost+3.1*gust)/(region==='home'?24:120)
    if(supply.timber>=1){
      supply.timber--
      blowDown(day,region,now,observer)
    }
    if(supply.twigs>=1){
      supply.twigs--
      shakeLoose(day,region,now,air.wind,observer)
    }
  }
}
