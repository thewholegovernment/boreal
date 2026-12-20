import type {Group} from 'three'
export type V=[number,number,number]
export type Stance='stand'|'crouch'|'kneel'|'knees'|'sit'|'bench'|'edge'|'lie'|'sleep'|'walk'|'run'|'sneak'|'stalk'|'wade'|'snow'|'laden'|'tired'|'limp'
export type Hold='fell'|'split'|'portion'|'carve'|'hone'|'whittle'|'draw'|'fine'|'tension'
export type Prop={id:string,key:string,pos:V,rot:V,r?:V,l?:V,scale?:V,illumination?:number,gripWeight?:number,
  hold?:Hold,transfer?:{from?:Hold,t:number},freeFit?:boolean}
export interface Pose {
  pelvis:V; body:V; head:V; right:V; left:V; footR:V; footL:V
  bootR:V; bootL:V; kneeR:V; kneeL:V
  elbowR?:V; elbowL?:V
  props:Prop[]
  target?:V
}
export type Cue={at:number,name:string}
export interface Request {
  action:string
  equipment?:string
  target?:Group
  position?:V
  orientation?:V
  workingHeight?:number
  posture?:Stance
  speed?:number
  repetitions?:number
  duration?:number
  interruptWhen?:()=>boolean
  onEvent?:(cue:Cue,cycle:number)=>void
  onComplete?:(reason:'finished'|'interrupted')=>void
}
export interface Clip {
  id:string; name:string; category:string; duration:number
  stance:Stance
  sample?:(p:Pose,t:number,request:Request)=>void
  events?:Cue[]
  mode?:'once'|'loop'|'hold'
  breaks?:number[]
  focus?:V
  zoom?:number
  view?:number
  equipment?:string
  entry?:string
  exit?:string
}
export function pose():Pose {
  return {pelvis:[0,.96,0],body:[0,0,0],head:[0,0,0],right:[-.32,.81,.18],left:[.32,.81,.18],
    footR:[-.12,.1,0],footL:[.12,.1,0],bootR:[0,0,0],bootL:[0,0,0],kneeR:[0,0,1],kneeL:[0,0,1],props:[]}
}
