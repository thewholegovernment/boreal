// Protected clearings and feeding paths are geographic data, available in
// the worker without creating actors, inventories, clocks or meshes.
import type {Range} from '../survival/ranges'
import type {Run} from '../survival/runs'
import type {HarvestPlacement} from '../survival/homeHarvests'
import {seed} from '../survey/land'

const region='crossing'
export const warrens:Run[]=[
  {region,id:'rush',x:93,z:546,yaw:0,name:'Reed margin',hint:'Up the low road from the flats, beside the reed pool.'},
  {region,id:'coppice',x:-435,z:-277,yaw:0,name:'Ash coppice',hint:'Above the fork at Old Burn, just off the cut road.'},
  {region,id:'larches',x:-281,z:614,yaw:0,name:'Larch gate',hint:'By the north entrance to Fir Cathedral.'},
  {region,id:'drift',x:-205,z:-411,yaw:0,name:'Drift bank',hint:'East of the Long Lake turn on the west shore.'},
  {region,id:'hazel',x:390,z:116,yaw:0,name:'Hazel gap',hint:'Along the last bend before Birch Vale.'},
  {region,id:'shoulder',x:525,z:-217,yaw:0,name:'Granite foot',hint:'Below the first switchback on the Granite stair.'}
]
const feeding:[string,number,number][]=[
  ['albion',-399,208],['pasture',-362,168],['clover',-265,112],['new-shoots',-348,-276],
  ['still',-605,-583],['pines',-307,522],['freight',-178,751],['clearcut',-127,54],
  ['blue',-170,-540],['chute',-80,-873],['east',143,-429],['cedars',266,-446],
  ['vale-east',444,182],['paper',213,26],['willow',228,466],['south',220,792],
  ['reed',55,623],['stone',613,-300],['ridge',351,-168],['lost',-744,326],
  ['broken',-665,955],['spring',630,473],['runout',812,-744],['knoll',105,182]
]
export const game:Range[]=[
  ...warrens.map(({id,x,z}):Range=>({region,id,species:'hare',buck:false,
    path:[[x-5,z+2],[x-2,z+1],[x,z+.6],[x+3,z],[x+5,z-2]]})),
  ...feeding.map(([id,x,z],i):Range=>({region,id,species:'deer',buck:i%3===0,
    herd:id==='albion'||id==='vale-east'?id:undefined,
    path:[[x-9,z-3],[x-4,z-2],[x,z+1],[x+3,z+2],[x+7,z+5]]}))
]
// A pair of widely separated candidates per 24 m cell. Stable identities
// survive changes of the resident window, even after processing a tree.
export function candidates(i:number,j:number):HarvestPlacement[]{
  const id=(i+64)*256+(j+64)
  const a=seed(i,j),b=seed(j,i+283)
  const one:HarvestPlacement=[a%5<2?'tree':'branches',100000+id,i*24+3+a%67/10,j*24+3+(a>>>10)%173/10,a*.014]
  const two:HarvestPlacement=[b%4===0?'branches':b%3?'mushrooms':'berries',200000+id,i*24+14+b%67/10,j*24+3+(b>>>9)%166/10,b*.031]
  return [one,two]
}

export const clearings:[number,number,number][]=[
  [-399,204,6],[-412,-272,8],[-198,-405,6],[-610,-626,5],[151,-384,6],[120,523,6],
  [-296,661,5],[649,-330,7],[664,-333,7],[677,-331,6],[-114,-816,9],
  [256,845,5],[321,894,6],[46,301,6]
]
export function protectedGround(x:number,z:number){
  for(const [a,b,r] of clearings)if(Math.abs(a-x)<r&&Math.abs(b-z)<r)return true
  for(const {path} of game)if(Math.abs(x-path[2][0])<11&&Math.abs(z-path[2][1])<7){
    for(const [a,b] of path)if((x-a)**2+(z-b)**2<9.8)return true
  }
  return false
}

// Rod stances are named after visible banks. Reserve the backswing as well
// as the little strip of gravel where the character plants his feet.
export const pools:[string,string,number,number,number][]=[
  ['spar','Spar beach',-188.37,-408,1.57],['shingle','East shingle',82.27,-389,-1.57],
  ['loon','Loon point',73.4,-528,-1.57],['chasm','Slates',-75.78,-680,1.57],
  ['mirror','Mirror Ponds',-622,-614,-1.57],['still','Stillwater',-794,-843,-1.57],
  ['sawyer','Sawyers’ pool',245.83,702,-1.57],['bullrush','Flags',-4.35,189,1.57],
  ['bend','Mill bend',384.43,941,1.57]
]
for(const [,,x,z] of pools)clearings.push([x,z,3])
