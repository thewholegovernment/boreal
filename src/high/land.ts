import {candidates,protectedGround} from './places'
import {smooth,mix} from '../land'
import {east,south} from '../survey/land'
import {routes,closedAt} from './roads'
import {villageRoads} from './villageRoads'
import type {Line} from '../crossing/roads'

const {abs,max,min,sin,cos,hypot,floor,sqrt}=Math
export const radius=(x:number,z:number)=>max(abs(x),abs(z))
// Interpolate the two banks independently. A stable landing, an island
// sound and a gravel bar each need a different width and bend.
const sections=[
  [-1300,-174,19],[-1081,-88,13],[-1020,-123,18],[-943,-80,12],[-892,-55,6],[-869,-55,6],
  [-815,-94,8],[-759,-68,6],[-708,-76,12],[-644,-36,19],[-586,-12,72],[-510,-24,98],
  [-459,-65,129],[-398,-51,136],[-348,-21,109],[-278,-8,71],[-210,-5,32],[-166,-2,11],
  [-118,0,5],[122,0,5],[188,19,22],[270,57,41],[338,85,56],[412,143,46],[475,157,32],
  [506,166,8],[526,166,8],[586,186,41],[669,212,21],[708,238,11],[744,293,10],[765,293,10],
  [817,341,16],[867,383,29],[910,410,25],[1050,410,25],[1110,441,39],[1187,376,51],[1320,344,21]
]
function river(z:number,k:number){
  let a=0,b=sections.length-1
  while(b-a>1){
    const m=(a+b)>>1
    if(z>sections[m][0])a=m
    else b=m
  }
  return mix(sections[a][k],sections[b][k],smooth(sections[a][0],sections[b][0],z))
}
const cut=(z:number)=>smooth(1,10,min(abs(z-516),abs(z-754),abs(z+880)))*smooth(0,18,max(910-z,z-1050))
export const channel=(z:number)=>river(z,1)+cut(z)*(2.35*sin(.115*z)+.77*cos(.39*z))
export const width=(z:number)=>river(z,2)+cut(z)*(1.04*sin(.31*z)+.79*cos(.23*z)+1.5*sin(z*.084))
type Oval=[number,number,number,number]
export const ponds:Oval[]=[
  [-677,-617,53,108],[-776,-736,61,46],[-823,-862,30,109],[-586,-806,26,35],
  [-599,377,25,48],[28,378,26,82],[-16,455,14,46],[63,473,32,29],[53,552,18,46],
  [122,600,33,58],[17,314,41,29],[89,241,12,38],[827,442,51,102]
]
export const islands:Oval[]=[[-133,-422,21,48],[-91,-449,12,17],[16,-366,13,28],[-15,-339,9,14],
  [-13,-521,12,27],[-685,-644,12,18],[39,263,8,19],[96,344,12,32],[164,420,9,16],[198,577,7,22]]
const dist=(x:number,z:number,a:number,b:number,rx:number,rz:number)=>(sqrt(((x-a)/rx)**2+((z-b)/rz)**2)-1)*min(rx,rz)
export function bank(x:number,z:number){
  let d=abs(x-channel(z))-width(z)
  for(const [a,b,r,h] of ponds)if(abs(z-b)<h+114&&abs(x-a)<r+114){
    const v=dist(x,z,a,b,r,h)+1.59*sin(z*.19+x*.12)+.54*cos(x*.36-z*.3)
    d=min(d,mix(d,v,smooth(114,48,max(abs(z-b)-h,abs(x-a)-r))))
  }
  for(const [a,b,r,h] of islands)if(abs(x-a)<r+3&&abs(z-b)<h+3)
    d=max(d,-dist(x,z,a,b,r,h)+.85*sin(.74*x+.38*z))
  return d
}

type Segment={x:number,z:number,dx:number,dz:number,inv:number,scale:number}
const bins=new Map<number,Segment[]>()
const cell=(u:number)=>floor(u/16)
function paint(line:Line,half:number){
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],[u,v]=line[i],dx=u-x,dz=v-z
    const s={x,z,dx,dz,inv:1/(dx*dx+dz*dz),scale:(.85/half)**2}
    for(let a=cell(min(x,u)-12);a<=cell(max(x,u)+12);a++)
    for(let b=cell(min(z,v)-12);b<=cell(max(z,v)+12);b++){
      const k=a+b*512
      if(!bins.has(k))bins.set(k,[])
      bins.get(k)!.push(s)
    }
  }
}
for(const {line,kind} of routes)paint(line,kind==='road'?1.4:kind==='trail'?.86:.59)
for(const lane of villageRoads)paint(lane,1.18)
export function track(x:number,z:number){
  const paths=bins.get(cell(x)+512*cell(z))
  if(!paths)return 7
  let d=49
  for(const p of paths){
    const a=x-p.x,b=z-p.z,t=min(1,max(0,(a*p.dx+b*p.dz)*p.inv))
    d=min(d,p.scale*((a-t*p.dx)**2+(b-t*p.dz)**2))
  }
  return sqrt(d)
}
export const scar=(x:number,z:number)=>smooth(1,.37,hypot((x+408)/379,(z+237+34*sin(x*.024))/238))
export const meadow=(x:number,z:number)=>smooth(1,.42,hypot((x+394)/364,(z-201-46*sin(x*.018))/193))
export const vale=(x:number,z:number)=>smooth(1,.46,hypot((x-400)/377,(z-151+51*sin(x*.014))/293))
export const deep=(x:number,z:number)=>max(smooth(1,.32,hypot((x+427)/466,(z-707)/311)),smooth(1,.38,hypot((x+640)/429,(z+743)/317)))
export const fen=(x:number,z:number)=>smooth(118,295,z)*smooth(716,570,z)*smooth(-164,4,x)*smooth(342,210,x)
const hump=(x:number,z:number,r:number,h:number)=>smooth(1,0,hypot(x/r,z/h))
export const town=(x:number,z:number)=>x>=290&&x<=385&&z>=899&&z<=1050
export const overlook=(x:number,z:number)=>hump(x-607,z+344,451,368)
export const floodBar=(x:number,z:number)=>abs(z-516)<1.63&&abs(x-166)<10
export const bridges=[[293,754,25],[-55,-880,17]] as const
export function spanAt(x:number,z:number){
  for(const [a,b,l] of bridges)if(abs(z-b)<1.14&&abs(x-a)<l*.5)return true
  return false
}
export const wharf=(x:number,z:number)=>x>=379.5&&x<=394&&z>=988.5&&z<=991.5||x>=388&&x<=391&&z>=980&&z<=989
export const crossing=(x:number,z:number)=>spanAt(x,z)||wharf(x,z)
export const villagePad=(x:number,z:number)=>smooth(0,32,min(x-253,z-863,1087-z))
// Large hills descend gently towards isolated ponds. Keep the irregular
// shoreline used for rushes out of the long-range elevation profile.
function landDistance(x:number,z:number,b:number){
  let d=abs(x-channel(z))-width(z)
  for(const [u,v,r,h] of ponds){
    if(abs(x-u)>r+247||abs(z-v)>h+247)continue
    d=min(d,hypot(max(0,abs(x-u)-r*.77),max(0,abs(z-v)-h*.77)))
  }
  return mix(max(0,b),d,smooth(0,40,b))
}
export function height(x:number,z:number){
  const b=bank(x,z)
  const bar=smooth(4,1.65,abs(z-516))*smooth(15,10,abs(x-166))
  if(b<=0)return -min(1.85,-b*.62)*(1-.92*bar)
  const pad=villagePad(x,z)*smooth(385,382,x)
  const wear=smooth(.88,3.8,track(x,z))
  const ridge=overlook(x,z),marsh=fen(x,z)
  const folds=sin(.044*x+.023*z)+.46*cos(.078*z-.01*x)+.4*sin(x*.071-z*.033)
  const edge=sin(z*.16+x*.13)+.58*cos(x*.31-z*.25)+.34*cos(x*.74+z*.63)
  const hill=15+6*sin(.014*x+.006*z)+5*cos(.022*z+.003*x)+5*sin(.009*x-.013*z)
    +ridge*76+49*hump(x+243,z-553,231,268)+25*hump(x-637,z-739,390,545)
    +smooth(-530,-1120,z)*(33+26*sin(x*.018)*cos(z*.009))
  const land=smooth(0,247,landDistance(x,z,b))*smooth(100,246,radius(x,z))*hill
  // A cleft above Long Lake and a set of granite sheets pitched up
  // across the switchbacks. Broken lips alternate with walkable saddles.
  const cliff=smooth(-603,-798,z)*smooth(-1026,-894,z)
  const gorge=cliff*(smooth(3,16,b)*10+smooth(17,31,b)*8)*smooth(15,72,abs(z+880))
  const ledge=z+356+.25*(x-650)+5*sin(x*.036)+.53*edge
  const teeth=ridge*smooth(707,658,x)*(13*smooth(1,7,-ledge)+8*smooth(10,16,-ledge))*smooth(-102,-48,ledge)
  const shoulder=smooth(0,49,b)*(3+.8*folds+wear*.17*edge+(1.83+.36*wear)*smooth(.42,1.69,folds))
  // The upper and lower traverses share a shoulder. It runs out into
  // granite ramps on both ends, with a south-facing cliff between them.
  const brow=smooth(518,554,x)*smooth(614,575,x)*smooth(-350,-311,z)
  const stair=12.5*brow*smooth(4,-3,z+265+.085*(x-546)+.43*edge)
  const roll=(land+shoulder+gorge+teeth+stair)*(1-.93*marsh)
  let y=.74*smooth(0,2.55,b)+roll+.21*smooth(0,8,b)*wear*edge
  y=mix(y,.97*smooth(0,1.87,b),bar)
  for(const [a,v,l] of bridges)y=mix(y,1.09*smooth(0,1.88,b),smooth(6,1.55,abs(z-v))*smooth(l*.5+6,l*.5,abs(x-a)))
  if(abs(x+115)<19&&abs(z+816)<15){
    const rock=12.25-1.04*max(0,x+113)
    const deck=smooth(7,2,abs(z+816))*smooth(-124,-117,x)*smooth(-99,-104,x)
    const margin=brookDistance(x,z)
    y=mix(y,max(.04,rock+.36*smooth(-.4,.31,margin)-.22),deck)
    y+=6*smooth(8,2,abs(x+115))*smooth(-817.6,-818.8,z)*smooth(-830,-823,z)
  }
  return mix(y,1.15,pad)
}
export const brookSurface=(x:number)=>Math.max(.06,12.25-1.04*max(0,x+113))
export function brookDistance(x:number,z:number){
  const v=(x+118)/19
  const span=1.04+1.26*Math.exp(-((v-.17)**2)*77)+.16*sin(x*3.2)
  return max(abs(z+816-.36*sin(11*v))-span,-117.73-x)
}
export function walkHeight(x:number,z:number){
  return wharf(x,z)?1.15:spanAt(x,z)?1.09:height(x,z)
}
export function reserved(x:number,z:number){
  if(town(x,z)||wharf(x,z)||protectedGround(x,z))return true
  for(const [, ,a,b] of candidates(floor(x/24),floor(z/24)))if((x-a)**2+(z-b)**2<4.84)return true
  return false
}
export function harvests(i:number,j:number){
  return candidates(i,j).filter(([kind,,x,z])=>{
    if(radius(x,z)<124||abs(x)>east-4||abs(z)>south-4||bank(x,z)<2||town(x,z)||track(x,z)<1.9||protectedGround(x,z))return false
    const y=height(x,z)
    if(y>86||kind==='tree'&&meadow(x,z)>.84)return false
    if(kind==='mushrooms'&&deep(x,z)<.1&&vale(x,z)<.1&&sin(x*.38)<.16)return false
    return hypot(height(x+.5,z)-height(x-.5,z),height(x,z+.5)-height(x,z-.5))<.32
  })
}

// A traveller caught mid-channel by rising water may still back out.
export {closedAt}
export function passTerrain(x:number,z:number,level:number,p?:{x:number,z:number}){
  if(abs(x)>east||abs(z)>south)return false
  if(crossing(x,z))return true
  for(const [a,b,l] of bridges)if(abs(x-a)<l*.5&&abs(z-b)<1.55)return false
  if(bank(x,z)<.2){
    if(!floodBar(x,z))return false
    if(level>=closedAt&&!(p&&floodBar(p.x,p.z)&&abs(x-166)>=abs(p.x-166)&&(x-166)*(p.x-166)>=0))return false
  }
  if(track(x,z)>.86){
    const dx=height(x+.26,z)-height(x-.26,z),dz=height(x,z+.26)-height(x,z-.26)
    if(dx*dx+dz*dz>.39**2)return false
  }
  return true
}
