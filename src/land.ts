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
  Waterfall:[5.7,-20.6], Bluff:[22,-21], Trail:[41,14], Ridge:[30,26], Lookout:[14,27]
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
export function riverX(z:number){
  if(z < -25) return 13+smooth(-25,-39,z)*sin(z*.22)*5
  return 13+smooth(-22,-15,z)*1.1 + smooth(-12,-3,z)*1.9
    -smooth(1,12,z)*6-smooth(13,31,z)*11+smooth(28,55,z)*sin(z*.21)*6
}
export function riverWidth(z:number){
  return 2.35 + .19*sin(z*.84)+.13*sin(z*2.2)+.18*cos(z*.37)
    +5.8*smooth(-23.7,-17,z)*smooth(-6,-14,z)+.72*smooth(-5,-1,z)*smooth(4,0,z)
    +1.75*smooth(8,22,z)
}
export const bank=(x:number,z:number)=>abs(x-riverX(z))-riverWidth(z)
export const level=(z:number)=>-.84+6*smooth(-23.4,-24.6,z)-.021*z
export const bridgeX=16, bridgeZ=-1, span=8.6, deck=-.035
export function onBridge(x:number,z:number){return abs(z-bridgeZ)<=1.08 && abs(x-bridgeX)<span*.5}
export function ground(x:number,z:number){
  const b=bank(x,z)
  const valley=-.021*z
  if(b<0) return level(z)+max(-1.35,b*.66)
  const field=smooth(0,5,max(-x-8,x-4,-z-7,z-3))
  const noise=.22*sin(x*.53+z*.31)+.15*cos(z*.81-x*.17)+.095*sin(z*1.33+x*.58)
  const uplands=6*smooth(-21.8,-26+.8*sin(x*.6),z) + 5*smooth(-19,-45,z)
  const west=4*smooth(-12,-34,x)+4*exp(-(((x+26)/7)**2+((z+9)/6)**2))
  const cliff=24-.24*(x-14)+sin(x*.8)*.45+sin(x*1.8)*.21
  const shelf=smooth(5.7,12.6,x)*mix(smooth(cliff-1.6,cliff+1.6,z),smooth(-2,29,z),smooth(19,32,x))
  const east=15.2*shelf+smooth(22,44,x)*1.7
  const border=14*smooth(48,56,max(abs(x+3),abs(z))+.6*sin(x+z))
  const base=field*(valley+noise+west+east+uplands+border+1.4*sin(z*.15)*sin(x*.22)*smooth(5,20,b))
  const gorge=14*smooth(46,53,abs(z))*smooth(0,1,b)
  const shore=level(z)+.84*smooth(-.4,1.6,b)+gorge
  return mix(shore,base,smooth(1,6,b)) - .045*(1-smooth(0,.35,b))
}
export const floor=(x:number,z:number)=>onBridge(x,z)? deck : ground(x,z)
export function slope(x:number,z:number){
  return Math.hypot(ground(x+.2,z)-ground(x-.2,z),ground(x,z+.2)-ground(x,z-.2))/.4
}
