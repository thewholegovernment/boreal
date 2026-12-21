import {newReach,upland,type Region} from '../crossing/basin'
import {Stores} from './supplies'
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
  sheltered=false
  wading=0
  get away(){return this.region==='crossing'}
  get air(){return this.away?this.upstream:this.env}
  get storage(){return [this.stores.chest,this.reach.fork,this.reach.landing]}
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
  get fire(){return this.away?this.reach.fire:this.inside?this.body.hearth:this.body.camp}
  get morning(){
    const dawn=this.env.sunrise+.25
    return Math.round((dawn-this.env.hour+(this.env.hour>=dawn?24:0))*60)
  }
  get days(){return 1+Math.floor((480+this.body.minutes)/1440)}
  advance(seconds:number,work:Work,minutes?:number,rescue?:Context['rescue']){
    return this.body.step(this.env,seconds,{
      inside:this.inside,fireDistance:this.fireDistance,load:this.load,work,rescue,
      basin:this.reach,local:this.upstream,away:this.away,sheltered:this.sheltered,wading:this.wading
    },minutes)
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
