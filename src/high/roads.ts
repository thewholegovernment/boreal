// Surveyed routes. Equal vertices are junctions. Only these inked routes
// offer assistance. The river itself and unmarked ground are free to explore.
import {roads as local,type Line} from '../crossing/roads'
import {clamp} from '../land'
export const closedAt=.62
type Pair=[number,number]
type Route={name:string,line:Line,kind:'road'|'trail'|'trace'}
export const stops:Record<string,Pair>={
  Portage:[-25,3],'Wintering Post':[76,-37],'White Meadow':[-407,211],
  'Old Burn':[-421,-257],'Mirror Ponds':[-615,-634],'Long Lake':[-208,-407],
  'Slate Falls':[-116,-811],'Three Sisters':[653,-323],'Birch Vale':[417,129],
  'Beaver Flats':[124,516],'Fir Cathedral':[-292,667],'Sawyers’ Bridge':[268,754],
  Alderwick:[350,980]
}
export const routes:Route[]=[
  {name:'Freight road',kind:'road',line:[
    [-68,28],[-81,34],[-96,45],[-113,48],[-127,54],[-163,55],[-188,71],[-211,99],[-252,115],[-295,109],
    [-328,122],[-341,147],[-365,170],[-398,185],[-407,211],[-411,247],[-379,290],[-366,319],[-325,356],
    [-318,382],[-349,442],[-351,464],[-335,498],[-304,519],[-286,551],[-275,572],[-279,616],[-292,667],
    [-265,697],[-222,704],[-196,719],[-177,754],[-111,788],[-59,771],[-17,738],[31,724],[72,756],
    [107,766],[137,754],[184,763],[210,780],[226,802],[242,844],[277,863],[311,868],[320,886],
    [320,905],[320,928],[333,951],[350,980]
  ]},
  {name:'Cut road',kind:'trace',line:[
    [-74,-52],[-87,-66],[-101,-69],[-116,-82],[-162,-90],[-201,-139],[-251,-147],[-306,-188],
    [-346,-233],[-421,-257],[-436,-281],[-479,-307],[-541,-387],[-538,-424],[-565,-512],[-621,-541],[-605,-583],[-615,-634]
  ]},
  {name:'Deer path',kind:'trace',line:[[-407,211],[-449,165],[-454,117],[-505,46],[-491,-14],[-446,-95],[-468,-192],[-421,-257]]},
  {name:'West shore',kind:'trail',line:[
    [-9,-91],[-17,-113],[-28,-142],[-49,-165],[-51,-207],[-71,-243],[-125,-289],[-158,-342],[-196,-371],[-208,-407],
    [-227,-446],[-214,-504],[-161,-543],[-145,-596],[-115,-625],[-106,-690],[-134,-741],[-125,-787],[-116,-811],
    [-141,-838],[-126,-864],[-104,-862],[-77,-871],[-66,-880],[-44,-880],[-12,-880],[27,-862]
  ]},
  {name:'Spar trail',kind:'trace',line:[[-421,-257],[-348,-277],[-272,-351],[-247,-388],[-208,-407]]},
  {name:'High portage',kind:'trace',line:[[-615,-634],[-577,-711],[-508,-798],[-402,-851],[-327,-886],[-225,-907],[-162,-883],[-104,-862]]},
  {name:'East shore',kind:'trail',line:[
    [14,-90],[27,-117],[35,-168],[67,-200],[77,-249],[134,-308],[152,-381],[143,-433],[153,-472],[129,-527],[102,-559],
    [71,-626],[21,-674],[10,-714],[-8,-748],[7,-789],[27,-862]
  ]},
  {name:'Granite stair',kind:'trail',line:[
    [76,-31],[90,-44],[103,-58],[116,-61],[159,-93],[217,-112],[285,-107],[349,-165],[414,-188],[477,-181],
    [524,-221],[581,-251],[529,-258],[513,-268],[536,-282],[613,-300],[653,-323],[724,-345],[738,-407],
    [671,-451],[598,-472],[531,-452],[442,-478],[387,-530],[317,-506],[266,-447],[206,-413],[152,-381]
  ]},
  {name:'Birch road',kind:'trail',line:[
    [81,6],[107,13],[137,36],[166,42],[211,29],[262,40],[298,68],[339,74],[391,119],[417,129],
    [445,184],[421,264],[381,302],[362,371],[322,439],[264,482],[228,516],[202,516],
    [209,549],[248,592],[261,643],[293,694],[317,719],[322,747],[314,754],[268,754],[228,765],[210,780]
  ]},
  {name:'The drowned road',kind:'trace',line:[
    [22,56],[49,84],[51,107],[67,147],[102,180],[117,231],[161,293],[185,332],[237,398],[228,463],[228,516]
  ]},
  {name:'Flood cut',kind:'trace',line:[
    [202,516],[176,516],[156,516],[124,516],[90,543],[55,621],[69,684],[107,766]
  ]},
]
const all=[...local,...routes.map(r=>r.line)]
type Leg={a:Pair,b:Pair,d:number}
const legs:Leg[]=all.flatMap(line=>line.slice(1).map((b,i)=>{
  const a=line[i]
  return {a,b,d:Math.hypot(a[0]-b[0],a[1]-b[1])}
}))
const norm=(a:Pair,b:Pair)=>Math.hypot(a[0]-b[0],a[1]-b[1])
function foot([x,z]:Pair,{a,b,d}:Leg):Pair{
  const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(d*d))
  return [a[0]+dx*t,a[1]+dz*t]
}
export type Plan={line:Line,distance:number}
export function plan(x:number,z:number,destination:string,level:number,via?:string):Plan|undefined{
  if(via){
    const first=plan(x,z,via,level)
    if(!first)return
    const last=plan(...stops[via],destination,level)
    if(last)return {line:first.line.concat(last.line.slice(1)),distance:first.distance+last.distance}
    return
  }
  const start:Pair=[x,z],goal=stops[destination]
  if(!goal)return
  const graph=new Map<string,Pair[]>()
  function link(a:Pair,b:Pair){
    const k=a.join()
    if(!graph.has(k))graph.set(k,[])
    graph.get(k)!.push(b)
  }
  let best=5,from:Pair|undefined,near:Leg|undefined
  for(const leg of legs){
    const {a,b}=leg
    if(level>=closedAt&&a[1]===b[1]&&[1,-94,516].includes(a[1])&&
      (a[0]===176||a[0]<0&&b[0]>0))continue
    link(a,b);link(b,a)
    const p=foot(start,leg),dist=norm(start,p)
    if(dist<best){best=dist;from=p;near=leg}
  }
  if(!from||!near)return
  link(from,near.a);link(from,near.b)
  const queue=[from],seen=new Map<string,{distance:number,prev?:Pair}>()
  seen.set(from.join(),{distance:best})
  const cost=(a:Pair)=>seen.get(a.join())!.distance
  while(queue.length){
    queue.sort((a,b)=>cost(b)-cost(a))
    const a=queue.pop()!
    if(a.join()===goal.join()){
      const line:Line=[]
      let point:Pair|undefined=a
      while(point){line.unshift(point);point=seen.get(point.join())?.prev}
      return {line,distance:cost(a)}
    }
    for(const b of graph.get(a.join())??[]){
      const d=cost(a)+norm(a,b)
      if(d<(seen.get(b.join())?.distance??Infinity)){
        seen.set(b.join(),{distance:d,prev:a})
        queue.push(b)
      }
    }
  }
}
