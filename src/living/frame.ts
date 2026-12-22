import type {Group,Vector3} from 'three'
import type {Day} from '../survival/day'
import type {Quality} from '../world'
import type {Tree} from '../trees'

export type Call='loon'|'duck'|'wings'|'splash'|'beaver'|'chatter'|'knock'|'crow'|'rustle'|'hawk'|'hoof'|'bough'|'drip'
export interface Frame{
  day:Day
  player:Vector3
  t:number
  dt:number
  speed:number
  shot:boolean
  chop:boolean
  casting:boolean
  quality:Quality
  reset:boolean
  height:(x:number,z:number)=>number
  open:(x:number,z:number)=>boolean
  trees:readonly Tree[] // cached local sample, replaced every 8 m
  call:(kind:Call,x:number,z:number,strength?:number)=>void
}
export type Habitat=(parent:Group)=>(frame:Frame)=>void
