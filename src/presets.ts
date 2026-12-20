import type {Environment} from './environment'
import type {Weather} from './climate'
type Preset={
  label:string,day:number,hour:number,weather:Weather,
  temperature:number,wetness:number,snow?:number,ice?:number,bearing?:number
}
export const presets:Record<string,Preset>={
  summer:{label:'Clear summer afternoon',day:195,hour:14.5,weather:'clear',temperature:24,wetness:.06},
  mist:{label:'Misty autumn morning',day:278,hour:7.3,weather:'mist',temperature:6,wetness:.61},
  sunset:{label:'Autumn sunset',day:284,hour:17.12,weather:'clear',temperature:9,wetness:.17},
  storm:{label:'Summer thunderstorm',day:209,hour:15.3,weather:'storm',temperature:18,wetness:1,bearing:116},
  moon:{label:'Clear moonlit winter night',day:21,hour:23.5,weather:'clear',temperature:-18,wetness:.04,snow:.92,ice:.91},
  blizzard:{label:'Heavy winter snowstorm',day:14,hour:15.6,weather:'blizzard',temperature:-13,wetness:.03,snow:1,ice:.94,bearing:115},
  thaw:{label:'Spring thaw',day:111,hour:9.6,weather:'partly',temperature:5,wetness:.95,snow:.43,ice:.43},
  dusk:{label:'Winter dusk at the cabin',day:354,hour:16.28,weather:'snowfall',temperature:-9,wetness:.14,snow:.87,ice:.63,bearing:67}
}
// Keep the camera, location and objectives intact for like-for-like comparisons.
export function applyPreset(e:Environment,key:string){
  const p=presets[key]
  e.speed=0
  e.automatic=false
  e.day=p.day
  e.temperature=p.temperature
  e.wetness=p.wetness
  e.snow=p.snow??0
  e.ice=p.ice??0
  e.bearing=p.bearing??90
  e.setHour(p.hour)
  e.setWeather(p.weather)
}
