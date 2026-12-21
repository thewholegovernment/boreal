import * as T from 'three'
import {Joinery} from '../cabin'

const signs=[-1,1]
const bark=0x583929, iron=0x383338, wood=0xa76a3f, heart=0xc89254, cord=0xd2a769, brass=0xd6a45e
type V=[number,number,number]

// Raised on two split sleepers with an overhanging peaked lid. Repeated
// bronze catches and the factor's mountain brand identify the trail stores.
export function chest(covered=false){
  const g=new T.Group(),m=new Joinery()
  for(const side of signs){
    const x=side*.46
    m.beam([x,-.03,-.456],[x,.032,.464],.194,.23,bark,7,0,heart)
    for(let j=0;j<4;j++){
      const y=.197+.139*j
      m.beam([-.657,y,side*.312],[.657,y,side*.312],.109,.134,wood)
      m.beam([side*.589,y,-.284],[side*.589,y,.298],.126,.134,wood)
    }
    m.beam([side*.66,.382,-.151],[side*.66,.382,.151],.062,.06,iron)
    for(const s of signs){
      const z=s*.376
      m.beam([x,.122,z],[x,.688,z],.084,.035,iron)
      for(let i=0;i<3;i++)m.beam([x,.198+i*.19,z],[x,.198+i*.19,z*1.068],.037,.037,brass,6)
      m.beam([x,.688,z*1.059],[x,.803,0],.094,.058,iron)
    }
    // Splits in the lip of the cap and a dark seam at the hinge.
    m.beam([-.695,.673,side*.336],[.695,.673,side*.336],.124,.07,bark)
    for(let j=0;j<2;j++){
      const z=side*(.093+.188*j), y=.757-.041*j
      m.beam([-.702,y,z],[.702,y,z],.19,.088,heart,4,side*.207)
    }
  }
  m.beam([0,.47,.395],[0,.709,.395],.168,.04,iron)
  m.beam([0,.5,.424],[0,.647,.424],.118,.055,brass)
  m.beam([0,.628,.453],[0,.628,.468],.039,.039,iron,6)
  // Brand both halves of the lid. The ends of each stroke follow the slope.
  const mark=(x:number,z:number):V=>[x,.829-Math.abs(z)*.214,z]
  m.beam(mark(-.31,.23),mark(-.17,0),.067,.023,bark)
  m.beam(mark(-.17,0),mark(-.07,-.17),.067,.023,bark)
  m.beam(mark(-.07,-.17),mark(.046,0),.067,.023,bark)
  m.beam(mark(.046,0),mark(.197,.23),.067,.023,bark)
  m.beam(mark(.048,0),mark(.14,-.092),.063,.023,bark)
  m.beam(mark(.14,-.092),mark(.201,0),.063,.023,bark)
  m.beam(mark(.201,0),mark(.321,.199),.063,.023,bark)
  m.add(g,false,covered?'warm':'open')
  return g
}

// A freight canoe on skids for the winter. Trace a whole birch panel across
// the hull, then lash the joins with split spruce root and seal the ends.
export function portage(){
  const boat=new T.Group(),m=new Joinery()
  const hull=(u:number,v:number,extra=0):V=>{
    const r=Math.abs(u)
    const a=v*Math.PI*.5
    const span=.565*(1-r*r)*(1+.59*r)
    return [span*Math.sin(a),.228+.516*Math.pow(Math.max(0,Math.cos(a)),.57)
      -.092*r**3-.109*r**7+extra,2.305*u+.077*u**5*(1-Math.cos(a))]
  }
  for(const s of signs){
    const z=1.32*s
    m.beam([-.787,.072,z],[.729,.112,z],.218,.18,bark,8,0,heart,.14)
    m.beam([-.614,-.38,z],[-.601,.091,z],.151,.15,bark,7)
  }
  const shades=[0xc48651,0xd2a167,0xd5a462,0xdba96a,0xcd9053]
  const point=(u:number,v:number)=>new T.Vector3(...hull(u,v))
  const steps=32
  for(let i=0;i<steps;i++){
    const a=i*2/steps-1,b=a+2/steps
    const dye=Math.abs(a+.5/steps)>.81?0xa74b2e:shades[Math.floor(i/4)%shades.length]
    for(let j=-6;j<6;j++){
      const v=j/6,w=(j+1)/6
      const col=new T.Color(dye).multiplyScalar(.88+.19*m.r())
      m.face(point(a,v),point(b,v),point(b,w),point(a,w),col,true)
      if(!(i%4)&&i){
        m.beam(hull(a,v,.003),hull(a,w,.003),.019,.022,bark)
        m.beam(hull(a-.011,v,.013),hull(a+.009,v+.056,.013),.018,.014,cord)
      }
    }
    for(const s of signs){
      m.beam(hull(a,s),hull(b,s),.061,.067,0x5b311e,6)
      m.beam(hull(a,s*.92),hull(b,s*.92),.033,.064,0x8c3e27)
    }
  }
  for(const s of signs){
    for(let i=0;i<6;i++)m.beam(hull(s,i/6,.01),hull(s,(i+1)/6,.01),.061,.062,bark,6)
  }
  // The ash paddle rests against the gunwale.
  m.beam([.66,.045,-.87],[.575,.33,1.09],.042,.042,heart,7)
  m.beam([.63,.039,-.83],[.633,.154,-.104],.204,.052,wood,7)
  m.beam([.654,.33,1.09],[.496,.33,1.09],.052,.059,heart,7)
  m.add(boat)
  return boat
}

export function freight(){
  const g=new T.Group(),m=new Joinery()
  for(let j=0;j<2;j++){
    const x=.319-j*.64,y=.223,base=j?0xa88755:0xe0bf87
    m.beam([x,-.025,0],[x,.419+j*.046,0],.6,.63,base,4,.018,base,.18)
    for(const s of signs){
      const u=x+s*.17
      m.beam([u,y-.23,.327],[u,y+.19,.327],.048,.033,bark)
      m.beam([u,.439+j*.05,-.315],[u,.439+j*.05,.326],.05,.033,bark)
    }
  }
  // Two bundled pelts and the shipping mark on a tarred leather label.
  for(const s of signs){
    const z=.154*s
    m.beam([-.364,.615,z],[.56,.577,z],.313,.315,0x76513b,10,.01,0xb59068,.2)
    m.beam([.544,.577,z],[.586,.577,z],.19,.19,0x68422a,9)
    for(const x of [-.242,.412]){
      const y=.6-.044*x
      m.beam([x,y,z],[x+.042,y,z],.348,.35,cord,10)
    }
  }
  m.beam([-.096,.54,.341],[.194,.54,.341],.03,.235,bark)
  m.beam([-.04,.513,.365],[.047,.611,.365],.02,.035,cord)
  m.beam([.047,.611,.365],[.132,.513,.365],.02,.035,cord)
  m.add(g)
  return g
}
