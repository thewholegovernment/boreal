import {smooth,mix,clamp} from '../land'

const {abs,sin,cos,hypot,exp,max,min}=Math
export const bridgeZ=-18,fordZ=1,deck=.98,span=10.6
export const waterY=(level:number)=>-.05+level*.67
export const floodsAt=.62
function bend(z:number){
  return smooth(2,8,min(abs(z-bridgeZ),abs(z-fordZ)))
}
export function riverX(z:number){
  return bend(z)*(.64*sin(z*.42)+1.15*sin(z*.19)+.48*cos(z*.84))
}
export function halfWidth(z:number){
  return 4.1+bend(z)*(.7+.64*cos(z*.31)+.35*sin(z*.72))
}
export const bank=(x:number,z:number)=>abs(x-riverX(z))-halfWidth(z)
type Point=[number,number]
export const roads:Point[][]=[
  [[-33,5],[-25,3],[-20,2],[-16,2.6],[-11,1],[-7,1],[7,1],[9,3.3],[9.8,6.8],[8,7]],
  [[-11,1],[-11,-4],[-14,-8],[-12,-12],[-9,-14],[-7,-18],[7,-18],[8,-16],[7.5,-12],[10,-10],[12,-7],[10,-3],[12,0],[9,3.3]],
  [[7.5,-12],[10,-12],[10,-10]]
]
const paths=roads.flatMap(points=>points.slice(1).map(([u,v],i)=>{
  const [x,z]=points[i],dx=u-x,dz=v-z
  return {x,z,dx,dz,inv:1/(dx*dx+dz*dz)}
}))
export function trail(x:number,z:number){
  let d=1e5
  for(const p of paths){
    const a=x-p.x,b=z-p.z,t=clamp((a*p.dx+b*p.dz)*p.inv)
    d=min(d,(a-t*p.dx)**2+(b-t*p.dz)**2)
  }
  return Math.sqrt(d)
}

// Keep harvest IDs stable when moving the trail or adding new timber.
export const snags=[
  ['tree',1100,-21,-.25,.66],['tree',1101,-7.25,-20.25,2.43],
  ['tree',1102,16.5,-2.75,3.87],['tree',1103,19,-13,4.12]
] as const

export const patches=[
  ['branches',-18,.45,1000],['mushrooms',-15,-5.4,1001],['berries',-9,-11.8,1002],
  ['branches',8.1,-9.8,1003],['berries',13,-3.7,1004],['mushrooms',12.1,7.2,1005],
  ['branches',14,-16.3,1006],['berries',-7.4,5.9,1007]
] as const

export function reserved(x:number,z:number){
  return trail(x,z)<1.48||abs(x-11)<3.8&&abs(z+13)<3.7||
    abs(x-8)<3.8&&abs(z-7)<4||hypot(x+11,z)<3.5||hypot(x+25,z-3)<3||
    abs(x)<7&&abs(z-fordZ)<2.9||abs(x)<7&&abs(z-bridgeZ)<2.7||
    patches.some(([,u,v])=>hypot(x-u,z-v)<1.28)
}

// Heights are shared by shading, prop foundations, navigation and the boot solver.
// A broad gravel sill emerges on both sides of the low-water channel.
export function ground(x:number,z:number){
  const d=bank(x,z),ford=1-smooth(1.55,3.6,abs(z-fordZ))
  const shore=mix(.62-bankGrade(d),-.135+.027*sin(3.4*x+z)+.82*smooth(-2.05,.15,d),ford)
  const heights=.26*sin(.36*x+.2*z)+.22*cos(z*.49)+.1*sin(.87*x-z*.4)+.07*sin(1.64*z+.96*x)
  const rise=3.2*exp(-((x-21)**2+(z+11)**2)/56)+2.4*exp(-((x+24)**2+(z+13)**2)/68)
    +3.9*smooth(21,35,abs(x))+3.5*smooth(20,31,-z)+2.3*smooth(9,18,z)
  let h=shore+(rise+heights+.55)*smooth(0,5,d)
  h=mix(h,deck,(1-smooth(1.45,3,abs(z-bridgeZ)))*(1-smooth(5.7,9,abs(x)))*smooth(.05,1.09,d))
  h=mix(h,1.24,1-smooth(2.88,5.15,((x-11)**6+(z+13)**6)**(1/6)))
  h=mix(h,1.05,1-smooth(1.96,3.15,max(abs(x-7.97),abs(z-6.9)*.72)))
  h=mix(h,1.23,1-smooth(2.05,3.8,max(abs(x+11),abs(z))))
  return mix(h,1.68,1-smooth(1.6,3.5,hypot(x+25,z-3)))
}
function bankGrade(d:number){
  return d<0?1.96*(1-exp(.46*d)):-.31*(1-exp(-.96*d))
}
export function floor(x:number,z:number){
  return abs(z-bridgeZ)<=1.24&&abs(x)<=span/2?deck:ground(x,z)
}
export const underRoof=(x:number,z:number)=>x>=9.15&&x<=12.85&&z>=-15.3&&z<=-12.55
