import {Stores} from './supplies'
import {Survival,type Work} from './sim'
import {Environment} from '../environment'

export class Day {
  readonly body=new Survival()
  readonly stores=new Stores()
  readonly env=new Environment()
  inside=false
  get water(){return this.stores.water}
  set water(n:number){this.stores.water=n}
  boiled=true
  get load(){return this.stores.weight/this.stores.capacity}
  fireDistance=Infinity
  constructor(){
    this.env.speed=.45
    this.env.seek(247)
    this.env.setHour(8)
    this.body.indoorTemp=this.env.temperature
  }
  get fire(){return this.inside?this.body.hearth:this.body.camp}
  get morning(){
    const dawn=this.env.sunrise+.25
    return Math.round((dawn-this.env.hour+(this.env.hour>=dawn?24:0))*60)
  }
  get days(){return 1+Math.floor((480+this.body.minutes)/1440)}
  advance(seconds:number,work:Work,minutes?:number,rescue?:'cook'|'boil'){
    return this.body.step(this.env,seconds,{inside:this.inside,fireDistance:this.fireDistance,load:this.load,work,rescue},minutes)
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
