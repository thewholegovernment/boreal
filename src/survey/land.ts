// An independent test watershed. All coordinates are in metres. The low
// waterline is the datum. Height, paths and planting never depend on load order.
import {mix,smooth} from '../land'

const {sin,cos,abs,exp,max,min,floor}=Math
export const east=1000,south=1200,side=24,res=48,stride=res+1
export const tile=(x:number)=>floor(x/side)
export const key=(i:number,j:number)=>i*1024+j
export function seed(i:number,j:number){
  let n=Math.imul(i,374761393)^Math.imul(j,668265263)^1756
  n=Math.imul(n^(n>>>13),1274126177)
  return (n^(n>>>16))>>>0
}
function noise(x:number,z:number){
  const i=floor(x),j=floor(z),u=smooth(0,1,x-i),v=smooth(0,1,z-j)
  return mix(mix(seed(i,j),seed(i+1,j),u),mix(seed(i,j+1),seed(i+1,j+1),u),v)/4294967296
}
const bell=(a:number)=>exp(-a*a)

// A broad meander feeds the lake. At the gravel bar the tread continues
// through the water. The ice veneer elsewhere carries no weight.
export const channel=(z:number)=>smooth(5,150,abs(z))*(32*sin(.009*z)+16*sin(.026*z))+.92*sin(.14*z)
export const width=(z:number)=>5.5+1.2*sin(z*.046)+.49*sin(z*.31)+
  smooth(-73,-182,z)*smooth(-438,-342,z)*(57+9*cos(z*.05))+19*bell((z-725)/190)
export const bank=(x:number,z:number)=>abs(x-channel(z))-width(z)
export function path(x:number){
  const d=abs(x)
  return smooth(9,28,d)*(-.148*x+2.2*sin(.13*x)+.44*sin(.36*x))+
    smooth(100,255,d)*(26*sin(x*.013)+5*sin(x*.048))-
    smooth(13,73,x)*smooth(174,79,x)*23
}
export const scar=(x:number,z:number)=>smooth(200,68,Math.hypot(x+554,z-69))
export const fen=(x:number,z:number)=>smooth(130,16,bank(x,z))*smooth(422,638,z)
export const crown=(x:number,z:number)=>bell((x-656)/235)*bell((z+140)/316)
const cut=(x:number)=>smooth(10,32,x)*smooth(113,79,x)

export function height(x:number,z:number){
  const b=bank(x,z),d=z-path(x)
  const bar=1-smooth(1.6,4.3,abs(d))
  if(b<=0)return -.27*min(1,-b)-1.02*smooth(0,-3.2,b)*(1-bar)
  const shoulder=smooth(.7,4,abs(d))
  const north=smooth(-360,-1030,z)
  const coast=smooth(0,1,b/190)
  const knoll=bell((x+286)/225)*bell((z-132)/215)
  const ridges=8+16*noise(x/134,z/162)+67*crown(x,z)+49*knoll+
    north*(42+78*noise(x/205,z/267))
  // Low, broken benches keep the long approaches from feeling level.
  const fold=sin(x*.044+z*.032)+.37*sin(z*.088-x*.063)+.23*sin(x*.113+z*.09)
  const ribs=smooth(.41,1.05,fold)*(1.7+1.85*shoulder)
  const valley=coast*ridges*(1-.84*fen(x,z))+
    smooth(0,83,b)*(4.8+3*sin(x*.048+z*.033)+5*noise(x/39,z/46))
  // Two angled rock benches leave a traversable shelf between them. The
  // shoulders weather independently while the central ramp stays intact.
  const p=noise(x*.21,z*.23),q=noise(x*.69,z*.69)
  const rough=shoulder*(1.35*(p-.5)+.29*(q-.5))
  const wall= -d+rough+shoulder*(.62*sin(.46*x)+1.3*sin(.19*x))
  const shelf=cut(x)*smooth(58,17,abs(d))*((4.8+1.8*sin(.14*x))*smooth(2.2,5.6,wall)+
    4.2*smooth(6,8.9,wall)-10.4*smooth(2.8,6.9,-wall))
  const bluff=smooth(8,91,x)*smooth(176,89,x)*smooth(105,19,abs(d)) * 15
  // A promontory high over the eastern shore and an exposed rock spine
  // beyond the treeline. The steep rims break into gentle saddles.
  const point=bell((z+248)/70)*smooth(2,14,b)*smooth(125,36,b)*smooth(0,17,x)*13
  const ledge=(z+142+16*sin(.019*x)+rough*2+6*sin(.054*x))
  const granite=smooth(0,25,b)*smooth(6,66,abs(d))*crown(x,z)*smooth(3,10,-ledge)*smooth(-114,-44,ledge)*13
  // The eastern trail follows the rim of a glacial hollow. A much lower
  // stand of spruce is visible across it, with a way around either end.
  const hollow=smooth(539,616,x)*smooth(776,682,x)*smooth(-95,-39,d)
  const rim= -d+2.1*sin(x*.086)+.82*sin(x*.34)+rough
  const cirque=hollow*(7*smooth(5,10,rim)+13*smooth(12,21,rim))
  const foothills=1.42+1.61*noise(x*.047,z*.057)+rough*.55+.32*noise(x*.13,z*.14)
  const rise=valley+smooth(110,190,b)*ribs+smooth(0,16,b)*foothills+max(0,bluff+shelf)+point+granite-cirque
  return .31*min(1,b)+rise
}
export function district(x:number,z:number,y=height(x,z)){
  if(z< -720)return 'North Divide'
  if(z>490&&bank(x,z)<125)return 'Sedge Flats'
  if(z< -91&&z> -436&&bank(x,z)<92)return 'Otter Lake'
  if(x>320&&x<=803&&y>61)return 'Windward Heights'
  if(x>=-680&&scar(x,z)>.2)return 'Cinder Wood'
  if(abs(x)<14)return 'Gravel Ford'
  if(x>10&&x<139&&abs(z-path(x))<60)return x<58?'The Stair':'Upper Ledge'
  if(x< -680)return 'Western Spruce'
  if(x< -166)return 'Poplar Hills'
  if(x>803)return 'East Hollow'
  return x<0?'Hemlock Bend':'Granite Woods'
}
export type Point={x:number,z:number}
export const onPath=(x:number)=>({x,z:path(x)})
const shore=(z:number,d:number)=>({x:channel(z)+width(z)+d,z})
// Keep planting independent of where the guide starts a walk.
export const clearings:Record<string,Point>={
  'The Stair':onPath(38),'Gravel Ford':onPath(-7),'Upper ledge':onPath(65),
  'Otter Lake':shore(-248,14),'Poplar Hills':onPath(-295),'Western Spruce':onPath(-998),
  'Cinder Wood':onPath(-554),'Windward Heights':onPath(645),'East Hollow':onPath(998),
  'Sedge Flats':shore(710,2),'North Divide':{x:446,z:-1030}
}

export const stops:Record<string,Point>={
  ...clearings,
  'Upper ledge':{x:70.31,z:path(70.31)-.694},
  'Granite Woods':{x:205.2,z:path(205.2)-.77}
}
