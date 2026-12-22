import {smooth,clamp,mix,forecast,groundNormals,conditions,type Weather} from './climate'

// Local solar time at 48° N. All quantities here are independent of Three.js.
// A 365-day calendar and deterministic fronts let seasonal tests repeat.
const {sin,cos,acos,tan,PI}=Math
const latitude=48*PI/180
export class Environment {
  day=231 // one-based day of year
  year=1765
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
  spring=0
  autumn=0
  winter=0
  leaves=0
  leafFall=0
  weather:Weather='clear'
  automatic=true
  intensity=1
  temperature=0 // Celsius
  bearing=90 // wind travels clockwise from north
  wind=0
  windX=0
  windZ=0
  rain=0
  snowfall=0
  cloud=0
  fog=0
  thunder=0
  flash=0
  ice=0
  snow=0
  wetness=0
  pools=0 // shallow standing rainwater, sampled from survival history
  private seconds=0
  get motionTime(){return this.seconds}
  private target?:number
  constructor(){this.seek(this.day)}
  get sunset(){return 12+this.dayLength/2}
  get sunrise(){return 12-this.dayLength/2}
  get date(){return this.day+this.hour/24}
  get daylightRemaining(){return Math.max(0,this.sunset-Math.max(this.hour,this.sunrise))}
  get precipitation(){return this.rain+this.snowfall}
  get windSpeed(){return this.wind*22} // m/s
  setHour(hour:number){
    this.target=undefined
    this.hour=((hour%24)+24)%24
    this.compute()
  }
  seek(day:number){
    this.day=Math.floor(Math.max(1,Math.min(365,day)))
    Object.assign(this,groundNormals(this.date))
    this.compute()
    if(this.automatic)this.wetness=Math.max(this.wetness,this.rain*.85)
  }
  setWeather(weather:Weather,intensity=1){
    this.automatic=false
    Object.assign(this,{weather,intensity},conditions(weather,intensity))
    this.compute()
  }
  toggleLight(){
    const dark=this.target!==undefined?this.target>15:this.dusk>.48
    this.target=dark?14.25:this.sunset+.28
  }
  advance(seconds:number){
    this.seconds+=seconds
    if(this.target!==undefined){
      const diff=(this.target-this.hour+36)%24-12
      this.hour=(this.hour+diff*(1-Math.exp(-2*seconds))+24)%24
      if(Math.abs(diff)<.004)this.setHour(this.target)
      this.compute()
      return
    }
    // Bound integration error at accelerated clock speeds.
    const elapsed=seconds*this.speed/60,n=Math.max(1,Math.ceil(elapsed*4))
    const dt=elapsed/n
    for(let i=0;i<n;i++){
      this.hour+=dt
      if(this.hour>=24){
        this.hour-=24
        if(++this.day>365){this.day=1;this.year++}
      }
      this.compute()
      if(this.automatic && dt)this.accumulate(dt)
    }
  }
  private accumulate(hours:number){
    const baseline=groundNormals(this.date)
    const melt=Math.min(this.snow,Math.max(0,this.temperature)*.0014*hours)
    const dry=(.008+.003*Math.max(this.temperature,0))*(1-this.cloud*.8)
    this.wetness=clamp(mix(this.wetness,baseline.wetness,hours*.032)+melt*3+hours*(this.rain*.35-dry))
    this.snow=clamp(mix(this.snow,baseline.snow,hours*.012)+hours*this.snowfall*.034-melt)
    this.ice=clamp(mix(this.ice,baseline.ice,hours*.01)-hours*this.temperature*.00037)
  }
  private compute(){
    const d=this.date
    const declination=.4091*sin(2*PI*(d-81)/365)
    const angle=(this.hour-12)*PI/12
    this.dayLength=24*acos(-tan(latitude)*tan(declination))/PI
    this.sunX=-sin(angle)*cos(declination)
    this.sunY=sin(latitude)*sin(declination)+cos(latitude)*cos(declination)*cos(angle)
    this.sunZ=sin(latitude)*cos(declination)*cos(angle)-cos(latitude)*sin(declination)
    this.daylight=smooth(-.16,.23,this.sunY)
    this.dusk=1-this.daylight
    this.golden=smooth(-.115,.055,this.sunY)*(1-smooth(.06,.43,this.sunY))
    this.moon=smooth(-.09,-.34,this.sunY)
    this.spring=smooth(60,106,d)*(1-smooth(122,168,d))
    this.winter=1-smooth(58,121,d)+smooth(284,345,d)
    this.autumn=smooth(232,294,d)*(1-smooth(314,340,d))
    this.leafFall=smooth(265,314,d)*(1-smooth(327,362,d))
    this.leaves=smooth(91,146,d)*(1-smooth(271,317,d))
    if(this.automatic)Object.assign(this,forecast(d))
    this.windX=sin(this.bearing*PI/180)*this.wind
    this.windZ=-cos(this.bearing*PI/180)*this.wind
    const pulse=(this.seconds+.61*sin(.28*this.seconds))%13.1
    this.flash=this.thunder*(Math.exp(-24*Math.abs(pulse-4))+.64*Math.exp(-14*Math.abs(pulse-4.23)))
  }
}
