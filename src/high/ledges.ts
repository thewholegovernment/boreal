import {rng} from '../land'
import type {Rock} from '../rocks'
import {track} from './land'

// Three exposures of the same inclined bed. One narrow gap between the
// shoulders, then a taller split mass and a last blunt tooth by the turn.
// Half-buried fragments collect beneath the larger, frost-split faces.
const crowns=[
  [650,-327.31,2.37,4.27], [661.3,-332,2.87,7.04], [674,-334.43,2.23,4.9]
]
const stones:Rock[]=[]
for(const [x,z,r,h] of crowns){
  const rand=rng(Math.round(x*139))
  const place=(u:number,v:number,rad:number,rise:number)=>{
    if(track(u,v)<rad+1.74)return
    stones.push({x:u,z:v,y:0,rx:rad,rz:rad*(.72+.23*rand()),h:rise/.8,seed:Math.floor(u*971)})
  }
  for(const [dx,dz,w,size] of [[0,0,1,1],[-.78,.31,.61,.66],[.84,.1,.54,.79],
    [-.13,.81,.54,.42],[.7,.84,.44,.31],[1.17,.74,.39,.17],[-1.31,.71,.295,.14]]){
    place(x+r*dx,z+r*dz,r*w,h*size)
  }
  for(let n=0;n<47;n++){
    const a=rand()*6.28,gap=.84+rand()*.84,rad=(.12+rand()**2*.62)/gap
    place(x+1.3*r*gap*Math.cos(a),z+r*gap*Math.sin(a),rad,rad*(.38+rand()*.59))
  }
}

// The worker shifts whole rocks into a single tile. Their shade can cross
// its boundary, just like the shade of naturally placed slabs and trees.
export function outcrops(x0:number,z0:number,side:number,
  contact:(x:number,z:number,r:number,amount:number)=>void,local:Rock[]){
  if(x0>689||x0+side<630||z0> -310||z0+side< -350)return
  for(const stone of stones){
    const {x,z,rx}=stone
    contact(x,z,rx*1.67,.91)
    if(x>=x0&&x<x0+side&&z>=z0&&z<z0+side)local.push({...stone})
  }
}
