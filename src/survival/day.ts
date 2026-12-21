import {tendLine,type Line} from './trapline'
import type {Position} from './sites'
import type {Wildlife} from './wildlife'
import {newReach,upland,type Region} from '../crossing/basin'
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
  wildlife:Wildlife={}
  line:Line={sets:[],rack:null}
  observer?:Position
  fishing:Record<string,{attempts:number,returns:number[]}>={}
  spoiled=0
  camps:Camp[]=[]
  drops:Drop[]=[]
  // Re-evaluated at the player's feet after movement and on load.
  nearCamp?:Camp
  inBedroll=false
  windbreak=0
  sheltered=false
  wading=0
  get away(){return this.region==='crossing'}
  get air(){return this.away?this.upstream:this.env}
  get storage(){return [this.stores.chest,this.reach.fork,this.reach.landing,...this.camps.map(c=>c.stock)]}
  get water(){return this.stores.water}
  set water(n:number){this.stores.water=n}
  boiled=true
  get load(){return this.stores.weight/this.stores.capacity}
  fireDistance=Infinity
  constructor(){
    this.env.speed=.45
    this.env.seek(247)
    this.env.setHour(8)
    upland(this.env,this.upstream)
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
    const start=this.body.minutes
    const elapsed=this.body.step(this.env,seconds,{
      onMinute:this.line.rack||this.line.sets.length?
        now=>tendLine(this,now,travelling||this.inside?undefined:this.observer):undefined,
      inside:this.inside,fireDistance:travelling?Infinity:this.fireDistance,load:this.load,work,rescue,
      camps:this.camps,nearCamp:travelling?undefined:this.fieldCamp,inBedroll:!travelling&&this.inBedroll,windbreak:this.windbreak,
      basin:this.reach,local:this.upstream,away:this.away,sheltered:!travelling&&this.sheltered,wading:travelling?0:this.wading
    },minutes)
    // All food deadlines are whole minutes on the survival clock. A long
    // rest or a journey ages the larder and distant caches as well.
    if(Math.floor(start)!==Math.floor(this.body.minutes))
      this.spoiled+=this.stores.expire(this.storage,this.body.minutes)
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
