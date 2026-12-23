import * as T from 'three'
import {merchants} from '../survival/merchants'
import {parcel,bark,ash,sawn,iron,flax,wood,pine,rust,sides,type Estate,type Lot,type Point} from './villageLot'

const pewter=0xa6a49a,brass=0xd79b45

// A tap set into the head of a cask, pewter measures and two places
// laid at the long table. All baked into the inn's existing warm mesh.
export function publicHouse(m:Lot){
  const x=4.31,z=-1.61
  for(const s of sides)m.box(x+s*.253,1.055,z,.129,.17,.778,bark)
  m.beam([x,1.423,z-.373],[x,1.423,z+.373],.724,.735,wood,12,0,sawn)
  for(const u of [-.322,-.192,.192,.322])m.beam([x,1.423,z+u],[x,1.423,z+u+.036],.754,.767,iron,12)
  m.beam([x,1.334,z+.37],[x,1.334,z+.592],.079,.079,brass,6)
  m.box(x,1.35,z+.544,.048,.192,.049,brass)
  m.box(x,1.448,z+.544,.157,.051,.052,bark)
  function cup(x:number,y:number,z:number,side:number){
    m.beam([x,y,z],[x,y+.247,z],.197,.194,pewter,8)
    m.beam([x,y+.247,z],[x,y+.254,z],.164,.164,0x6b3720,8)
    for(const h of [.042,.208])m.box(x+side*.124,y+h,z,.126,.034,.031,pewter)
    m.box(x+side*.178,y+.124,z,.032,.194,.033,pewter)
  }
  cup(1.82,.971,-1.274,1)
  cup(2.21,.971,-1.494,1)
  cup(3.666,.971,-1.269,-1)
  m.box(-2.84,.821,2.01,2.468,.01,.676,0x97462f)
  for(const s of sides){
    m.box(-2.84,.83,2.01+.286*s,2.459,.01,.039,flax)
    const u=-2.84+s*.693
    cup(u+s*.344,.83,1.814,s)
    m.beam([u,.831,2],[u,.94,2],.405,.405,flax,9)
    m.beam([u,.94,2],[u,.947,2],.343,.343,0xc15d2a,9)
    m.rock(u-s*.318,.895,2.141,.243,.14,.184,brass)
  }
}

// A beam balance, hanging brass trays, an open ledger and wool lengths.
export function provisions(m:Lot){
  const x=.061,z=-1.231
  m.box(x,1.021,z,.418,.09,.31,bark)
  m.beam([x,1.062,z],[x,1.941,z],.074,.074,brass,7)
  m.box(x,1.824,z,1.272,.047,.055,iron)
  for(const s of sides){
    const u=x+.552*s
    for(const d of sides)m.beam([u,1.831,z],[u+d*.209,1.259,z],.021,.019,brass)
    m.beam([u,1.193,z],[u,1.262,z],.453,.443,brass,9)
    m.beam([u,1.262,z],[u,1.27,z],.387,.379,0xa87238,9)
    if(s<0)m.beam([u,1.27,z],[u,1.42,z],.14,.14,iron,6)
    m.box(1.144+s*.157,1.029,-1.106,.306,.071,.439,flax)
  }
  m.box(1.144,.985,-1.106,.707,.031,.497,bark)
  for(let i=0;i<4;i++)m.box(3.644,1.026+i*.116,-1.298,.714,.11,.41,i%2?flax:pine)
  m.box(3.65,1.211,-1.298,.078,.49,.436,rust)
}

// A horseshoe on a tarred board between the two loft vents.
export function forgeMark(m:Lot,z:number){
  m.box(0,3.112,z,1.211,1.143,.155,ash)
  for(const s of sides){
    m.box(0,3.112+s*.554,z,1.347,.078,.207,wood)
    const point=(i:number):Point=>[s*.347*Math.sin(i*.452),3.124-.368*Math.cos(i*.452),z+.117]
    for(let i=0;i<5;i++)m.beam(point(i),point(i+1),.061,.136,flax,6)
    m.box(.277*s,3.388,z+.117,.187,.086,.08,flax)
  }
}

// Nell's market awning stands by the cart track, clear on the west for
// workers coming in from the mill. The hide is laced onto the east frame.
export function furStall(scene:T.Scene,estate:Estate){
  const {x,z}=merchants.fur
  const {m,pane,finish}=parcel(scene,estate,x,z-1)
  m.block(0,0,2.746,.76)
  for(const s of sides){
    m.box(1.151*s,.393,0,.131,.785,.656,bark)
    m.box(0,.802,.191*s,2.746,.122,.375,sawn)
    m.box(0,.653,.302*s,2.53,.146,.083,wood)
    const u=.305+s*1.768
    m.box(u,1.417,-1.889,.145,2.834,.161,bark)
    m.block(u,-1.889,.161,.161)
    m.beam([u,2.726,-2.054],[u,2.274,-.237],.137,.121,sawn)
    m.beam([u,1.785,-1.889],[u,2.394,-.789],.114,.09,wood)
    m.box(.305,2.244,s<0?-1.89:-.328,3.74,.12,.106,bark)
  }
  for(let i=0;i<9;i++){
    const u=.305+.443*(i-4),dye=i%2?flax:rust
    m.beam([u,2.892,-2.182],[u,2.383,-.19],.444,.046,dye,4,0,dye,0)
    m.box(u,2.297,-.19,.444,.186,.043,dye)
    m.box(u,2.227,-.161,.444,.026,.024,brass)
  }
  m.lamp(pane,-1.461,1.777,-1.555)
  m.crate(.043,-1.894,0,1.159)
  const fur=[0x734435,0xc6874f,0x605046]
  for(let i=0;i<3;i++){
    const y=.99+(i===2?.215:0),v=(i===0?-.157:i===1?.14:0)
    m.beam([-.975,y,v],[-.224,y,v],.274,.253,fur[i],8,.16,flax,.135)
    for(const t of [-.876,-.392])m.beam([t,y,v],[t+.049,y,v],.294,.277,flax,8,.16)
    m.rock(.64,.91+i*.093,.025,.824,.124,.57,fur[2-i])
  }
  // Uneven shoulders and extended legs make a pelt readable across the road.
  const frame=1.68
  m.block(frame,-.253,1.26,.137)
  for(const s of sides){
    m.box(frame+s*.602,1.131,-.253,.076,2.262,.074,wood)
    m.box(frame,1.326+.747*s,-.253,1.327,.082,.082,sawn)
    const edge=[[0,.58],[.19,.52],[.497,.649],[.276,.251],[.366,-.19],[.482,-.651],[.132,-.475],[0,-.561]]
    const points=edge.map(([dx,dy])=>new T.Vector3(frame+s*dx,1.32+dy,-.209))
    const centre=new T.Vector3(frame,1.32,-.078)
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i]
      m.face(centre,s<0?a:b,s<0?b:a,centre,new T.Color(i===3?0xac693b:0xc18c57))
      if(i>=2&&i<=5)m.beam([b.x,b.y,b.z],[frame+.599*s,b.y,-.247],.023,.023,flax)
    }
  }
  finish()
}
