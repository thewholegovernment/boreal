import type {Environment} from '../environment'
import {forgeClosed} from '../survival/merchants'
import {distance,length,next,places,type Place} from './lanes'
import {roster,destination,type Resident} from './roster'
import type {Action} from './types'

export const angle=(rad:number)=>Math.atan2(Math.sin(rad),Math.cos(rad))
const {min,max,abs,atan2}=Math
type Clear=(x:number,z:number)=>boolean
interface Body {x:number;z:number}

// An actor occupies one directed street, with progress measured in metres.
// On a weather diversion finish that link or reverse it, whichever is nearer.
// Movement, the planted boot and the stride sound share the same odometer.
class Walker {
  from:Place
  to:Place
  goal:Place
  progress=0
  stride=0
  yaw=0
  x=0
  z=0
  sideX=0
  sideZ=0
  hidden=true
  action:Action='idle'
  task:Action='idle'
  constructor(public person:Resident){
    this.from=this.to=this.goal=person.home
  }

  update(dt:number,minute:number,storm:boolean,jump:boolean){
    const {person}=this,{visits}=person
    let i=visits.length-1
    while(i>0&&visits[i].at>minute)i--
    const visit=visits[i],goal=destination(person,visit,storm)
    const load=goal===visit.to&&!storm?visit.load:undefined
    const speed=person.pace*(load==='crate'?.74:load?.87:1)
    if(jump){
      this.to=this.from=destination(person,visits[max(0,i-1)],storm)
      this.progress=this.sideX=this.sideZ=this.stride=0
      // Reconstruct a departure at the normal .45 game minutes / second.
      dt=(minute-visit.at)/.45
    }else if(goal!==this.goal&&this.from!==this.to){
      const left=length(this.from,this.to)-this.progress
      if(distance(this.from,goal)+this.progress<distance(this.to,goal)+left){
        const k=this.from;this.from=this.to;this.to=k
        this.progress=left
      }
    }
    this.goal=goal
    let travel=dt*speed
    while(travel>0){
      if(this.from===this.to){
        if(this.to===goal)break
        this.to=next(this.from,goal)
      }
      const d=length(this.from,this.to),m=min(d-this.progress,travel)
      this.progress+=m
      this.stride+=m
      travel-=m
      if(this.progress>=d-1e-7){
        this.from=this.to
        this.progress=0
      }
    }
    const a=places[this.from],b=places[this.to],walking=this.from!==this.to
    const f=walking?this.progress/length(this.from,this.to):0
    this.x=a.x+f*(b.x-a.x)
    this.z=a.z+f*(b.z-a.z)
    const yaw=walking?atan2(b.x-a.x,b.z-a.z):a.yaw
    this.hidden=!walking&&this.from===person.home
    this.yaw=jump||this.hidden||this.from===person.home&&this.progress<.22?yaw:
      this.yaw+max(-dt*6,min(dt*6,angle(yaw-this.yaw)))
    this.task=walking?load??'walk':goal===visit.to?visit.action:'idle'
    // Let a worker finish turning at a station before bringing out a tool.
    this.action=!walking&&abs(angle(this.yaw-yaw))>.08?'idle':this.task
  }

  pass(dt:number,player:Body,others:Walker[],open:Clear){
    if(this.hidden||this.from===this.to){this.sideX=this.sideZ=0;return}
    const a=places[this.from],b=places[this.to],d=length(this.from,this.to)
    const u=(b.x-a.x)/d,v=(b.z-a.z)/d
    let target=0
    // Keep right for oncoming traffic. Give a stationary traveller a
    // little more room. The player never acquires a new collision wall.
    for(let i=-1;i<others.length;i++){
      const other=others[i]
      if(i>=0&&(other===this||other.hidden))continue
      const p=i<0?player:other
      const dx=p.x-this.x,dz=p.z-this.z
      if(abs(dx)>2.2||abs(dz)>2.2)continue
      const across=dx*v-dz*u,along=dx*u+dz*v
      const gap=i<0||other.from===other.to?.7:.42
      if(abs(across)<gap&&along>-.8&&along<2.1){
        target=(across>.1?-gap:gap)*min(1,2.1-along,2*(along+.8))
      }
    }
    // Ease in world space so the offset doesn't pivot across a pedestrian
    // on a sharp turn. Tuck back into the lane before reaching a work spot.
    const ease=min(1,dt*4)
    this.sideX+=ease*(v*target-this.sideX)
    this.sideZ+=ease*(-u*target-this.sideZ)
    if(abs(this.sideX)+abs(this.sideZ)<.01)return
    let r=this.to===this.goal?min(1,(d-this.progress)*1.12):1
    // Anticipate the corners of barrels and counters. A blocked sidestep
    // ahead limits the offset progressively on approach.
    for(let j=0;j<=6;j++){
      const look=min(j*.135,d-this.progress)
      const x=this.x+u*look,z=this.z+v*look
      let free=r
      while(free>0&&!open(x+free*this.sideX,z+free*this.sideZ))free=max(0,free-.1)
      r=min(r,free+look*1.1)
      if(!r||look>=d-this.progress)break
    }
    this.sideX*=r;this.sideZ*=r
    this.x+=this.sideX;this.z+=this.sideZ
  }
}

export function routine(open:Clear){
  const actors:Walker[]=[]
  let day=-1,last=-Infinity,clock=-Infinity,storm=false,frozen=false
  function run(t:number,e:Environment,p:Body){
    const date=e.year*365+e.day,minute=e.hour*60,dt=t-last
    const jump=date!==day||dt<0||dt>3||minute<clock||minute-clock>max(.001,dt*2)
    const chill=e.ice>.42||e.snow>.25||e.winter>.8
    if(day!==date||chill!==frozen){
      day=date;frozen=chill
      roster(day,chill).forEach((r,i)=>{
        if(actors[i])actors[i].person=r
        else actors.push(new Walker(r))
      })
    }
    // Hector returns as soon as the forge can reopen. Everyone else
    // waits out the trailing showers before taking to the streets.
    const shut=forgeClosed(e)
    storm=shut||!jump&&storm&&max(e.rain,e.snowfall,e.wind)>.43
    for(const actor of actors)actor.update(dt,minute,actor.person.trade==='smith'?shut:storm,jump)
    for(const actor of actors)actor.pass(jump?0:dt,p,actors,open)
    last=t;clock=minute
    return jump?-1:dt
  }
  return {actors,run}
}
