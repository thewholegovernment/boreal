import * as T from 'three'
import {Joinery} from '../cabin'
import {ground} from './land'

type Point=[number,number,number]
const {sin,cos,PI}=Math
const bark=0x65402e,cut=0xd1a66f,flax=0xc49e65,reed=0xb7864a

// A loose shoulder strap, a blackened inside and alternating willow bands.
function creel(m:Joinery,x:number,z:number){
  const y=ground(x,z)
  const rim=(i:number,h:number,r=1):Point=>{
    const a=i*PI/6
    return [x+.36*r*cos(a),y+h+.064*r*cos(a),z+.234*r*sin(a)]
  }
  m.beam([x,y-.088,z],[x,y+.31,z],.574,.371,0x43291e,12)
  for(let i=0;i<12;i++){
    m.beam(rim(i,-.07,.79),rim(i,.46),.038,.043,bark,5)
    for(let j=0;j<6;j++){
      const r=j===5?1.03:.82+.18*sin(j*.51)
      const h=.036+j*.081
      m.beam(rim(i,h,r),rim(i+1,h,r),j===5?.064:.038,.077,(i+j)%2?reed:cut)
    }
    const strap=(a:number):Point=>[x-.346*cos(a),y+.399-.061*cos(a)+.39*sin(a),z+.19*sin(a)]
    m.beam(strap(i*PI/12),strap((i+1)*PI/12),.064,.035,0x714329)
  }
}

export function net(scene:T.Scene){
  const model=new T.Group(),m=new Joinery()
  const x=22.3,z=-66,y=ground(x,z)+2.02
  const rail=(u:number)=>y+.089*u
  for(const s of [-1,1]){
    const u=1.41*s,h=rail(u),px=x+u
    const fork:Point=[px,h-.28,z-.014]
    m.beam([px+.078*s,ground(px,z)-.16,z],fork,.156,.178,bark,7,.08,cut,.21)
    for(const d of [-1,1]){
      m.beam(fork,[px+.053*s,h+.16+.121*m.r(),z+.178*d],.088,.096,bark,6,.21,cut)
    }
    for(let i=0;i<3;i++){
      const a=px+(i-1)*.044
      m.beam([a,h-.175,z-.067],[a+.046,h+.081,z+.074],.041,.041,flax)
    }
  }
  m.beam([x-1.77,rail(-1.77),z],[x+1.69,rail(1.69),z],.142,.139,0x906034,7,.36,cut,.12)

  // Sag each course between the lashings. Lace the diamonds in opposing
  // directions, leaving a torn opening and a short piece of loose selvage.
  const knot=(i:number,j:number):Point=>{
    const f=i/16,t=j/9,u=(f-.5)*(2.5-.32*t)+.066*t*sin(i*.86)
    const sag=.11*sin(f*4*PI)**2+.26*sin(f*PI)*t+.11*sin(i*.56)*t
    return [x+u,rail(u)-.049-j*.129-sag,z+.072+t*(.05+.079*sin(i*1.32))]
  }
  const whole=(i:number,j:number)=>!(i>=9&&i<=11&&j>=4&&j<=6||i<3&&j>=7||i>13&&j===9)
  for(let j=0;j<=9;j++)for(let i=j%2;i<=16;i+=2){
    if(!whole(i,j))continue
    const a=knot(i,j)
    if(j<9)for(const d of [-1,1]){
      if(i+d<0||i+d>16||!whole(i+d,j+1))continue
      m.beam(a,knot(i+d,j+1),.029,.029,d===1?flax:0x926c47)
    }
    if(!j&&i<16)m.beam(a,knot(i+2,0),.046,.046,flax)
    if(!j&&i%4===0){
      m.beam([a[0],a[1]+.14,z-.044],a,.049,.05,flax)
      m.beam([a[0]-.089,a[1]-.014,a[2]],[a[0]+.089,a[1]-.014,a[2]],.132,.124,cut,7,.17,cut,.23)
    }
    if(j===9&&i%4===1)m.rock(a[0],a[1]-.034,a[2],.125,.152,.104,0x63584a)
  }
  for(const [i,j] of [[9,3],[10,2],[0,6],[3,9],[13,9]]){
    const a=knot(i,j)
    m.beam(a,[a[0]+.061,a[1]-.24-.17*m.r(),a[2]+.014],.032,.028,flax)
  }
  creel(m,x+1.02,z+.55)
  m.add(model)
  scene.add(model)
  return {boxes:[{x,z,w:3.12,d:.32},{x:x+1.02,z:z+.55,w:.72,d:.47}]}
}
