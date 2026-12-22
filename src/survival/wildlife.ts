import {east,south} from '../survey/land'
import {ranges,type Range} from './ranges'
import {smooth} from '../land'
import type {Environment} from '../environment'
import type {Position,Stand} from './sites'

export interface Track extends Stand {age:number,dash:boolean}
export interface Animal extends Stand {
  // s is distance along a feeding trail. A startled animal can leave
  // the trail. Remember the turns so it has a safe route back.
  s:number
  dir:number
  speed:number
  distance:number
  alert:number
  wait:number
  flee:number
  seen:number
  down:number
  cleared:boolean
  tracks:Track[]
  flight:Position[]
  bed?:number // 0 standing through 1 folded down. Absent in earlier saves.
}
export type Wildlife=Record<string,Animal>
const {hypot,sin,cos,atan2,min,max,abs,PI}=Math
const trackLimit=14
const remote=new Set(ranges.filter(r=>Math.abs(r.path[0][0])>108||Math.abs(r.path[0][1])>108).map(r=>r.id))
const validPoint=(id:string,p:Position)=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&
  (remote.has(id)?abs(p.x)<=east&&abs(p.z)<=south:abs(p.x)<=108&&abs(p.z)<=108)
const positive=(n:number)=>Number.isFinite(n)&&n>=0

export function validWildlife(value:unknown){
  if(!value||typeof value!=='object'||Array.isArray(value))return false
  const entries=Object.entries(value as Wildlife)
  return entries.length<=64&&entries.every(([id,a])=>
    /^[a-z][a-z0-9-]{0,38}$/.test(id)&&id!=='constructor'&&validPoint(id,a)&&
    Number.isFinite(a.yaw)&&positive(a.s)&&abs(a.dir)===1&&typeof a.dir==='number'&&
    positive(a.alert)&&a.alert<=1&&positive(a.wait)&&positive(a.flee)&&positive(a.seen)&&
    (a.bed===undefined||positive(a.bed)&&a.bed<=1)&&
    positive(a.distance)&&positive(a.speed)&&(a.down===-1||positive(a.down))&&
    typeof a.cleared==='boolean'&&(!a.cleared||a.down>=0)&&
    Array.isArray(a.tracks)&&a.tracks.length<=trackLimit&&a.tracks.every(p=>
      validPoint(id,p)&&positive(p.age)&&Number.isFinite(p.yaw)&&typeof p.dash==='boolean')&&
    Array.isArray(a.flight)&&a.flight.length<=64&&a.flight.every(p=>validPoint(id,p)))
}

export function route(range:Range,index:number){
  const stations=[0]
  for(let i=1;i<range.path.length;i++){
    const [x,z]=range.path[i], [u,v]=range.path[i-1]
    stations.push(stations[i-1]+hypot(x-u,z-v))
  }
  const length=stations.at(-1)!
  function point(s:number,dir=1){
    let i=1
    while(stations[i]<s&&i<stations.length-1)i++
    const [x,z]=range.path[i-1],[u,v]=range.path[i]
    const t=max(0,min(1,(s-stations[i-1])/(stations[i]-stations[i-1])))
    return {x:x+(u-x)*t,z:z+(v-z)*t,yaw:atan2(dir*(u-x),dir*(v-z))}
  }
  const deer=range.species==='deer'
  const spacing=deer?1.18:.86
  // The first end of the run is the quiet retreat, the other end open
  // browse or water. Stagger individuals without splitting a family up.
  function feeding(air:Environment){
    const stagger=.19*sin(index*9.21+air.day*.32)
    const h=air.hour+stagger
    const dawn=min(abs(h-air.sunrise-.42),abs(h-air.sunset+.42))
    const storm=max(air.rain,air.snowfall,air.wind*.8)
    const browse=smooth(3.5,.6,dawn)*(1-smooth(.39,.85,storm))
    if(range.drink&&air.ice<.23&&browse>.84)return 1
    const midday=air.daylight>.8?smooth(2.55,.84,abs(h-12.6)):0
    return max(.05,.49-.33*midday+.35*browse-.31*storm+.11*sin(index*.97+h*2.14+air.day*.3))
  }
  function birth(now:number,air?:Environment):Animal{
    const retreat=air&&deer&&index!==0&&(range.drink||range.herd&&range.herd!==range.id||feeding(air)<.27)
    const s=length*(index===0?.573:retreat?feeding(air):.53)
    const tracks:Track[]=[]
    for(let k=trackLimit;k>0;k--){
      if(k*spacing<s)tracks.push({...point(s-k*spacing),age:k*.73,dash:false})
    }
    const bed=retreat&&s<.29*length&&index%4!==0?1:0
    return {...point(s),s,dir:1,alert:0,wait:index===0?62:bed?31:8+index%7*3,bed,flee:0,speed:0,distance:0,
      down:-1,cleared:false,seen:now,tracks,flight:[]}
  }
  return {range,deer,point,spacing,length,birth,index,feeding}
}
export type Route=ReturnType<typeof route>
export type Passable=(x:number,z:number)=>boolean
const turn=(yaw:number,goal:number,limit:number)=>{
  const diff=atan2(sin(goal-yaw),cos(goal-yaw))
  return yaw+max(-limit,min(limit,diff))
}
const flightTime=(deer:boolean)=>deer?3.3:2.75
export function alarm(a:Animal,deer:boolean){
  if(a.down>=0)return
  a.alert=1
  a.flee=flightTime(deer)
  a.wait=0
}

// Score a short escape in eight directions. Keep the actual bends, not a
// guessed straight return path through the rocks. This runs only on alarm.
function escape(a:Animal,player:Position,open:Passable){
  const away=atan2(a.x-player.x,a.z-player.z)
  let best=0,yaw=away
  for(let i=0;i<8;i++){
    const goal=away+(i%2?1:-1)*Math.ceil(i/2)*PI/4
    const dx=.16*sin(goal),dz=.16*cos(goal)
    let n=0
    while(n<11&&open(a.x+(n+1)*dx,a.z+(n+1)*dz))n++
    const score=n*(1+.74*cos(goal-away)+.21*cos(goal-a.yaw))
    if(score>best){yaw=goal;best=score}
    if(i===0&&n===11)break
  }
  return yaw
}
function print(r:Route,a:Animal,dash:boolean){
  const last=a.tracks.at(-1)
  if(last&&hypot(last.x-a.x,last.z-a.z)<r.spacing*(dash?1.4:1))return
  if(a.tracks.length>=trackLimit)a.tracks.shift()
  a.tracks.push({x:a.x,z:a.z,yaw:a.yaw,age:0,dash})
}

function follow(r:Route,a:Animal,d:number,dt:number,open:Passable){
  const back=a.flight.at(-1)
  let {x,z}=a
  if(back){
    const span=hypot(back.x-x,back.z-z)
    const k=span>d?d/span:1
    x+=(back.x-x)*k;z+=(back.z-z)*k
    if(!open(x,z)){a.speed=0;a.wait=4;return}
    if(k===1)a.flight.pop()
  }else{
    const s=max(0,min(r.length,a.s+d*a.dir))
    const p=r.point(s,a.dir)
    if(!open(p.x,p.z)){
      a.dir*=-1;a.wait=4;a.speed=0
      return
    }
    a.s=s;x=p.x;z=p.z
    if(!s||s===r.length){a.dir*=-1;a.wait=4}
  }
  const travelled=hypot(x-a.x,z-a.z)
  if(travelled>0)a.yaw=turn(a.yaw,atan2(x-a.x,z-a.z),dt*4)
  a.x=x;a.z=z;a.distance+=travelled
  print(r,a,false)
}

// The remote terrain window has no collision mesh. Only advance along
// surveyed feeding lines there. Do not move animals into the player's view
// in one step, and never synthesize a shortcut across a flight path.
function distant(r:Route,a:Animal,air:Environment,elapsed:number,p:Position){
  if(!r.deer||a.flight.length||a.flee||!Number.isFinite(air.hour))return false
  const goal=r.feeding(air)*r.length
  const dir=goal>a.s?1:-1
  const distance=min(elapsed*.23,abs(goal-a.s))
  const start=a.s,steps=min(trackLimit,Math.ceil(distance/r.spacing))
  for(let i=steps;i>0;i--){
    const moved=distance-(i-1)*r.spacing
    const s=start+dir*moved,point=r.point(s,dir)
    if(hypot(point.x-p.x,point.z-p.z)<24)break
    a.x=point.x;a.z=point.z;a.yaw=point.yaw;a.dir=dir
    const old=a.tracks.at(-1)
    print(r,a,false)
    const last=a.tracks.at(-1)
    if(last&&last!==old)last.age=(i-1)*3.3
    a.distance+=abs(a.s-s);a.s=s
  }
  a.alert=a.speed=0
  a.bed=goal<r.length*.27&&a.s<r.length*.34&&r.index%4!==0?1:0
  a.wait=a.bed?28:2+r.index%6
  return true
}

// Long rests and unloaded habitats use the same survival clock. Resolve
// only the last section of sign, even after months away from this bank.
function forage(r:Route,a:Animal,minutes:number,open:Passable){
  const steps=min(54,Math.floor(minutes*.24))
  a.alert=0;a.flee=0;a.speed=0
  for(let i=0;i<steps;i++){
    const old=a.tracks.at(-1)
    follow(r,a,.57,.6,open)
    const last=a.tracks.at(-1)
    if(last&&last!==old)last.age=(steps-i)*.81
  }
  a.wait=4+r.index%5
}

export function advanceAnimal(r:Route,a:Animal,now:number,air:Environment,dt:number,
    player:Position,noise:number,quiet:boolean,open:Passable){
  const elapsed=max(0,now-a.seen)
  a.seen=now
  const age=elapsed*(1+air.rain*10+air.snowfall*6+air.wind*.75)
  if(age){
    let n=0
    for(const t of a.tracks){
      t.age+=age
      if(t.age<145)a.tracks[n++]=t
    }
    a.tracks.length=n
  }
  if(a.down>=0)return
  if(elapsed>5){
    if(hypot(a.x-player.x,a.z-player.z)>24&&distant(r,a,air,elapsed,player))return
    forage(r,a,elapsed,open)
  }
  const dx=a.x-player.x,dz=a.z-player.z,d=hypot(dx,dz)
  if(d<17&&!a.flee){
    const approach=(dx*sin(a.yaw)+dz*cos(a.yaw))/max(.01,d)
    const scent=max(0,(dx*air.windX+dz*air.windZ)/max(.01,d))
    const cover=air.rain*1.3+air.snowfall*.72+air.fog*1.15
    const radius=(r.deer?5.7:4.65)+(quiet?-2.25:0)+min(6,noise*1.22)
      +min(5.5,scent*9)-approach*.94-cover
    const heard=max(d<2?2:0,(radius-d)*.38)
    a.alert=max(0,min(1,a.alert+(heard>0?min(2,heard+.12):-.33)*dt))
    if(a.alert>=1)alarm(a,r.deer)
  }else if(!a.flee)a.alert=max(0,a.alert-dt*.4)

  // Fold down under cover at midday. Leave a lookout in the group.
  // Stand first, then launch into flight even on a sudden gun report.
  if(r.deer){
    const bed=a.bed??0
    const settle=!a.flee&&a.alert<.12&&a.wait>1.6&&a.s<r.length*.34&&
      !a.flight.length&&r.index%4!==0&&r.feeding(air)<.27
    a.bed=settle?min(1,bed+dt*.72):max(0,bed-dt*(a.alert>.12||a.flee?3.9:1.05))
    if(a.bed){a.wait=max(0,a.wait-dt);a.speed=0;return}
  }
  if(a.flee){
    const prev=a.flight.at(-1)
    if(a.flee===flightTime(r.deer)||!prev||hypot(a.x-prev.x,a.z-prev.z)>.91||!open(a.x+.24*sin(a.yaw),a.z+.24*cos(a.yaw))){
      // Retain turns, but coalesce straight segments during a prolonged chase.
      if(a.flight.length>=64){
        const i=a.flight.findIndex((p,i,line)=>{
          if(!i||i===line.length-1)return false
          const from=line[i-1],to=line[i+1]
          const steps=Math.ceil(hypot(to.x-from.x,to.z-from.z)/.11)
          for(let k=1;k<steps;k++)if(!open(from.x+(to.x-from.x)*k/steps,from.z+(to.z-from.z)*k/steps))return false
          return true
        })
        if(i<0){a.flee=0;a.speed=0;a.wait=3;return}
        a.flight.splice(i,1)
      }
      if(!prev||hypot(a.x-prev.x,a.z-prev.z)>.08)a.flight.push({x:a.x,z:a.z})
      a.yaw=escape(a,player,open)
    }
    a.speed=min(r.deer?5.4:4.4,a.speed+dt*15)
    const len=a.speed*dt,n=Math.ceil(len/.12)
    for(let i=0;i<n;i++){
      const x=a.x+sin(a.yaw)*len/n,z=a.z+cos(a.yaw)*len/n
      if(!open(x,z))break
      a.x=x;a.z=z;a.distance+=len/n
    }
    print(r,a,true)
    a.flee=max(0,a.flee-dt)
    if(!a.flee){a.speed=0;a.wait=7;a.alert=.62}
    return
  }
  if(a.wait>0||a.alert>.32){
    a.wait=max(0,a.wait-dt);a.speed=0
    return
  }
  // Commit to a direction between browsing pauses. Animals that fled
  // first retrace their real escape turns, even at the change of watch.
  if(r.deer&&!a.flight.length&&!a.speed&&Number.isFinite(air.hour)){
    const feeding=r.feeding(air)
    const gap=feeding*r.length-a.s
    if(feeding===1&&gap<.06){a.wait=4;return}
    if(abs(gap)>r.length*.093||feeding===1)a.dir=gap>0?1:-1
  }
  const stride=r.deer?4.6:2.8,old=Math.floor(a.distance/stride)
  a.speed=r.deer?.56:.47
  follow(r,a,a.speed*dt,dt,open)
  if(Math.floor(a.distance/stride)!==old){
    const rest=r.deer&&Number.isFinite(air.hour)&&r.feeding(air)<.27
    a.wait=(4+(old*3+r.index)%8)*(rest?2.3:1)
  }
}
