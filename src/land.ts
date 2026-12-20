// Distances in metres. North is -Z. Trails are polylines of x, z, half-width.
export type Point = [number, number, number]
export const trails: Point[][] = [
  [[-3,-2,1.5],[-2,.6,1.6],[0,1,1.65],[3,-.45,1.22],[6,-1.75,1.04],[9,-1.45,1.1],[12,-1,1.15],[21,-1,1.3],[25,-.25,1.22],[28,2,1.08],[33,3.8,1.05],[39,3.3,1],[43,6,1],[44,10,1.2],[41,14,.95],[36,16,1],[33,19,1],[32,24,1.1],[29,27,1],[24,28,1],[19,27,1.1],[14,27,2.3]],
  [[6,-1.75,.92],[6.8,-5,.87],[5,-9,1],[3.5,-14,1.05],[4,-18,1],[5.7,-20.6,1],[6.2,-21,1]],
  [[3.5,-14,.79],[-.5,-15,.83],[-5,-18,1],[-11,-19,.84],[-16,-17,1],[-19,-13,.82],[-19,-8,.76],[-16,-4,.93],[-14,0,.89],[-10,2,.88],[-6,2,1],[-2,.6,1.4]],
  [[-16,-4,.9],[-22,-3,.85],[-27,1,1],[-30,7,1.15],[-28,13,.89],[-24,15,.97],[-18,14,.76],[-14,12,1],[-10,12,.92],[-6,15,.9],[-2,15,1],[2,12,.9],[2,9,.98],[.5,5,1.1],[0,1,1.4]],
  [[25,-.25,.96],[26,-5,.84],[25,-10,.88],[26,-15,.75],[25,-20,.85],[22,-22,.84],[19,-21,1.45]],
  [[28,2,.77],[26,6,.76],[27,9,.86],[31,12,.9],[36,16,1]],
]
export const landmarks = {
  Cabin:[0,1], Woodland:[-19,-9], Bend:[-27,1], Bridge:[16,-1], Pool:[4,-13],
  Waterfall:[5.7,-20.6], Bluff:[22,-21], Trail:[41,14], Ridge:[30,26], Lookout:[14,27],
  Mere:[-6,-73], Fen:[-52,31], Brook:[-42,-59],
} satisfies Record<string, number[]>
export const clamp=(t:number)=> Math.min(1,Math.max(0,t))
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t
export function smooth(a:number,b:number,t:number){
  const f=clamp((t-a)/(b-a))
  return f*f*(3-2*f)
}
export function rng(seed:number){
  return ()=> ((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
}
export function pathDistance(x:number,z:number){
  let d=20
  for(const path of trails){
    for(let i=1;i<path.length;i++){
      const a=path[i-1], b=path[i], u=b[0]-a[0], v=b[1]-a[1], dx=x-a[0], dz=z-a[1]
      if(Math.abs(dx)>14 || Math.abs(dz)>14)continue
      const t=clamp((u*dx+v*dz)/(u*u+v*v))
      d=Math.min(d,Math.sqrt((dx-u*t)**2+(dz-v*t)**2)-mix(a[2],b[2],t))
    }
  }
  return d
}
const {sin,cos,exp,abs,max,min}=Math
// The main channel flows south. Hold the lake nearly level across its basin.
const lake=(z:number)=>smooth(-96,-78,z)*smooth(-53,-70,z)
export function riverX(z:number){
  if(z < -25) return 13+smooth(-25,-39,z)*sin(z*.22)*5*(1-.62*lake(z))
  return 13+smooth(-22,-15,z)*1.1 + smooth(-12,-3,z)*1.9
    -smooth(1,12,z)*6-smooth(13,31,z)*11+smooth(28,55,z)*sin(z*.21)*6
}
export function riverWidth(z:number){
  return 2.35 + .19*sin(z*.84)+.13*sin(z*2.2)+.18*cos(z*.37)
    +5.8*smooth(-23.7,-17,z)*smooth(-6,-14,z)+.72*smooth(-5,-1,z)*smooth(4,0,z)
    +1.75*smooth(8,22,z) + lake(z)*(14.4+1.55*sin(z*.49)+1.1*cos(z*.29))
}
export const level=(z:number)=>-.84+6*smooth(-23.4,-24.6,z)-.021*max(-55,z)
export const brooks=[
  {start:-75,end:riverX(39),z:39,fords:[-52,-24],gradient:.035},
  {start:-70,end:riverX(-55),z:-55,fords:[-42,-15],gradient:.058}
]
type Brook = typeof brooks[number]
export function brookZ(x:number,brook:Brook){
  const u=x-brook.start
  return brook.z+smooth(0,9,u)*smooth(0,12,brook.end-x)*(3.1*sin(u*.208)+1.24*sin(u*.47+.15))
}
export function brookWidth(x:number,brook:Brook){
  const u=x-brook.start
  // Source bowls taper into small channels. Broad, slightly braided edges in the fen.
  return 1.31+.17*cos(x*.61)+.11*sin(x*1.43)+1.7*smooth(7,1,u)
    +marsh(x,brook.z)*(.92+.36*sin(x*.74))
}
export function marsh(x:number,z:number){
  if(z<24||z>54||x< -83||x> -31)return 0
  return smooth(1,.24,((x+57)/26)**2+((z-39)/15)**2)
}
function fordStrength(x:number,brook:Brook){
  return smooth(2.5,1.28,min(abs(x-brook.fords[0]),abs(x-brook.fords[1])))
}
export function shallowFord(x:number,z:number){
  const brook=brooks[z<0 ? 1:0]
  return fordStrength(x,brook)>.95 && abs(z-brookZ(x,brook))<brookWidth(x,brook)+.85
}
const mainBank=(x:number,z:number)=>abs(x-riverX(z))-riverWidth(z)
export function bank(x:number,z:number,main=mainBank(x,z)){
  if(x>40 || (z> -25 && z<9) || z< -85 || z>69)return main
  const brook=brooks[z<0 ? 1:0]
  const center=max(brook.start,min(brook.end,x))
  const dz=z-brookZ(center,brook)
  const reach=center===x ? abs(dz) : Math.sqrt((x-center)**2+dz*dz)
  return min(main,reach-brookWidth(center,brook))
}
export function waterLevel(x:number,z:number,main=mainBank(x,z)){
  const brook=brooks[z<0 ? 1:0], up=brook.end-x
  if(up<=4 || abs(z-brook.z)>22)return level(z)
  const elevation=level(brook.z)+brook.gradient*min(up,brook.end-brook.start)
  return mix(level(z),elevation,smooth(4,15,up)*smooth(22,9,abs(z-brook.z))*smooth(0,7,main))
}
export const bridgeX=16, bridgeZ=-1, span=8.6, deck=-.035
export function onBridge(x:number,z:number){return abs(z-bridgeZ)<=1.08 && abs(x-bridgeX)<span*.5}
export function ground(x:number,z:number){
  const main=mainBank(x,z), b=bank(x,z,main)
  const radius=max(abs(x),abs(z))
  const outside=smooth(44,65,radius)
  const border=16*smooth(99,106,radius+.66*sin(x*.31+z*.21))
  const water=waterLevel(x,z,main)
  const channel=brooks[z<0 ? 1:0]
  const ford=fordStrength(x,channel)*smooth(10,6,abs(z-channel.z))
  if(b<0) return border+water+max(-1.35,b*.66)*mix(1,.09,ford)
  const valley=-.021*z
  const field=smooth(0,5,max(-x-8,x-4,-z-7,z-3))
  const noise=.22*sin(x*.53+z*.31)+.15*cos(z*.81-x*.17)+.095*sin(z*1.33+x*.58)
  const uplands=6*mix(smooth(-21.8,-26+.8*sin(x*.6),z),smooth(-13,-34,z),outside) + 5*smooth(-19,-45,z)
  const west=4*smooth(-12,-34,x)+4*exp(-(((x+26)/7)**2+((z+9)/6)**2))
  const cliff=24-.24*(x-14)+sin(x*.8)*.45+sin(x*1.8)*.21
  const shelf=smooth(5.7,12.6,x)*mix(smooth(cliff-1.6,cliff+1.6,z),smooth(-2,29,z),smooth(19,32,x))
  const east=15.2*shelf*(1-.81*smooth(31,64,z))+smooth(22,44,x)*1.7
  const rolls=outside*(2.45*sin(.094*x+.07*z)+2.26*cos(.071*x-.123*z)+1.25*cos(.14*x+.11*z))
  const base=field*(valley+noise*(1-.48*outside)+west+east+uplands+rolls+1.4*sin(z*.15)*sin(x*.22)*smooth(5,20,b))
  const fen=marsh(x,z)
  const lowland=mix(base,water+.54+noise*.43,fen)
  const shore=water+mix(.84,.27,max(ford,fen))*smooth(-.4,1.6,b)
  const apron=max(outside,smooth(27,8,abs(z-39))*smooth(6,-10,x),smooth(-28,-46,z))
  return border+mix(shore,lowland,smooth(1,6+apron*15,b)) - .045*(1-smooth(0,.35,b))
}
export const floor=(x:number,z:number)=>onBridge(x,z)? deck : ground(x,z)
export function slope(x:number,z:number){
  return Math.hypot(ground(x+.2,z)-ground(x-.2,z),ground(x,z+.2)-ground(x,z-.2))/.4
}
