export interface Position { x:number; z:number }
export interface Stand extends Position {yaw:number}
export interface Site extends Position {
  id:string
  kind:'journey'|'bed'|'bench'|'chest'|'fire'|'exit'|'rack'|'tree'|'branches'|'berries'|'mushrooms'|'trunk'|'log'|'door'|'block'|'pile'|'water'
  stand?:Stand
  disabled?:boolean
}
