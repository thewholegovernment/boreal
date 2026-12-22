import * as high from '../high/land'
import {smooth,mix,clamp} from '../land'
import {roads,portage,circuits,type Line} from './roads'
import {outerSnags,outerPatches} from './outlands'
import {postRoof} from './postPlan'
export {roads}

const {abs,sin,cos,hypot,exp,max,min}=Math
export const bridgeZ=-18,fordZ=1,deck=.98,span=10.6
export const narrowsZ=-94,logZ=79,logDeck=1.04
export const waterY=(level:number)=>-.05+level*.67
export const floodsAt=high.closedAt
export const lake=(z:number)=>smooth(-90,-69,z)*smooth(-37,-62,z)
export const flats=(z:number)=>smooth(23,45,z)*smooth(73,53,z)
export const fordDistance=(z:number)=>min(abs(z-fordZ),abs(z-narrowsZ))
function bend(z:number){
  return smooth(2,8,min(abs(z-bridgeZ),abs(z-fordZ)))
}
const oldX=(z:number)=>bend(z)*(.64*sin(z*.42)+1.15*sin(z*.19)+.48*cos(z*.84))
const oldWidth=(z:number)=>4.1+bend(z)*(.7+.64*cos(z*.31)+.35*sin(z*.72))
export const oldBank=(x:number,z:number)=>abs(x-oldX(z))-oldWidth(z)
export function riverX(z:number){
  if(abs(z)>104)return mix(oldX(z)+2.7*sin(z*.23)+1.18*sin(z*.08),high.channel(z),smooth(104,119,abs(z)))
  const outer=smooth(29,45,abs(z))
  const shift=outer*(2.7*sin(z*.23)+1.18*sin(z*.08))
  return smooth(2,9,min(abs(z-logZ),abs(z-narrowsZ)))*(oldX(z)+shift)
}
export function halfWidth(z:number){
  if(abs(z)>104)return mix(oldWidth(z),high.width(z),smooth(104,119,abs(z)))
  const reach=oldWidth(z)+lake(z)*(15+1.8*cos(z*.41))+flats(z)*(7.4+1.55*sin(z*.63))
  return mix(3.3,mix(4.1,reach,smooth(2,7,abs(z-narrowsZ))),smooth(2,7,abs(z-logZ)))
}
export const bank=(x:number,z:number)=>high.radius(x,z)>=120?high.bank(x,z):abs(x-riverX(z))-halfWidth(z)

// Bin the painted trails so brush and camp probes skip distant bends.
function footpaths(lines:Line[]){
  type Leg={x:number,z:number,dx:number,dz:number,inv:number}
  const bins=new Map<number,Leg[]>()
  for(const points of lines)for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i],dx=u-x,dz=v-z
    const leg={x,z,dx,dz,inv:1/(dx*dx+dz*dz)}
    for(let a=Math.floor((min(x,u)-6)/10);a<=Math.floor((max(x,u)+6)/10);a++)
    for(let b=Math.floor((min(z,v)-6)/10);b<=Math.floor((max(z,v)+6)/10);b++){
      const k=a+64*b
      if(!bins.has(k))bins.set(k,[])
      bins.get(k)!.push(leg)
    }
  }
  return (x:number,z:number)=>{
    const legs=bins.get(Math.floor(x/10)+64*Math.floor(z/10))
    if(!legs)return 6
    let d=36
    for(const p of legs){
      const a=x-p.x,b=z-p.z,t=clamp((a*p.dx+b*p.dz)*p.inv)
      d=min(d,(a-t*p.dx)**2+(b-t*p.dz)**2)
    }
    return Math.sqrt(d)
  }
}
const innerTrail=footpaths(roads)
export const trail=(x:number,z:number)=>min(innerTrail(x,z),high.track(x,z))
export const oldTrail=footpaths(portage)
export const postRoad=footpaths([circuits.heights,circuits.ridge,circuits.vale])

// Keep harvest IDs stable when moving the trail or adding new timber.
export const snags=[
  ['tree',1100,-21,-.25,.66],['tree',1101,-7.25,-20.25,2.43],
  ['tree',1102,16.5,-2.75,3.87],['tree',1103,19,-13,4.12],...outerSnags
] as const
const original=[
  ['branches',-18,.45,1000],['mushrooms',-15,-5.4,1001],['berries',-9,-11.8,1002],
  ['branches',8.1,-9.8,1003],['berries',13,-3.7,1004],['mushrooms',12.1,7.2,1005],
  ['branches',14,-16.3,1006],['berries',-7.4,5.9,1007]
] as const

export const patches=[...original,...outerPatches] as const
export function oldReserved(x:number,z:number){
  return oldTrail(x,z)<1.48||abs(x-11)<3.8&&abs(z+13)<3.7||
    abs(x-8)<3.8&&abs(z-7)<4||hypot(x+11,z)<3.5||hypot(x+25,z-3)<3||
    abs(x)<7&&abs(z-fordZ)<2.9||abs(x)<7&&abs(z-bridgeZ)<2.7||
    original.some(([,u,v])=>hypot(x-u,z-v)<1.28)
}
export const core=(x:number,z:number)=>max(abs(x)-32,-26-z,z-13)
export const postDist=(x:number,z:number)=>max(abs(x-77)-8,abs(z+36.5)-6.5)
export function reserved(x:number,z:number){
  return trail(x,z)<1.45||postDist(x,z)<1||oldReserved(x,z)||
    abs(x)<7&&(abs(z-narrowsZ)<2.8||abs(z-logZ)<2.5)||
    abs(x+80)<3.24&&abs(z+49)<2.36||abs(x-22.3)<2.15&&abs(z+65.8)<1.22||
    abs(z-44)<3.4&&x<0&&bank(x,z)<4
}
// Vegetation and exposure share the crest of the granite spine.
export const crest=(x:number,z:number)=>exp(-(((x-49)/20)**2+((z+14+(x-49)*.46)/12)**2))
export const burn=(x:number,z:number)=>exp(-(((x+74)/19)**2+((z+52)/27)**2))
export const meadow=(x:number,z:number)=>exp(-(((x+68)/24)**2+((z-28)/16)**2))
export const campShelves=[
  [-32,-67,3.7], [34,-60,3.2],[-61,31,3.85],[-27,55,2.05],
  [30,51,2.46],[50,21,3.4],[-70,-44,5.85],[65,-36,6.4]
] as const
function uplands(x:number,z:number,d:number,base:number){
  // A low wet valley to the south, exposed shoulders east and west,
  // opening onto a longer, continuous valley.
  const escarpment=9.65*crest(x,z)+6.7*exp(-(((x-57)/16)**2+((z-48)/17)**2))
  const north=5.6*exp(-(((x-62)/25)**2+((z+72)/20)**2))
  const west=4.8*exp(-(((x+54)/17)**2+((z+21)/29)**2))+3.1*burn(x,z)
  const rolls=.78*cos(x*.17+z*.064)+.45*sin(z*.28-x*.07)+.33*sin(.3*x+.16*z)
  const side=1.58+1.65*smooth(5,44,d)+rolls+base*.51+escarpment+north+west
  let h=.62-bankGrade(d)+side*smooth(0,14,d)*(1-.84*flats(z)*smooth(24,6,d))
  h=mix(h,6.1,smooth(6,2.78,max(abs(x+80),abs(z+49)*1.27)))
  h=mix(h,6.4,smooth(10,0,postDist(x,z)))
  for(const [u,v,y] of campShelves){
    if(abs(u-x)<10&&abs(v-z)<10)h=mix(h,y,smooth(9.5,3.4,hypot(x-u,z-v)))
  }
  const rim=max(abs(x)+1.6*sin(.26*z),abs(z)+1.74*sin(.22*x))
  // Feather the hand-painted landing into the streamed benches.
  return rim<95?h:mix(h,high.height(x,z),smooth(95,118,rim))
}
export function ground(x:number,z:number,legacy=false){
  if(!legacy&&high.radius(x,z)>=120)return high.height(x,z)
  const d=legacy?oldBank(x,z):bank(x,z)
  const ford=1-smooth(1.55,3.6,fordDistance(z))
  const shore=mix(.62-bankGrade(d),-.135+.027*sin(3.4*x+z)+.82*smooth(-2.05,.15,d),ford)
  const heights=.26*sin(.36*x+.2*z)+.22*cos(z*.49)+.1*sin(.87*x-z*.4)+.07*sin(1.64*z+.96*x)
  const rise=3.2*exp(-((x-21)**2+(z+11)**2)/56)+2.4*exp(-((x+24)**2+(z+13)**2)/68)
    +3.9*smooth(21,35,abs(x))+3.5*smooth(20,31,-z)+2.3*smooth(9,18,z)
  let h=shore+(rise+heights+.55)*smooth(0,5,d)
  if(!legacy&&core(x,z)>0){
    const high=uplands(x,z,d,heights)
    h=mix(h,mix(high,shore+.52*smooth(0,5,d),ford*smooth(14,6,d)),smooth(0,15,core(x,z)))
    return mix(h,logDeck-.045*smooth(5.1,4.64,abs(x)),smooth(2.4,1.05,abs(z-logZ))*smooth(7.2,4.9,abs(x))*smooth(.02,.78,d))
  }
  h=mix(h,deck,(1-smooth(1.45,3,abs(z-bridgeZ)))*(1-smooth(5.7,9,abs(x)))*smooth(.05,1.09,d))
  h=mix(h,1.24,1-smooth(2.88,5.15,((x-11)**6+(z+13)**6)**(1/6)))
  h=mix(h,1.05,1-smooth(1.96,3.15,max(abs(x-7.97),abs(z-6.9)*.72)))
  h=mix(h,1.23,1-smooth(2.05,3.8,max(abs(x+11),abs(z))))
  return mix(h,1.68,1-smooth(1.6,3.5,hypot(x+25,z-3)))
}
function bankGrade(d:number){
  return d<0?1.96*(1-exp(.46*d)):-.31*(1-exp(-.96*d))
}
export const onLogs=(x:number,z:number)=>abs(z-logZ)<=1.02&&abs(x)<=4.7
export function floor(x:number,z:number){
  if(high.radius(x,z)>=120)return high.walkHeight(x,z)
  if(onLogs(x,z))return logDeck
  return abs(z-bridgeZ)<=1.24&&abs(x)<=span/2?deck:ground(x,z)
}
export const underRoof=(x:number,z:number)=>x>=9.15&&x<=12.85&&z>=-15.3&&z<=-12.55||postRoof(x,z)
