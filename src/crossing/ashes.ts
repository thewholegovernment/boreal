import * as T from 'three'
import {Joinery} from '../cabin'
import {ground} from './land'

const coal=0x342922, ash=0x66544a, stone=0x988877, iron=0x3e3a39, rust=0x9c522f
type Point=[number,number,number]

// What is left of the crane. The horizontal arm is still on one pintle,
// with a bent hook at its tip and the iron pot below it in the rubble.
function kettle(m:Joinery,x:number,z:number){
  m.beam([x-.44,.17,z],[x-.44,1.02,z],.064,.06,iron,7)
  m.beam([x-.44,.964,z],[x+.19,.811,z+.24],.064,.061,rust)
  m.beam([x-.44,.601,z],[x-.09,.864,z+.13],.033,.034,iron)
  m.beam([x+.12,.836,z+.21],[x+.12,.563,z+.21],.029,.032,iron)
  m.beam([x+.12,.563,z+.21],[x+.196,.617,z+.21],.032,.031,rust)
  m.beam([x,.113,z+.37],[x,.38,z+.37],.395,.402,iron,11)
  m.beam([x,.381,z+.37],[x,.399,z+.37],.392,.397,0x251e19,11)
  const arch=(i:number):Point=>[x+.224*Math.cos(i*.314),.36+.238*Math.sin(i*.314),z+.37+.1*Math.sin(i*.314)]
  for(let i=0;i<10;i++){
    const a=i*.524,b=(i+1)*.524
    m.beam(arch(i),arch(i+1),.029,.028,iron)
    m.beam([x+.2*Math.cos(a),.409,z+.37+.2*Math.sin(a)],
      [x+.2*Math.cos(b),.409,z+.37+.2*Math.sin(b)],.037,.033,rust)
  }
}

function hearth(m:Joinery){
  const x=-.9,z=-1.23
  m.rock(x,.061,z+.45,1.89,.206,1.43,0x62544a)
  // The heat-darkened jambs flare out on the first few courses.
  m.beam([x,-.12,z-.24],[x,1.44,z-.24],1.62,.49,coal)
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const y=.148+i*.242
      m.rock(x+.713*s,y,z,.521,.315,1.067,i===3?stone:0x76655c)
    }
    for(let i=0;i<3;i++)m.rock(x+s*.45,.956+.253*i,z-.13,.98,.341,.839)
  }
  m.rock(x,1.061,z+.258,2.07,.289,.652,0x877669)
  m.rock(x-.046,1.328,z+.168,1.614,.321,.482,stone)
  for(let i=0;i<4;i++){
    const y=1.562+i*.204
    m.rock(x-.31-i*.021,y,z-.12,.82,.281,.858,stone)
    if(i<2)m.rock(x+.305,y,z-.15,.74,.284,.816,0x877b72)
  }
  // Fallen capstones and spalls. Keep the silhouette ragged in snow.
  m.rock(x-.481,2.347,z-.24,.531,.266,.594,0xb5a695)
  for(let i=0;i<13;i++){
    const a=m.r()*1.82,r=.15+m.r()*.271
    m.rock(x+.31+.81*Math.cos(a),.06,z+.53+.61*Math.sin(a),r,.79*r,r,stone)
  }
  kettle(m,x,z+.54)
}

export function ashes(scene:T.Scene){
  const ruin=new T.Group(),m=new Joinery()
  ruin.name='Old Burn · trapper’s hearth'
  ruin.position.set(-80,ground(-80,-49),-49)
  hearth(m)
  // A few courses of scorched pine still interlock in opposite corners.
  // The eastern sill ends well short of the dead spruce to its south.
  for(let i=0;i<6;i++){
    m.rock(.192+.357*i,.043,-1.527,.483,.226,.411)
    m.rock(1.913,.053,-1.31+.308*i,.36,.234,.431)
    m.rock(-2.095+.31*i,.033,1.027,.482,.253,.343)
  }
  for(let i=0;i<4;i++){
    const y=.184+i*.197
    m.beam([.058+i*.302,y,-1.52],[2.203+.09*m.r(),y+.042,-1.52],.255,.241,coal,8,.21,ash,.18)
    m.beam([1.901,y+.11,-1.792],[1.932,y+.056,.31-.411*i],.252,.228,i===1?ash:coal,8,.165,ash,.167)
  }
  m.beam([2.007,1.211,-1.584],[.74,-.024,.142],.189,.156,0x49382f,7,.05,ash,.27)
  m.beam([1.891,.12,-1.534],[1.963,1.53,-1.551],.226,.246,coal,7,.07,ash,.18)
  m.beam([1.93,1.46,-1.54],[1.905,1.733,-1.583],.078,.081,ash)
  for(let i=0;i<2;i++){
    const y=.174+i*.193
    m.beam([-2.327,y,1.02],[-.429-i*.44,y-.091,1.02],.251,.219,coal,8,.17,ash,.19)
    m.beam([-2.096,y-.081,1.26],[-2.12,y,-.471+i*.3],.218,.244,coal,8,.09,ash,.19)
  }
  m.beam([-1.965,.437,1.137],[-1.022,.372,1.167],.053,.109,rust)
  m.beam([-1.03,.252,1.164],[-1.03,.477,1.164],.075,.08,iron,7)
  for(const x of [-1.83,-1.52,-1.212])
    m.beam([x,.302-.066*x,1.152],[x,.302-.066*x,1.212],.043,.046,iron,7)
  // Ash-grey flakes along the grain of the last standing logs.
  for(let i=0;i<12;i++){
    const x=.104+.302*(i%3)+.238*(i%4)+m.r()*.22,y=.182+.197*(i%3)
    m.beam([x,y,-1.408],[x+m.r()*.254+.149,y+.036,-1.409],.019,.048,ash)
  }
  m.add(ruin)
  scene.add(ruin)
  return {boxes:[
    {x:-80.91,z:-49.844,w:2.22,d:1.923},
    {x:-78.867,z:-50.52,w:2.255,d:.316},
    {x:-78.08,z:-49.7,w:.326,d:2.057},
    {x:-78.675,z:-49.526,w:1.204,d:1.426},
    {x:-81.384,z:-47.97,w:1.934,d:.311},
    {x:-82.111,z:-48.606,w:.281,d:1.75}
  ]}
}
