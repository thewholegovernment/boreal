import {houses} from '../high/villageRoads'
import {workSpots} from './worksites'

export interface Point {x:number;z:number;yaw:number}
const p=(x:number,z:number,yaw=0)=>({x,z,yaw})
// Cottage thresholds, in the same order as the house plans. The last
// few steps behind each door are visual only. Private walls stay solid.
const doors=houses.filter(h=>h[0]==='house').map(([,x,z,,d])=>p(x,z+d/2+.4,Math.PI))
const [farm,orchard,forge,lane,west,garden,hill,court,riverside]=doors
const east=Math.PI/2,westward=-east,north=Math.PI
export const places={
  cellar:p(366.55,975.02),mat:p(354,972.98),byTable:p(352.96,973.14),
  millTurn:p(374.89,978),shed:p(367,1010.3),westPath:p(321,1001.88),
  westStep:p(311,994.9),along:p(315.69,994.81),little:p(315.92,987.44),gapWest:p(320.31,987.11),
  herbs:p(312,975.74),behind:p(325.82,972.61),laundry:p(309.01,937.64),washTurn:p(317.16,937.5),
  farm,orchard,forge,lane,west,garden,hill,court,riverside,
  ...workSpots,
  // Doorways and unoccupied ends of the counters leave a continuous aisle.
  inn:p(354,974),aisle:p(354,970),bar:p(354.75,967.6),keeper:p(356.52,967.55),
  stove:p(350.25,970.24,-.49),end:p(352.94,971.85,westward),
  supper:p(351.92,973.23,-1.87),bench:p(350.52,973.2,1.92),
  passage:p(355.9,970.71),greet:p(355.72,969.68,2.06),guest:p(357.2,969.63,-2.12),corner:p(357.89,972.93,-2.25),
  store:p(368.5,980.6),rug:p(368.52,977.41),scales:p(366.54,977.12),
  factor:p(369.38,974.99),order:p(370.33,976.95,-2.99),bales:p(366,978.77,1.83),
  // Well green, inn steps and the road down to the wharf.
  step:p(354,976),porch:p(350.46,976.84,.84),
  sign:p(347.54,978.55,1.38),green:p(350,980),pump:p(356.47,980,east),
  well:p(357.55,981.63,2.85),meet:p(354.4,982.46,1.3),talk:p(355.81,982.81,-1.84),
  rail:p(362.93,983.18,-2.73),cross:p(359,985),freight:p(365,987.4),
  yard:p(368.46,982.83,2.5),cases:p(371.53,982.44,north),
  cornerShop:p(374.08,982.15),bend:p(374,989.46),landing:p(380,989.9),
  dock:p(383.72,989.84,-.14),fork:p(389.43,989.96),pier:p(389.68,985.21,westward),
  fishBox:p(389.76,982.18,2.55),cleat:p(392.24,990.61,east),
  // Walk around the west end of the trader's trestle. Leave the centre
  // of the counter clear for the traveller, including during Luc's visit.
  fitting:p(376.92,986.97,2.48),awning:p(376.12,985.07),pelts:p(378,985.07),
  mill:p(373,969),sawGate:p(375.5,966),planks:p(378.68,965.72,east),
  // Forge lane and farm.
  oak:p(349,992),cart:p(342.88,985.86,-2.28),forgeGate:p(336,985.8),
  fire:p(335,983.65,westward),vise:p(336.7,983.63),
  westGate:p(330,986),barn:p(337,941.47,2.96),forkFarm:p(321,947),
  gap:p(319,934.8),gate:p(324.5,925.3),line:p(306.84,937.95,.1),
  orchardEnd:p(317,956),junction:p(320,977),turn:p(322,965),back:p(328,973.45),
  cabbage:p(310.37,977.6,westward),post:p(311,972.25),tree:p(314.23,985.9),
  // Back gardens, gate shop and burial ground.
  low:p(350.4,1000),path:p(339,1000),wash:p(326,1001.45,-1.29),
  south:p(349.9,1011),cherry:p(344.63,1005),slope:p(344,1014),
  plotGate:p(345.03,1020),plots:p(343.24,1020,westward),lower:p(337.23,1014.44),track:p(325,1024),
  stile:p(317.03,1024.26),grave:p(317.25,1017.33,north),
  courtEnd:p(362,1011),alley:p(370.43,1006),gateShop:p(370.43,1002.35),
  lumber:p(371.83,996.48),riverGate:p(365,1020),pen:p(371.67,1023.28,-1.89)
}
export type Place=keyof typeof places
export const streets:Place[][]=[
  ['keeper','bar','aisle','inn','step','green','cross','freight','bend','landing','dock','fork','fisher'],
  ['bend','fitting'],['bend','awning','pelts'],
  ['fork','pier','fishBox'],['fork','cleat'],['aisle','passage','guest'],['greet','aisle','stove'],
  ['corner','mat','inn'],['aisle','end','byTable','supper','bench'],['byTable','mat'],
  ['store','rug','scales','bales'],['scales','cellar','factor'],['rug','order'],['scales','order'],
  ['green','porch','step','pump','woodcutter'],['well','rail','yard','store'],
  ['pump','meet','talk','well'],['green','meet','cross'],['talk','cross','rail','freight','yard','cases','cornerShop','bend'],
  ['cornerShop','millTurn','mill','sawGate','sawyer'],['sawGate','planks'],['bend','lumber','carpenter','gateShop','alley','shed','courtEnd','south'],
  ['green','oak','low','south','slope','lower','track','stile','grave'],
  ['low','path','wash','garden'],['wash','westPath','westStep','west'],['westStep','along','little','gapWest','westGate','forgeGate','cart','green','sign'],
  ['little','tree','cabbage','herbs','post','lane'],['post','junction','back','forge'],['junction','westGate'],
  ['junction','turn','orchard'],['back','behind','turn','orchardEnd','forkFarm','gap','gate','farmer'],
  ['forkFarm','barn'],['line','laundry'],['gap','washTurn','laundry','farm','line'],
  ['oak','cart'],['forgeGate','vise','smith'],['vise','fire'],
  ['path','cherry','slope','plotGate','plots'],['lower','hill'],['court','courtEnd','riverGate','pen','riverside'],
  ['cross','low'],['lumber','low']
]

// Shortest walks over a small authored graph. No pathfinding on streamed
// terrain, and a change of destination can be made midway down any lane.
const keys=Object.keys(places) as Place[]
const index=new Map(keys.map((k,i)=>[k,i]))
const n=keys.length
let hops:Uint8Array
let metres:Float64Array
function connect(){
  hops=new Uint8Array(n*n)
  metres=new Float64Array(n*n).fill(Infinity)
  for(let i=0;i<n;i++)metres[i*n+i]=0
  for(const street of streets)for(let k=1;k<street.length;k++){
    const a=street[k-1],b=street[k],i=index.get(a)!,j=index.get(b)!
    metres[i*n+j]=metres[j*n+i]=length(a,b)
    hops[i*n+j]=j;hops[j*n+i]=i
  }
  for(let k=0;k<n;k++)for(let i=0;i<n;i++){
    const d=metres[i*n+k]
    if(d===Infinity)continue
    for(let j=0;j<n;j++)if(d+metres[k*n+j]<metres[i*n+j]){
      metres[i*n+j]=d+metres[k*n+j];hops[i*n+j]=hops[i*n+k]
    }
  }
}
export function length(a:Place,b:Place){
  return Math.hypot(places[a].x-places[b].x,places[a].z-places[b].z)
}
export function distance(a:Place,b:Place){
  if(!metres)connect()
  return metres[index.get(a)!*n+index.get(b)!]
}
export function next(a:Place,b:Place){
  if(!hops)connect()
  return keys[hops[index.get(a)!*n+index.get(b)!]]
}
