import {newMarket} from './market'
import {newChanges,tendChanges} from '../changing/history'
import type {Conversations} from '../folk/memory'
import {newExpedition} from './expedition'
import {newWoodland,tendWoodland} from './woodland'
import {tendFood} from './larder'
import {tendLine,type Line} from './trapline'
import type {Position} from './sites'
import type {Wildlife} from './wildlife'
import {newReach,upland,exposure,trailAir,type Region} from '../crossing/basin'
import {Stores} from './supplies'
import type {Camp,Drop} from './camp'
import {Survival,type Context,type Work} from './sim'
import {Environment} from '../environment'

export class Day {
  readonly body=new Survival()
  readonly stores=new Stores()
  readonly env=new Environment()
  inside=false
  region:Region='home'
  readonly reach=newReach()
  readonly upstream=new Environment()
  private readonly nearbyAir=new Environment()
  wildlife:Wildlife={}
  market=newMarket()
  conversations:Conversations={}
  changes=newChanges()
  woodland=newWoodland()
  woodRevision=0
  line:Line={sets:[],rack:null}
  observer?:Position
  fishing:Record<string,{attempts:number,returns:number[]}>={}
  spoiled=0
  expedition=newExpedition()
  camps:Camp[]=[]
  drops:Drop[]=[]
  // Re-evaluated at the player's feet after movement and on load.
  nearCamp?:Camp
  inBedroll=false
  windbreak=0
  ridge=0
  sheltered=false
  wading=0
  get away(){return this.region==='crossing'}
  get inTavern(){
    const p=this.observer
    return !!(this.away&&this.sheltered&&p&&Math.abs(p.x-354)<5.2&&Math.abs(p.z-970)<4)
  }
  get aspect(){return this.expedition.out?this.ridge:this.away&&this.observer?exposure(this.observer.x,this.observer.z):0}
  get air(){
    if(this.expedition.out||this.away&&this.observer)return this.nearbyAir
    return this.away?this.upstream:this.env
  }
  sampleAir(){
    this.env.pools=this.changes.home.pools
    upland(this.env,this.upstream)
    this.upstream.pools=this.changes.crossing.pools
    trailAir(this.expedition.out?this.env:this.upstream,this.nearbyAir,this.aspect)
  }
  get storage(){
    return [this.stores.chest,this.reach.fork,this.reach.landing,...this.camps.map(c=>c.stock),
      this.reach.winterPost,this.stores.larder,...this.expedition.camps.map(c=>c.stock)]
  }
  get water(){return this.stores.water}
  set water(n:number){this.stores.water=n}
  boiled=true
  get load(){return this.stores.weight/this.stores.capacity}
  fireDistance=Infinity
  constructor(){
    this.env.speed=.45
    this.env.seek(247)
    this.env.setHour(8)
    this.sampleAir()
    this.body.indoorTemp=this.env.temperature
  }
  private get fieldCamp(){
    return !this.inside&&this.nearCamp?.region===this.region?this.nearCamp:undefined
  }
  get fire(){return this.fieldCamp?.fire??(this.away?this.reach.fire:this.inside?this.body.hearth:this.body.camp)}
  get morning(){
    const dawn=this.env.sunrise+.25
    return Math.round((dawn-this.env.hour+(this.env.hour>=dawn?24:0))*60)
  }
  get days(){return 1+Math.floor((480+this.body.minutes)/1440)}
  advance(seconds:number,work:Work,minutes?:number,rescue?:Context['rescue'],travelling=false){
    const year=this.env.year
    const elapsed=this.body.step(this.env,seconds,{
      onMinute:now=>{
        if(this.line.rack||this.line.sets.length)
          tendLine(this,now,travelling||this.inside||this.expedition.out?undefined:this.observer)
        tendChanges(this,now)
        tendFood(this,now)
        // Two points per day in a worn coat, no charge while stored.
        if(now%720===0&&this.stores.equipped.coat){
          const gear=this.stores
          gear.durability.coat=Math.max(0,(gear.durability.coat??100)-1)
          this.body.insulation=gear.insulation
        }
        if(now%60===0)tendWoodland(this,now,travelling)
      },
      trail:this.expedition.out||this.away&&this.observer?this.nearbyAir:undefined,aspect:travelling?0:this.aspect,
      inside:this.inside,tavern:!travelling&&this.inTavern,fireDistance:travelling?Infinity:this.fireDistance,load:this.load,work,rescue,
      camps:this.camps,rings:this.expedition.camps,nearCamp:travelling?undefined:this.fieldCamp,inBedroll:!travelling&&this.inBedroll,windbreak:this.windbreak,
      basin:this.reach,local:this.upstream,away:this.away,sheltered:!travelling&&this.sheltered,wading:travelling?0:this.wading
    },minutes)
    // Retain timber and other permanent harvests. Only the year's edible
    // plants can bear again, each at its own opening date in resources.ts.
    if(year<this.env.year){
      this.changes.picked={}
      for(const id of Object.keys(this.stores.records)){
        if(/^(berries|mushrooms)-[0-9]+$/.test(id))delete this.stores.records[id]
      }
    }
    return elapsed
  }
  drink(stream=false){
    if(!stream&&!this.water)return false
    if(!stream)this.water--
    this.body.eat(0,stream?54:44)
    return true
  }
  fill(){
    this.water=3
    this.boiled=false
  }
}
