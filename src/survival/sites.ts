import type {FishingBank} from './fishingBanks'
import type {Camp,Drop} from './camp'
export interface Position { x:number; z:number }
export interface Stand extends Position {yaw:number}
export interface Site extends Position {
  run?:import('./runs').Run
  quarry?:import('./wildlife').Route
  print?:import('./wildlife').Track
  windfall?:number
  afterRain?:boolean
  id:string
  bank?:FishingBank
  camp?:Camp
  drop?:Drop
  kind:'trade'|'larder'|'hideFrame'|'run'|'animal'|'tracks'|'carcass'|'fish'|'bundle'|'haul'|'journey'|'bed'|'bench'|'chest'|'fire'|'exit'|'rack'|'tree'|'windfall'|'branches'|'berries'|'mushrooms'|'trunk'|'log'|'door'|'block'|'pile'|'water'
  stand?:Stand
  disabled?:boolean
}
