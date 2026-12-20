// Local solar time at 48° N. All quantities here are independent of Three.js.
const {sin,cos,acos,tan,PI}=Math
const latitude=48*PI/180
function smooth(a:number,b:number,x:number){
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
  return t*t*(3-2*t)
}
export class Environment {
  day=231 // one-based day of the year
  hour=14.25
  speed=1 // simulated minutes per real second
  sunX=0
  sunY=0
  sunZ=0
  daylight=0
  dusk=0
  golden=0
  moon=0
  dayLength=0
  private target?:number
  constructor(){this.compute()}
  get sunset(){return 12+this.dayLength/2}
  get sunrise(){return 12-this.dayLength/2}
  setHour(hour:number){
    this.target=undefined
    this.hour=((hour%24)+24)%24
    this.compute()
  }
  toggleLight(){
    const dark=this.target!==undefined?this.target>16:this.dusk>.48
    this.target=dark?14.25:this.sunset+.28
  }
  advance(seconds:number){
    if(this.target!==undefined){
      const diff=(this.target-this.hour+36)%24-12
      this.hour=(this.hour+diff*(1-Math.exp(-2*seconds))+24)%24
      if(Math.abs(diff)<.004)this.setHour(this.target)
    }else{
      const hours=this.hour+seconds*this.speed/60
      this.day=(this.day-1+Math.floor(hours/24))%365+1
      this.hour=hours%24
    }
    this.compute()
  }
  private compute(){
    const declination=.4091*sin(2*PI*(this.day+this.hour/24-81)/365)
    const angle=(this.hour-12)*PI/12
    this.dayLength=24*acos(-tan(latitude)*tan(declination))/PI
    this.sunX=-sin(angle)*cos(declination)
    this.sunY=sin(latitude)*sin(declination)+cos(latitude)*cos(declination)*cos(angle)
    this.sunZ=sin(latitude)*cos(declination)*cos(angle)-cos(latitude)*sin(declination)
    this.daylight=smooth(-.16,.23,this.sunY)
    this.dusk=1-this.daylight
    this.golden=smooth(-.115,.055,this.sunY)*(1-smooth(.06,.43,this.sunY))
    this.moon=smooth(-.09,-.34,this.sunY)
  }
}
