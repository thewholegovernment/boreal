import * as T from 'three'
import {cutaway} from '../air'
import {Joinery,timberWeather} from '../cabin'
import type {Environment} from '../environment'
import type {Site} from '../survival/sites'
import {height} from './land'

const {abs,sin,cos}=Math
const bark=0x664635, cedar=0x926442, heart=0xc09665, char=0x392921, rope=0x9c7a50
const iron=0x463932, sage=0x555b39, sides=[-1,1]
type Block=[x:number,z:number,w:number,d:number]
type Point=[number,number,number]

// One weatherable mesh per site. A local datum lets the posts find the
// slope while keeping the eaves, axle and other joinery true.
class Sitework extends Joinery{
  y:number
  boxes:Block[]=[]
  constructor(readonly x:number,readonly z:number){
    super()
    this.y=height(x,z)
  }
  foot(x:number,z:number){return height(this.x+x,this.z+z)-this.y}
  block(x:number,z:number,width:number,depth:number){
    this.boxes.push([x,z,width/2+.19,depth/2+.19])
  }
  post(x:number,z:number,y:number,d:number,tint=bark){
    this.beam([x,this.foot(x,z)-.14,z],[x,y,z],d,d,tint,8,.1,heart,.164)
    this.block(x,z,d,d)
  }
  stone(x:number,z:number,d:number,h:number,c:number){
    this.rock(x,this.foot(x,z)+h*.21,z,d,h,d*.8,c)
  }
  addTo(scene:T.Scene,name:string){
    const root=new T.Group()
    root.name=name
    root.position.set(this.x,this.y,this.z)
    this.add(root)
    root.matrixAutoUpdate=false
    root.updateMatrix()
    scene.add(root)
  }
  open(x:number,z:number){
    const u=x-this.x,v=z-this.z
    if(abs(u)<10&&abs(v)<10)for(const [a,b,w,h] of this.boxes)
      if(abs(a-u)<w&&abs(b-v)<h)return false
    return true
  }
}

// The last load never made the river. The teamsters' sled runners were
// replaced by wheels for the downhill haul. One has come off its axle.
function skidway(){
  const m=new Sitework(-412,-272)
  const pitch=(x:number)=>.45-x*.035
  const wheel=(x:number,y:number,z:number,tilt:number)=>{
    const at=(a:number,r:number):Point=>[x+r*cos(a),y+r*sin(a)*cos(tilt),z+r*sin(a)*sin(tilt)]
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,b=a+Math.PI/8
      m.beam(at(a,.68),at(b,.68),.091,.09,bark)
      m.beam(at(a,.73),at(b,.73),.053,.043,iron)
      if(i%2)m.beam([x,y,z],at(a,.65),.08,.058,cedar,6)
    }
    m.beam([x,y+.13*sin(tilt),z-.13*cos(tilt)],[x,y-.13*sin(tilt),z+.13*cos(tilt)],.253,.253,bark,8,.2,heart)
  }
  // A charred bunkhouse reduced to two walls and a slipped ridge beam.
  for(let i=0;i<11;i++){
    const y=i*.205-.17,edge=1.39-.12*i-.7*m.r()
    m.beam([-5.62,y,-4.08],[edge,y,-4.13],.238,.22,i<3?bark:char,9,.15,0x664437,.173)
    if(i<7)m.beam([-5.4,y,-4.32],[-5.48,y,(i>2?-1.52:.4)+m.r()*.64],.24,.215,char,8,.26,0x6a4535,.139)
  }
  m.block(-2.13,-4.08,6.97,.24)
  m.block(-5.4,-1.62,.25,5.21)
  m.post(-4.4,-3.66,3.93,.37,char)
  m.beam([-4.44,3.64,-3.6],[1.8,.14,-2.51],.319,.25,char)
  m.block(-1.39,-3.11,6.32,1.18)
  for(let k=0;k<13;k++){
    const x=-3.19+k*.311,z=-1.13+m.r()
    m.beam([x,2.73-.559*(x+3),-3.39+(x+3)*.16],[x-.21,m.foot(x-.21,z),z],.336,.082,k%3?0x483329:char)
  }
  m.block(-1.34,-1.72,4,2.4)
  // Cart bed, traces and rolled logs.
  for(const s of sides){
    m.beam([-.64,pitch(-.64),1.24+.62*s],[4.72,pitch(4.72),1.24+.55*s],.21,.23,bark)
    for(const x of [-.41,2.64])m.beam([x,.41,1.24+.68*s],[x,1.32,1.26+.77*s],.161,.196,cedar)
  }
  for(let i=0;i<5;i++){
    const x=-.55+i*.776
    m.beam([x,pitch(x)+.16,.41],[x,pitch(x)+.16,2.12],.253,.15,cedar)
  }
  m.beam([1.11,.48,.12],[1.11,.598,2.35],.188,.172,iron,8)
  wheel(1.11,.6,2.28,.19)
  wheel(3.18,m.foot(3.18,2.84)+.108,2.84,1.48)
  for(let i=0;i<4;i++)m.beam([-1.57,.862,.79+i*.277],[3.41,.743,.79+i*.277],.28,.28,bark,9,.1,heart,.16)
  m.block(.94,1.36,4.97,2.1)
  m.block(3.98,1.19,1.34,1.37)
  for(let i=0;i<7;i++){
    const z=-4.82+i%4*.54,y=m.foot(4.11,z)+.214+(i>3?.412:0)
    m.beam([3.42-.15*m.r(),y-.164,z],[6.82-.34*m.r(),y+.24,z+.12],.49,.49,char,9,.06,0x94633b,.19)
  }
  m.block(5.15,-3.98,3.54,2.06)
  return m
}

// Turned stems, crooked ribs, broken lacing, a seine stretched for mending.
// This canoe has been dragged well above the summer waterline.
function netCamp(){
  const m=new Sitework(-198,-405)
  const point=(t:number,s:number,f:number):Point=>{
    const x=1.86+2.62*t
    const w=(1-t*t)*(.32+.27*f)
    return [x,.14-.061*x+.41*f+.51*t**6,-1.31+.27*x+s*w]
  }
  for(const x of [.33,3.42]){
    const z=-1.31+.27*x
    m.beam([x,m.foot(x,z-.91),z-.91],[x,m.foot(x,z+.89),z+.89],.26,.24,bark,8,.4,heart)
  }
  for(let i=0;i<18;i++){
    const a=i/9-1,b=(i+1)/9-1
    for(const s of sides){
      for(let k=0;k<4;k++){
        const p=point(a,s,k*.27),q=point(b,s,k*.27)
        m.beam(p,q,.069,.141,k===2?0x8c402e:k===3?bark:0xd0ab72)
      }
      if(i%2)m.beam(point(a,s,0),point(a,s,1),.079,.06,bark,6)
    }
    m.beam(point(a,0,0),point(b,0,0),.65*(1-a*a)+.046,.042,cedar)
  }
  for(const t of [-.58,-.21,.48])m.beam(point(t,-1,.94),point(t,1,.94),.165,.058,heart)
  m.block(1.84,-.78,5.13,1.35)
  // An old, sagging diamond net across the two drying poles.
  for(const x of [-4.12,-.68])m.post(x,-3.37,2.23,.143)
  const cord=(t:number,k:number):Point=>[-4.12+3.44*t,1.94-.49*sin(t*3.14)-k*.129,-3.37+k*.012]
  for(let j=0;j<20;j++){
    const a=j/20,b=(j+1)/20
    m.beam(cord(a,0),cord(b,0),.043,.038,rope,5)
    for(let k=1;k<=7;k++)if(j<13||k<6||j>16){
      m.beam(cord(a,k-1),cord(b,k),.018,.018,0x756245)
      m.beam(cord(a,k),cord(b,k-1),.018,.018,0x786649)
    }
    if(j%3===1)m.beam(cord(a,0),cord(b,0),.132,.13,heart,7)
  }
  m.block(-2.41,-3.33,3.36,.12)
  const y=m.foot(-2,-.4)
  m.beam([-2,y-.09,-.4],[-2,y+.018,-.4],1.13,1.13,char,10)
  for(let j=0;j<11;j++)m.stone(-2+.61*cos(j*.571),-.4+.61*sin(j*.571),.36,.25,0x645d51)
  for(let j=0;j<4;j++)m.beam([-2.38,y+.06,-.69+j*.13],[-1.71,y+.079,-.511+j*.107],.107,.122,char,7)
  return m
}

function stonecroft(){
  const m=new Sitework(-399,204)
  // A hearth still stands on the uphill side. The opening and a worn
  // threshold face the road, with only a few courses left on that side.
  for(let i=0;i<10;i++){
    const w=i<4?1.38:1.31-(i-3)*.096
    m.rock(2.52,.41+i*.339,-2.28,w,.46,.97,0x72695f)
  }
  m.block(2.52,-2.28,1.28,.94)
  for(const s of sides)for(let i=0;i<4;i++){
    m.rock(2.54+s*.686,.37+i*.28,-1.74,.431,.36,1.57,0x77695a)
  }
  m.beam([1.57,1.49,-1.53],[3.49,1.49,-1.53],.81,.26,0x645a4c)
  m.block(2.54,-1.55,1.91,1.26)
  for(const s of sides){
    for(let i=0;i<10;i++){
      const z=-2.42+i*.471,x=s<0?-1.64:4.04
      if(s<0&&i>3&&i<8)continue
      for(let j=0;j<(i<3?3:2);j++)m.rock(x,m.foot(x,z)+.09+j*.213,z,.51,.29,.52,j||i%2?0x847862:sage)
      m.block(x,z,.42,.47)
    }
    for(let i=0;i<11;i++){
      const x=-1.44+i*.491,z=s*2.48
      if(s>0&&i>3&&i<7)continue
      const n=s>0?1:2+Math.floor(m.r()*4)
      for(let j=0;j<n;j++)m.rock(x,m.foot(x,z)+.06+j*.237,z,.59,.312,.54,i%3||j?0x82796a:sage)
      if(n>1)m.block(x,z,.49,.48)
    }
  }
  for(let i=0;i<22;i++)m.stone(-1.9+m.r()*6.76,2.92+m.r()*1.55,m.r()*.28+.14,.12,0x84796b)
  return m
}

const bed={x:-608.2,z:-628.55,yaw:Math.PI/2}
function shelter(){
  const m=new Sitework(bed.x,bed.z),lid=new Joinery(),blanket=new Joinery()
  const pitch=(z:number)=>1.88+.338*z
  for(const s of sides){
    const x=s*1.817
    m.post(x,1.19,pitch(1.19),.219)
    m.post(x,-1.33,pitch(-1.33),.207)
    for(let k=0;k<8;k++){
      const y=k*.185-.08
      m.beam([-1.98,y,-1.32],[2.024,y,-1.32],.22,.212,k%2?bark:cedar,8,.16,heart,.17)
      if(k>5&&s<0)continue
      m.beam([x,y,-1.48],[x,y,1.41-k*.26],.22,.202,bark,8,.15,heart,.14)
    }
    m.block(x,-.061,.197,2.73)
    lid.beam([x,1.69,1.19],[s*1.27,2.23,1.19],.147,.13,cedar,7)
  }
  m.block(0,-1.32,4.03,.23)
  lid.beam([-2.08,2.19,1.19],[2.21,2.19,1.19],.191,.211,bark,9,.14,heart,.18)
  for(let i=-5;i<=5;i++){
    const x=i*.393,a=-1.79-m.r()*.12,b=1.49+.16*m.r()
    lid.beam([x,pitch(a),a],[x,pitch(b),b],.39,.146,i%3?0x6f5041:0x604733,4,.14*m.r())
    for(let k=0;k<7;k++){
      const z=-1.781+k*.461
      lid.beam([x,pitch(z)+.141,z],[x,pitch(z+.631)+.049,z+.631],.398,.047,
        k<4&&m.r()<.3?sage:m.r()<.5?0x805740:0x936a4e)
    }
  }
  for(const z of [-1.46,.41,1.4])
    lid.beam([-2.28,pitch(z)+.18,z],[2.31,pitch(z)+.18,z+.039],.131,.149,bark,8,.13,heart,.16)
  // A single length of coarse striped wool, tightly rolled at its head.
  for(let i=0;i<28;i++){
    const x=-1.11+i*.08,y=m.foot(x,0)
    blanket.beam([x,y+.049,-.479],[x,y+.052,.471],.082,.098,[1,3,21,23].includes(i)?0xd6bf87:0x8b4530)
  }
  blanket.beam([-1,.166,-.49],[-1,.166,.49],.279,.284,0xb6a17f,9)
  for(let i=0;i<10;i++){
    const u=1.37+i%3*.127,y=.036+Math.floor(i/3)*.139
    m.beam([u,y,-.74],[u,y,-.17],.156,.152,bark,8,0,heart)
  }
  // A pair of ash bows with rawhide webbing hanging from the rail.
  for(const u of [-1.29,-.87]){
    const rim=(i:number):Point=>[u+.171*cos(i*.3927),.72+.48*sin(i*.3927),-1.13]
    for(let i=0;i<16;i++)blanket.beam(rim(i),rim(i+1),.052,.047,0xc59356,6)
    for(let i=0;i<6;i++){
      blanket.beam(rim(i-3),rim(10-i),.019,.016,rope)
      blanket.beam(rim(i-3),rim(9-i),.019,.016,rope)
    }
  }
  return {m,lid,blanket}
}

export function relics(scene:T.Scene){
  const first=scene.children.length
  const {m,lid,blanket}=shelter()
  const roofMesh=new T.Group()
  roofMesh.position.set(m.x,m.y,m.z)
  scene.add(roofMesh)
  lid.add(roofMesh)
  const bedding=new T.Group()
  bedding.position.copy(roofMesh.position)
  scene.add(bedding)
  blanket.add(bedding,false,'warm')
  const works=[skidway(),netCamp(),stonecroft(),m]
  const names=['Burned skidway','Drying seine','Stonecroft ruins','Mirror Ponds lean-to']
  works.forEach((w,i)=>w.addTo(scene,names[i]))
  const reveal=cutaway(scene.children.slice(first))
  const sites:Site[]=[{id:'mirror-bed',kind:'bed',...bed,stand:bed}]
  const roof=(x:number,z:number)=>abs(x-bed.x)<1.72&&abs(z-bed.z)<1.27
  function open(x:number,z:number){
    for(const site of works)if(!site.open(x,z))return false
    return true
  }
  function render(t:number,p:T.Vector3,e:Environment,camera:T.OrthographicCamera){
    roofMesh.visible=!roof(p.x,p.z)
    timberWeather(e)
    reveal(p,camera)
  }
  return {open,roof,render,sites}
}
