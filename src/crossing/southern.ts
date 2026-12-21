import * as T from 'three'
import {Joinery} from '../cabin'
import {ground,halfWidth,logDeck,logZ,riverX} from './land'

type Point=[number,number,number]
type Box={x:number,z:number,w:number,d:number}
const {cos,sin,PI}=Math
const bark=0x58392b,wood=0xb88252,cut=0xe0b777

// Peeled stringers on dry stone abutments, with the flat of each split
// puncheon facing up. The narrow footway has no rail at shoulder height.
function trapperBridge(boxes:Box[]){
  const bridge=new T.Group(),m=new Joinery()
  bridge.position.set(0,logDeck,logZ)
  for(const side of [-1,1]){
    for(let i=-2;i<=2;i++){
      const x=side*(3.57+m.r()*.22),z=i*.54
      m.rock(x,-.97,z,.98,1.02,.84,0x666054)
      m.rock(x,-.538,z,.98,.47,.77,i%2?0x847659:0x677147)
      if(i%2)m.rock(x*.89,-.83,z*2.65,.76,.73,.74,0x776f59)
    }
    m.beam([side*3.78,-.412,-1.29],[side*3.78,-.412,1.35],.28,.28,bark,8,.09,wood)
  }
  for(const z of [-.85,-.31,.31,.85]){
    m.beam([-4.63,-.233,z],[4.64,-.233,z+.025],.349,.302,bark,9,.16,wood,.105)
  }
  const palette=[0x90644a,0xb18353,0xac7649,0x956d45,0xa8855b]
  for(let i=0;i<30;i++){
    const x=(i-14.5)*.31,c=palette[Math.floor(m.r()*palette.length)]
    const a=1.02+.19*m.r(),b=1.02+.26*m.r()
    m.beam([x,-.059,-a],[x+.022*m.r(),-.062,b],.305,.118,c,4,.038*(m.r()-.5),wood,.108)
    // Soft green on a few ends that still have their bark.
    if(i%6<3){
      const z=i%2?-a:b
      for(let j=0;j<4;j++){
        const u=x+.24*m.r()-.12
        m.beam([u,.001,z*.97],[u-.029,.007,z*(.71+.24*m.r())],.084,.017,j%2?0x758043:0x55602f,4,.085)
      }
    }
    // A few checks in the split grain, dark under the overhanging lips.
    if(i%3!==1){
      const u=x+.197*(m.r()-.5),z=i%3?b:-a
      m.beam([u,-.005,z*.87],[u-.045,-.005,z*.41],.018,.014,0x63412e)
    }
  }
  for(const edge of [-1,1]){
    const z=edge*.974
    m.beam([-4.59,.049,z],[4.7,.045,z],.162,.16,0x714529,7,.06,cut,.154)
    for(const side of [-1,1]){
      const x=side*3.78
      // A few turns of spruce root pass between adjacent planks and
      // around the outboard stringer. Keep every peg clear of the tread.
      for(let i=-2;i<=2;i++){
        const u=x+i*.05
        m.beam([u,.124,z-.094],[u+.017,.128,z+.094],.047,.051,0xc09866)
        for(const d of [-1,1])
          m.beam([u,-.016,z+d*.109],[u,.137,z+d*.074],.047,.051,0xb98a56)
      }
      const pegZ=edge*1.174,h=.31+.24*m.r()
      m.beam([x,-.71,pegZ],[x,h,pegZ],.168,.171,bark,7,.08,cut,.12)
      m.beam([x,h-.17,pegZ],[x,h-.053,pegZ],.178,.185,0xc05527,7)
      boxes.push({x,z:logZ+pegZ,w:.16,d:.16})
    }
  }
  m.add(bridge,false,'deck')
  return bridge
}

export const lodge={x:riverX(44)-halfWidth(44)+2.6,z:44}

// A compact earthen dome, large branches pressed into the mud at the
// waterline, then thinner branches woven across the crown.
function beaverLodge(m:Joinery){
  const surface=(angle:number,r:number,y:number):Point=>
    [lodge.x+r*cos(angle)+.17*y,y,lodge.z+1.19*r*sin(angle)]
  let ring:T.Vector3[]=[]
  for(const [y,r] of [[-1.22,2.18],[.16,1.94],[.91,1.09],[1.65,.23]]){
    const next=Array.from({length:19},(_,i)=>new T.Vector3(...surface(i*2*PI/19,r*(.925+.15*m.r()),y)))
    if(ring.length)for(let i=0;i<ring.length;i++){
      const j=(i+1)%ring.length
      m.face(ring[i],next[i],next[j],ring[j],new T.Color(y>.91?0x65462f:0x492f23).multiplyScalar(.69+.42*m.r()))
    }
    ring=next
  }
  const peak=new T.Vector3(...surface(0,0,1.76))
  ring.forEach((p,i)=>m.face(ring[(i+1)%ring.length],p,peak,peak,new T.Color(0x634625)))
  const colors=[0x52372a,0x684126,0x805437,0x987048,0xb88755,0xd7b279]
  for(let i=0;i<121;i++){
    const angle=i*2.4,lean=(m.r()-.5)*2.03
    const tier=i%3
    const radius=2.29-tier*.57+m.r()*.44
    const h=2.05-.9*radius+.24*(m.r()-.5)
    const width=.086+m.r()*.088-.017*tier
    const c=colors[Math.floor(m.r()*(tier===0?4:6))]
    const a=surface(angle,radius,h)
    const b=surface(angle+lean*.66,radius-.686,h+.64)
    const d=surface(angle+lean,radius-1.24,h+1.04+.26*m.r())
    m.beam(a,b,width,width,c,5,angle,c,.17)
    m.beam(b,d,width*.81,width*.81,c,5,angle,cut,.14)
    if(i%4===0){
      const branch=surface(angle+lean+.38,radius-1,h+1.04)
      m.beam(b,branch,width*.48,width*.48,wood,4,angle,cut)
    }
  }
  // Crooked willow sticks laid across the slope break the radial pattern.
  for(let i=0;i<29;i++){
    const a=i*2.4,r=.55+1.46*m.r(),h=2.13-.92*r
    const arc=.62+.35*m.r(),width=.075+.047*m.r()
    const tint=colors[Math.floor(m.r()*colors.length)]
    const elbow=surface(a,r,h)
    m.beam(surface(a-arc,r+.32,h-.19),elbow,width,width,tint,5,.41,wood)
    m.beam(elbow,surface(a+.52*arc,r-.19,h+.33),width*.88,width*.88,tint,5,.6,cut)
  }
  // Part of a winter feed pile trapped under the edge of the lodge.
  for(let i=0;i<13;i++){
    const angle=.32+.73*m.r()
    m.beam(surface(angle,1.74,.59),surface(angle+.31*m.r(),2.75+.92*m.r(),-.22),
      .096,.082,i%3?bark:wood,6,.19,cut,.16)
  }
}

// The pale cones and chips are visible above the bank even at high water.
function gnawedAspen(m:Joinery,x:number,z:number,r:number,h:number){
  const y=ground(x,z)
  const tip=new T.Vector3(x+.021,y+h,z-.015)
  const barkRing:T.Vector3[]=[],cutRing:T.Vector3[]=[]
  for(let i=0;i<10;i++){
    const a=i*PI/5
    barkRing.push(new T.Vector3(x+r*cos(a),y-.28,z+r*sin(a)))
    cutRing.push(new T.Vector3(x+r*cos(a),y+h-r*(.96+.53*m.r()),z+r*sin(a)))
  }
  for(let i=0;i<10;i++){
    const j=(i+1)%10,u=cutRing[i],v=cutRing[j]
    m.face(barkRing[i],u,v,barkRing[j],new T.Color(i%3?0x92754f:0x76674d),true)
    m.face(v,u,tip,tip,new T.Color(i%2?cut:0xe9ce87))
    const a=PI*.2*i,d=r+.61*m.r()**1.41,px=x+d*cos(a),pz=z+d*sin(a)
    const dy=ground(px,pz)+.019
    m.beam([px,dy,pz],[px+.157*sin(3*a),dy,pz-.117*cos(3*a)],.075,.04,i%2?wood:cut,4,.19)
  }
}

export function southern(scene:T.Scene){
  const boxes:Box[]=[]
  const marsh=new T.Group(),m=new Joinery()
  beaverLodge(m)
  for(const [z,d,r,h] of [[42.37,1.17,.25,.86],[43.42,1.64,.169,.58],[45.83,.61,.203,.64]]){
    const x=riverX(z)-halfWidth(z)-d
    gnawedAspen(m,x,z,r,h)
    boxes.push({x,z,d:r*1.68,w:r*1.68})
  }
  m.add(marsh)
  scene.add(trapperBridge(boxes),marsh)
  return {boxes}
}
