import {exposure,trailAir,trailWind,runoff,upland,type Reach} from '../crossing/basin'
import type {Environment} from '../environment'
import type {Camp} from './camp'
import {clamp,mix,smooth} from '../climate'

export type Work='idle'|'walk'|'run'|'heavy'|'labor'|'warm'|'rest'|'sleep'
export interface Context {
  onMinute?:(now:number)=>void
  camps?:readonly Camp[]
  rings?:readonly Camp[]
  nearCamp?:Camp
  inBedroll?:boolean
  windbreak?:number
  basin?:Reach
  local?:Environment
  trail?:Environment
  aspect?:number
  away?:boolean
  sheltered?:boolean
  wading?:number
  inside:boolean
  tavern?:boolean
  fireDistance:number // metres to the nearer fire in the current space
  work:Work
  rescue?:'cook'|'boil'|'return'
  load:number // fraction of the carried weight limit
}
export interface Fire {
  fuel:number // minutes of fuel at nominal burn
  intensity:number
  embers:number
}

// Long-term needs are points per simulated hour. Sprint and swing costs use
// real seconds so the day length can change independently of the controls.
export const tuning={
  hunger:2.65, thirst:3.65, fatigue:4.25, sleep:11,
  sprint:6, labor:5, haul:2, recovery:9,
  kindling:30, log:120, capacity:720
}
// Shared by the trail forecast and the live simulation. Exhaustion can
// cause injury but, unlike the other three, does not stop accelerated work.
export const critical={warmth:14,thirst:95,hunger:98,fatigue:98} as const

const points=(n:number)=>Math.max(0,Math.min(100,n))
const empty=():Fire=>({fuel:0,intensity:0,embers:0})
export function ignite(f:Fire){
  if(f.fuel>0)return false
  f.fuel=tuning.kindling
  f.intensity=.36
  f.embers=1
  return true
}
export function refuel(f:Fire){
  if((!f.fuel&&!f.embers)||f.fuel+tuning.log>tuning.capacity)return false
  f.fuel+=tuning.log
  f.intensity=Math.max(.3,f.intensity)
  f.embers=1
  return true
}
export function extinguish(f:Fire){
  if(!f.fuel&&!f.embers)return false
  Object.assign(f,empty())
  return true
}
export const canCook=(f:Fire)=>f.fuel>0&&f.intensity>=.26
export const heatRadius=(f:Fire)=>2+3*f.intensity
// Facing +Z at yaw zero. A northerly bearing of travel (0°) sends the
// wind straight into that opening. Wind from behind still curls around it.
export function canvasExposure(yaw:number,env:Environment){
  return .55+.3*Math.cos(yaw+env.bearing*Math.PI/180)
}

const openFire=(e:Environment,aspect=0)=>.52*trailWind(e.wind,aspect)+1.6*e.rain+.55*e.snowfall
function burn(f:Fire,m:number,exposure:number){
  if(f.fuel>0){
    const target=(.36+.64*smooth(0,320,f.fuel))*smooth(0,14,f.fuel)/(1+exposure)
    f.intensity=mix(f.intensity,target,1-Math.exp(-m/5))
    f.fuel=Math.max(0,f.fuel-m*(.64+.5*f.intensity+exposure))
    if(!f.fuel)f.intensity=0
  }else if(f.embers)f.embers=Math.max(0,f.embers-m*(1+exposure)/24)
}

const effort:Record<Work,number>={idle:0,walk:.32,run:1,heavy:.78,labor:.84,warm:0,rest:0,sleep:0}
export class Survival {
  health=100
  hunger=16
  thirst=12
  fatigue=10
  warmth=84
  stamina=100
  wetness=0
  insulation=.65
  indoorTemp=12
  minutes=0
  hearth=empty()
  camp=empty()
  rate=1
  invulnerable=false
  unlimited=false
  cause=''
  private winded=false
  // Consecutive time in each dangerous condition, in hours. Brief relief
  // reduces exposure gradually rather than restarting the grace period.
  private dry=0
  private starved=0
  private freezing=0
  private exhausted=0

  get maxStamina(){
    return 100-38*smooth(28,100,this.fatigue)-18*smooth(45,98,this.hunger)-14*smooth(45,98,this.thirst)
  }
  get canRun(){return this.unlimited||(!this.winded&&this.stamina>0&&this.fatigue<99)}
  get canWork(){return this.unlimited||(!this.winded&&this.stamina>0)}
  get speedFactor(){
    return 1-.16*smooth(50,10,this.health)-.19*smooth(78,100,this.fatigue)
      -.09*smooth(68,98,this.thirst)-.08*smooth(70,100,this.hunger)
      -.12*smooth(38,4,this.warmth)-(this.winded&&!this.unlimited ? .12 : 0)
  }
  get thermal(){
    return this.warmth>=68?'Comfortable':this.warmth>=48?'Cool':
      this.warmth>=28?'Cold':this.warmth>=12?'Freezing':'Hypothermic'
  }
  private activeFire(c?:Context){
    return c?.nearCamp?.fire??(c?.away&&c.basin?c.basin.fire:c?.inside?this.hearth:this.camp)
  }
  get danger(){return this.dangerDuring()}
  // A confirmed walk home can continue through danger. Only the automatic
  // stop is waived. Exposure, injury and death still run on every step.
  private dangerDuring(c?:Context){
    if(this.cause)return this.cause
    if(c?.rescue==='return'&&c.away&&c.work==='walk')return ''
    const fire=this.activeFire(c)
    const remedy=c?.work==='idle'&&canCook(fire)?c.rescue:undefined
    if(this.warmth<=critical.warmth&&!(c?.work==='warm'&&(c.tavern||fire.intensity>0)))return 'Seek warmth'
    if(this.thirst>=critical.thirst&&remedy!=='boil')return 'Drink water'
    if(this.hunger>=critical.hunger&&remedy!=='cook')return 'Eat something'
    return ''
  }
  eat(nutrition:number,hydration=0){
    this.hunger=points(this.hunger-nutrition)
    this.thirst=points(this.thirst-hydration)
  }

  // One clock for sunlight, weather, fires and the body. Re-check danger
  // every simulated minute at most, even across an entire night in one call.
  step(env:Environment,seconds:number,c:Context,fastMinutes?:number){
    if(this.cause)return 0
    if(this.health<=0&&!this.invulnerable){this.cause='Exposure';return 0}
    const fast=fastMinutes!==undefined
    const speed=env.speed
    const minutes=fastMinutes??seconds*speed
    const n=Math.max(1,Math.ceil(minutes)),m=minutes/n
    let elapsed=0
    if(fast){
      env.setHour(env.hour) // cancel a pending developer lighting transition
      env.speed=minutes/(seconds||1)
    }
    for(let i=0;i<n;i++){
      if(fast&&this.dangerDuring(c))break
      env.advance((seconds||(fast?1:0))/n)
      if(c.local&&c.basin){
        upland(env,c.local)
        if(m){
          runoff(c.basin,c.local,m)
          // The projecting roof shields the lee of the fireplace.
          burn(c.basin.fire,m,.16*c.local.wind+.22*c.local.rain+.11*c.local.snowfall)
        }
      }
      if(c.trail)trailAir(c.away&&c.local?c.local:env,c.trail,c.aspect??0)
      const previous=Math.floor(this.minutes)
      this.minutes+=m
      // Fractional frame steps can land just short of a whole minute.
      // Align the personal clock and every minute-based system together.
      const boundary=Math.round(this.minutes)
      if(Math.abs(this.minutes-boundary)<1e-8)this.minutes=boundary
      if(c.onMinute&&Math.floor(this.minutes)>previous)c.onMinute(previous+1)
      elapsed+=m
      if(m>0){
        burn(this.hearth,m,0)
        burn(this.camp,m,openFire(env))
        // Field rings are outside the fly. Burn each once, even when its
        // scene is unloaded or the player is asleep in another watershed.
        if(c.camps?.length)for(const site of c.camps){
          if(!site.ring||(!site.fire.fuel&&!site.fire.embers))continue
          const air=site.region==='crossing'&&c.local?c.local:env
          burn(site.fire,m,openFire(air,site.region==='crossing'?exposure(site.x,site.z):0))
        }
        if(c.rings?.length)for(const site of c.rings){
          if(site.fire.fuel||site.fire.embers)burn(site.fire,m,openFire(env))
        }
        this.exposure(env,c,m)
      }
      this.energy(c,seconds/n,fast,m)
      if(this.cause)break
    }
    env.speed=speed
    if(c.local)c.local.speed=speed
    return elapsed
  }

  private exposure(home:Environment,c:Context,m:number){
    const env=c.trail??(c.away&&c.local?c.local:home)
    const h=m/60, sleeping=c.work==='sleep',resting=c.work==='rest'
    const work=effort[c.work]*(1+.42*clamp(c.load))
    const fire=this.activeFire(c)
    const heat=c.tavern?(c.work==='warm'?.8:.18):(fire.intensity+fire.embers*.055)*smooth(heatRadius(fire),.7,c.fireDistance)
    // The cabin keeps its heat briefly after the flame dies. Both the room
    // and the outside fire continue evolving while the player is elsewhere.
    const room=home.temperature+3+this.hearth.intensity*Math.max(5,23-home.temperature)
    this.indoorTemp=mix(this.indoorTemp,room,1-Math.exp(-m/(room>this.indoorTemp?35:85)))
    const air=c.tavern?Math.max(17,env.temperature):c.inside?this.indoorTemp:env.temperature
    const camp=c.nearCamp
    const canvas=c.sheltered&&camp?.cover
    const bedding=sleeping&&camp?.bed&&c.inBedroll
    const lee=camp?1-.55*clamp(c.windbreak??0):1
    const opening=canvas?canvasExposure(camp.yaw,env):c.sheltered?.15:1
    const wind=c.inside||c.tavern?0:env.wind*lee*opening
    const soak=c.inside||c.sheltered?0:env.rain*.026+env.snowfall*.006+(c.wading||0)*.36
    const dry=.002+.01*smooth(0,23,air)*(1-smooth(0,.01,soak))+.045*heat
    this.wetness=mix(this.wetness,100*soak/(soak+dry),1-Math.exp(-m*(soak+dry)))
    const wet=this.wetness/100
    const clothing=13*this.insulation*(1-.8*wet)
    const chill=wind*(10-4*this.insulation+6*wet)+10*wet
    // Damp wool gives less insulation. Canvas stops precipitation but
    // provides no bed warmth on its own.
    const blanket=bedding?2.6*(1-.65*wet):sleeping&&(c.inside||c.sheltered&&!camp)?3:0
    const felt=air+clothing+blanket-chill+work*6+heat*(c.work==='warm'?43:30)
      -4*smooth(74,100,this.hunger)
    // A subzero equilibrium lets very low temperatures cool the body
    // faster. The stored value itself never goes below zero.
    const target=Math.min(100,72+3.4*(felt-13))
    const warming=target>this.warmth
    const speed=warming?1+heat*3+(c.work==='warm'?3*heat:0):this.rate
    this.warmth=points(mix(this.warmth,target,1-Math.exp(-m*speed/98)))

    const cold=smooth(55,14,this.warmth)
    this.hunger=points(this.hunger+h*this.rate*(tuning.hunger*(sleeping ? .52 : 1)+work*2.7+cold*1.6))
    this.thirst=points(this.thirst+h*this.rate*(tuning.thirst*(sleeping ? .62 : 1)+work*3.4+Math.max(0,air-21)*.23))
    if(sleeping){
      const comfort=c.inside||c.tavern?1:bedding?(canvas?.87:.8):c.sheltered?.9:.72
      const quality=(1-.6*cold)*comfort*(1-.38*smooth(54,97,this.hunger))*(1-.42*smooth(55,96,this.thirst))
      this.fatigue=points(this.fatigue-h*tuning.sleep*quality)
    }else if(resting||c.work==='warm'){
      this.fatigue=Math.min(this.fatigue,Math.max(35,this.fatigue-h*3))
    }else this.fatigue=points(this.fatigue+h*this.rate*(tuning.fatigue+2.8*work))
    this.injury(h,sleeping,resting)
  }

  private injury(h:number,sleeping:boolean,resting:boolean){
    this.dry=Math.max(0,this.dry+(this.thirst>96?h:-2*h))
    this.starved=Math.max(0,this.starved+(this.hunger>critical.hunger?h:-3*h))
    this.freezing=Math.max(0,this.freezing+(this.warmth<12?h:-3*h))
    this.exhausted=Math.max(0,this.exhausted+(this.fatigue>critical.fatigue?h:-3*h))
    const water=this.thirst>96?12*smooth(.5,1.5,this.dry):0
    const food=this.hunger>critical.hunger?4*smooth(6,9,this.starved):0
    const cold=this.warmth<12?(10+18*smooth(12,0,this.warmth))*smooth(.16,.5,this.freezing):0
    const sleep=this.fatigue>critical.fatigue?4*smooth(2,5,this.exhausted):0
    const worst=Math.max(water,food,cold,sleep)
    if(worst&&!this.invulnerable){
      this.health=points(this.health-h*this.rate*(water+food+cold+sleep))
      if(!this.health)this.cause=worst===cold?'Hypothermia':worst===water?'Dehydration':worst===food?'Starvation':'Exhaustion'
    }else if(this.hunger<65&&this.thirst<65&&this.warmth>58&&this.fatigue<75){
      this.health=points(this.health+h*(sleeping?1.3:resting ? .6 : this.fatigue<35 ? .14 : 0))
    }
  }

  private energy(c:Context,s:number,fast:boolean,m:number){
    const max=this.maxStamina
    if(this.unlimited){this.winded=false;this.stamina=max;return}
    const cost=c.work==='run'?tuning.sprint:c.work==='heavy'?tuning.haul:c.work==='labor'?tuning.labor:0
    if(cost)this.stamina-=cost*(1+clamp(c.load)*.4)*(fast?m*.5:s)
    else{
      const condition=(1-.64*smooth(40,100,this.thirst))*(1-.5*smooth(40,100,this.hunger))
        *(1-.5*smooth(38,100,this.fatigue))*(1-.38*smooth(55,0,this.warmth))
      const rate=c.work==='walk' ? .54-clamp(c.load)*.34 : 1
      this.stamina+=tuning.recovery*condition*rate*(fast?m:s)
    }
    this.stamina=Math.max(0,Math.min(max,this.stamina))
    if(!this.stamina)this.winded=true
    if(this.stamina>=.35*max)this.winded=false
  }
}
