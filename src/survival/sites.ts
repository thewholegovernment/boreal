import type {FishingBank} from './fishingBanks'
import type {Camp,Drop} from './camp'
export interface Position { x:number; z:number }
export interface Stand extends Position {yaw:number}
export interface Site extends Position {
  id:string
  bank?:FishingBank
  camp?:Camp
  drop?:Drop
  kind:'fish'|'bundle'|'haul'|'journey'|'bed'|'bench'|'chest'|'fire'|'exit'|'rack'|'tree'|'branches'|'berries'|'mushrooms'|'trunk'|'log'|'door'|'block'|'pile'|'water'
  stand?:Stand
  disabled?:boolean
}
