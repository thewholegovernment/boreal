import * as T from 'three'
import {furStall} from './villageMarket'
import {Lot,parcel,bark,ash,sawn,slate,iron,flax,wood,sides,type Estate,type Point} from './villageLot'

function canoe(m:Lot,x:number,z:number,yaw:number,h=-1.1){
  // Birch bark strakes meet at upswept ends. A few dark lashings stand
  // proud of the gunwale. The empty canoe rides low against the dock.
  const pt=(a:number,b:number,y:number):Point=>[
    x+a*Math.cos(yaw)+b*Math.sin(yaw),h+y+.32*(b/2.52)**4,
    z+b*Math.cos(yaw)-a*Math.sin(yaw)]
  for(let i=0;i<14;i++){
    const a=(i-7)*.36,b=a+.36
    const width=(u:number)=>.532*(1-(u/2.52)**2)
    const r=width(a),q=width(b)
    m.beam(pt(0,a,.02),pt(0,b,.02),r+q+.05,.084,bark)
    for(const s of sides){
      m.beam(pt(s*r,a,.182),pt(s*q,b,.182),.077,.35,0xc49763)
      m.beam(pt(s*r,a,.373),pt(s*q,b,.373),.067,.058,bark)
      if(i%2===0)m.beam(pt(s*r*.98,a,0),pt(s*r,a,.391),.053,.046,wood)
    }
    if(i%4===1)m.beam(pt(-r,a,.318),pt(r,a,.318),.134,.07,sawn)
  }
}

function landing(scene:T.Scene,estate:Estate){
  const {m,pane,finish}=parcel(scene,estate,380,990)
  for(let i=0;i<45;i++)m.box(-.339+i*.3222,-.064,0,.315,.147,3.004+.091*m.r(),0x8a6b50)
  for(let i=0;i<26;i++)m.box(9.5,-.071,-9.838+i*.327,3.028+.082*m.r(),.147,.321,0x8a6b50)
  function post(x:number,z:number,lamp=false){
    m.beam([x,-2.29,z],[x,lamp?2.524:.604+m.r()*.284,z],.317,.317,bark,8,0,sawn)
    for(let i=0;i<4;i++)m.beam([x,.223+i*.053,z],[x,.276+i*.053,z],.368,.367,0xb28d5e,9)
    if(lamp)m.lamp(pane,x,1.833,z+.394)
  }
  for(const s of sides){
    m.box(6.8,-.215,s*1.273,14.47,.242,.251,bark)
    for(const x of [.3,3.677,7.641,11.31,13.82])post(x,s*1.43,x===3.677&&s<0)
    m.box(9.5+s*1.302,-.234,-5.719,.222,.248,8.575,bark)
    for(const z of [-3.47,-6.57,-9.817])post(9.5+s*1.414,z,z< -9&&s===1)
  }
  m.barrel(2.53,.989);m.crate(3.594,.898);m.crate(3.54,.899,.796,.677)
  m.barrel(8.566,-4.53);m.barrel(8.562,-5.333);m.crate(10.385,-8.765)
  m.stack(-2.279,2.957,9,3.38)
  canoe(m,7.21,-5.376,.021)
  canoe(m,10.68,2.348,1.489)
  m.beam([7.22,-.51,-7.74],[8.086,.328,-6.57],.043,.039,flax,5)
  m.beam([13.152,-.488,2.528],[13.82,.337,1.43],.043,.043,flax,5)
  finish()
}

function sawmill(scene:T.Scene,estate:Estate){
  const {m,group,finish}=parcel(scene,estate,386,959)
  // Undershot wheel on the outer pair of river piles, separate from the
  // fixed stages so that the whole wheel rotates in one draw.
  m.beam([-4.12,.771,0],[1.47,.771,0],.409,.41,ash,10)
  for(const x of [-2.17,1.03]){
    for(const s of sides){
      m.beam([x,-2.55,s*1.822],[x,1.176,s*1.822],.346,.348,bark,8,0,sawn)
      m.beam([x,-.81,s*1.822],[x,.562,0],.242,.236,wood)
    }
    m.box(x,.565,0,.344,.302,4.494,wood)
  }
  const wheel=new Lot(estate,386,959)
  for(let i=0;i<18;i++){
    const point=(x:number,n:number,r:number):Point=>[x,Math.cos(n*Math.PI/9)*r,Math.sin(n*Math.PI/9)*r]
    for(const s of sides){
      wheel.beam(point(s*.575,i,1.943),point(s*.575,i+1,1.943),.153,.237,bark)
      if(i%3===0)wheel.beam(point(s*.575,i,0),point(s*.575,i,1.97),.154,.166,sawn)
    }
    wheel.beam(point(0,i,1.697),point(0,i,2.255),1.397,.109,wood)
  }
  wheel.beam([-.714,0,0],[.71,0,0],.766,.761,iron,9)
  const rotor=wheel.add(group);rotor.position.y=.771
  m.stack(-13.924,6.023,8,5.39)
  m.block(-5.146,7.623,2.842,6.228)
  for(let i=0;i<7;i++){
    for(let j=0;j<5;j++)m.box(-6.158+j*.493,.102+i*.149,7.647+.19*m.r(),.459,.139,6.107,sawn)
    if(i%3===0)for(const z of [5.34,9.923])m.box(-5.15,.19+i*.15,z,2.783,.05,.29,bark)
  }
  finish()
  let last=0
  return (t:number,ice:number)=>{
    rotor.rotation.x+=Math.min(.12,t-last)*.387*(1-ice)
    last=t
  }
}

function forge(scene:T.Scene,estate:Estate){
  const {m,pane,finish}=parcel(scene,estate,336,980)
  m.block(-2.921,3.773,1.396,1.44)
  for(let j=0;j<3;j++)for(let i=-1;i<=1;i++)m.rock(-2.934+i*.439,j*.283+.151,3.769,.634,.371,1.49,slate)
  m.box(-2.934,.943,3.739,1.321,.1,1.23,ash)
  // Banked coals behind an iron lip and a pair of long tongs.
  pane.box(-2.92,1.014,3.79,1.068,.075,.899,0xff6426)
  m.light(-2.92,1.18,3.79)
  for(const s of sides){
    m.box(-2.92,1.066,3.79+s*.469,1.21,.167,.072,iron)
    m.beam([-3.258,1.138,3.69+s*.085],[-1.968,1.124,3.74-s*.179],.05,.047,iron)
  }
  for(let i=0;i<13;i++)m.rock(-3.369+(i%4)*.252,1.018,3.455+Math.floor(i/4)*.186,.216,.188,.198,ash)
  // Handcart in for a repair. One spare rim leans beside the wheelwright.
  function rim(x:number,z:number,lean:number){
    const p=(i:number,r:number):Point=>[x+lean*Math.cos(i*.393)*r,.716+Math.cos(i*.393)*r,z+Math.sin(i*.393)*r]
    for(let i=0;i<16;i++){
      m.beam(p(i,.662),p(i+1,.662),.103,.083,bark)
      m.beam(p(i,.709),p(i+1,.709),.089,.03,iron)
      if(i%2===0)m.beam(p(i,0),p(i,.662),.054,.056,sawn)
    }
  }
  m.block(5.477,1.331,2.01,2.42)
  for(const s of sides){
    rim(5.477+s*.859,1.299,0)
    m.box(5.477+s*.729,.786,2.067,.105,.11,4.468,wood)
    for(let i=0;i<3;i++)m.box(5.477+s*.72,.991+i*.177,1.24,.096,.16,2.392,sawn)
  }
  m.box(5.477,.867,1.246,1.492,.154,2.411,wood)
  rim(4.151,-1.522,-.34)
  finish()
}

export function* trade(scene:T.Scene,estate:Estate){
  forge(scene,estate)
  furStall(scene,estate)
  yield
  landing(scene,estate)
  yield
  const wheel=sawmill(scene,estate)
  const {m,finish}=parcel(scene,estate,368,982)
  m.barrel(-3.661,-.45);m.barrel(-2.915,-.49);m.crate(-3.569,.424)
  m.barrel(3.473,-.663);m.crate(4.399,-.516);m.crate(4.377,-.56,.796,.624)
  finish()
  return wheel
}
