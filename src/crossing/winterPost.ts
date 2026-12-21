import * as T from 'three'
import {Joinery} from '../cabin'
import type {Environment} from '../environment'
import {chest} from './freight'
import {ground} from './land'

const wood=0x806048, bark=0x543e30, cut=0xc69661, slate=0x827766
const ash=0x403834, iron=0x453b35, ochre=0xb34628
type Point=[number,number,number]
const sides=[-1,1]

// The flue stands clear of the broken west wall. The black mouth, slipped
// lintel and tumble of stones distinguish it from a working fireplace.
function chimney(m:Joinery){
  const x=-3.7,z=-.4
  m.beam([x,-.12,z],[x,1.23,z],1.94,1.77,ash)
  m.beam([x,1.2,z],[x,2.72,z],1.46,1.28,0x594e43)
  m.beam([x,2.61,z],[x,5.49,z],.83,.79,0x605750)
  for(let i=0;i<18;i++){
    const y=.12+.302*i,spread=1-.57*T.MathUtils.smoothstep(y,1.37,3.53)
    for(const s of sides){
      const col=i%3?slate:0x988571
      m.rock(x+s*.82*spread,y,z,.66*spread,.39,1.9*spread,col)
      if(i>=4){
        const shift=i%2?.21:-.21
        m.rock(x+(s*.53+shift)*spread,y,z+.76*spread,1.18*spread,.369,.69*spread,col)
      }
      m.rock(x+(s*.53)*spread,y,z-.73*spread,1.15*spread,.39,.63*spread,slate)
    }
  }
  m.rock(x,1.24,z+.95,2.31,.331,.68,0x645d58)
  m.rock(x,.026,z+1.09,1.57,.24,1.12,ash)
  for(let i=0;i<12;i++){
    const a=i*2.47
    m.rock(x+.79*Math.sin(a),.152*m.r(),z+1.41+.32*Math.cos(a),.61,.15+.48*m.r(),.48)
  }
  // Two capstones remain, with a dark square of soot between them.
  for(const s of sides)m.rock(x+s*.41,5.599,z,.52,.295,1.24)
  m.beam([x,5.5,z],[x,5.56,z],.68,.81,0x2b2725)
}

// The old front wall has fallen outward. Keep the centre open all the way
// to the store box, with the high rail well above the camera's sightline.
function shell(m:Joinery){
  for(let i=0;i<12;i++)m.rock(-4.16+i*.67,.033,-2.72,.91,.39,.55)
  for(let j=0;j<9;j++){
    const y=.27+j*.222
    m.beam([-4.58-m.r()*.19,y,-2.72],[3.37+m.r()*.18,y,-2.72],.29,.268,wood,8,.34,cut,.1)
    m.beam([-4.24,y-.089,-2.95],[-4.24,y-.089,-1.26],.29,.274,bark,8,.3,cut,.1)
    const end=j<3?3.99:1.57+m.r()*.19
    m.beam([3.2,y-.089,-3.09],[3.2,y-.089,end],.279,.267,wood,8,.3,cut,.1)
  }
  for(const s of sides){
    // The gaps at the front of the lower courses once held a wide double door.
    const x=s<0?-4.24:3.2
    for(let i=0;i<4;i++)m.rock(x,.062,1.74+i*.65,.58,.32,.87)
    for(let i=0;i<(s<0?5:3);i++){
      const u=s*(1.89+i*.58)
      m.rock(u,.033,3.7,.76,.316,.54)
      if(i===1||i===3)m.rock(u,.014,4.02,.478,.223,.313)
    }
    for(let i=0;i<(s<0?4:2);i++){
      const y=.241+i*.229
      m.beam([x+s*.34,y,3.7],[s*(1.61+i*.182),y,3.7],.31,.265,wood,8,.32,cut,.135)
      if(s<0)m.beam([x,y-.102,.52],[x,y-.102,4.02],.302,.26,bark,8,.26,cut,.13)
    }
    // A pair of sloping timbers still carries the ridge. A little of the
    // front pitch hangs from the western one above the old stonework.
    const u=3.2*s
    m.beam([u,-.11,1.27],[u,3.99,1.27],.282,.3,bark,8,.34,cut)
    m.beam([u,2.84,1.27],[u-s*.89,3.7,1.27],.167,.18,wood)
    m.beam([u,2.11,-2.79],[u,3.8,1.27],.232,.241,bark,7,.22,cut)
  }
  // Remains of the hinge strap and door jamb above a cracked sill.
  m.beam([-1.82,.159,3.721],[-2.04,1.269,3.68],.226,.207,wood,7,.19,cut,.22)
  m.beam([-2.82,.738,3.853],[-1.862,.709,3.853],.037,.126,iron)
  for(const x of [-2.69,-2.39,-2.13])
    m.beam([x,.732,3.861],[x,.732,3.896],.05,.05,0xb49274,7)
  m.beam([-3.82,3.78,1.27],[3.64,3.78,1.27],.364,.349,bark,8,.29,cut,.141)
  m.beam([-3.26,3.88,1.27],[-3.67,.866,3.73],.19,.21,0x8b6346,7,.07,cut)
  m.beam([-3.78,2.92,1.96],[-2.56,.914,3.74],.36,.09,0x654939)
  m.beam([-3.51,3.21,1.68],[-2.34,1.01,3.61],.295,.076,wood)
  for(let i=0;i<7;i++){
    const x=1.64+.238*i
    m.beam([x,.01,3.92],[x+.073,.59,3.31-i*.09],.212,.075,i%2?bark:wood)
  }
  m.beam([1.73,.447,3.518],[3.19,.462,3.17],.178,.085,cut)
  // Chalked birch poles, remnant of the pelt rack at the east end.
  for(const z of [-2.23,.74]){
    m.beam([3.64,-.1,z],[3.51,2.31,z+.08],.102,.115,0xad8a68,6)
    for(let i=0;i<3;i++){
      const y=1.78+i*.055
      m.beam([3.53,y,z+.08],[3.53,y+.05,z+.08],.173,.169,0xc3965c,7)
    }
  }
  m.beam([3.57,1.842,-2.49],[3.57,1.89,1.16],.107,.101,0x976743,7)
}

function shingles(m:Joinery){
  const pitch=(z:number)=>3.495+.411*z
  for(let i=0;i<9;i++){
    const x=(i-4)*.784
    m.beam([x,pitch(-3.19)-.146,-3.19],[x,pitch(1.51)-.146,1.51],.171,.182,bark,7,0,cut,.13)
  }
  const shades=[0x704e37,0x734f38,0x7f5c46,0x81563d,0x714a36,0x715842]
  for(let j=0;j<10;j++){
    const z=-3.26+.46*j
    for(let i=0;i<18;i++){
      const x=i*.362-2.938+(j%2)*.063
      // The smoke hole has widened where the roof rotted around the flue.
      if(x< -2.51&&z> -1.98&&z<.86)continue
      if((i===17||j===0)&&m.r()<.28)continue
      const edge=z-.137*m.r(),end=z+.61
      const moss=Math.cos(x*4+z*1.7)+.54*Math.sin(x*2.9-z*3)+m.r()>.98
      const c=moss?0x645937:shades[Math.floor(m.r()*shades.length)]
      m.beam([x,pitch(edge)+.104,edge],[x+.038*m.r(),pitch(end),end],.38,.099,c,4,.112*(m.r()-.5),c,.094)
      if(moss&&m.r()<.55){
        const u=x+.29*m.r()-.145
        m.rock(u,pitch(edge)+.173,edge+.078,.19+m.r()*.27,.091,.24,0x747038)
        m.rock(u+.163,pitch(edge)+.191,edge+.162,.143,.08,.217,0x7e7b43)
      }
    }
  }
  m.beam([-3.48,4.217,1.494],[3.73,4.17,1.494],.346,.127,0x895b37,4,.023,cut)
  // Broken rafters point down into open air where the front pitch was.
  for(const x of [-2.58,-1.79,1.74,2.56]){
    const len=.24+.598*m.r()
    m.beam([x,4.083,1.46],[x,4.083-len*.53,1.46+len],.161,.182,wood,4,.12,cut,.22)
  }
}

// A set of bleached antlers above the box picks out the old fur store.
function rack(m:Joinery){
  const bone=0xe6d5ad
  m.beam([-.39,3.831,1.49],[.39,3.831,1.49],.221,.514,0x613a29,4,.05)
  m.rock(0,3.81,1.703,.422,.47,.26,bone)
  m.beam([0,3.82,1.71],[0,3.459,1.94],.169,.161,bone,7)
  for(const s of sides){
    const p=(x:number,y:number,z:number):Point=>[s*x,3.912+y,1.755+z]
    const tine:Point[]=[p(.095,0,0),p(.284,.256,-.059),p(.646,.389,-.09),p(.987,.597,.012),p(1.091,.88,.115)]
    for(let i=0;i<4;i++){
      const d=.097-.014*i
      m.beam(tine[i],tine[i+1],d,d,bone,6)
    }
    m.beam(tine[1],p(.23,.684,.055),.071,.07,bone,6)
    m.beam(tine[2],p(.595,.856,.111),.065,.065,bone,6)
    m.beam(tine[3],p(.919,.96,.151),.046,.05,bone,6)
  }
}

function cask(m:Joinery,x:number,z:number,broken:boolean){
  const stave=(i:number,y:number,r:number):Point=>[x+r*Math.sin(i*Math.PI/8),y,z+r*Math.cos(i*Math.PI/8)]
  for(let i=0;i<16;i++){
    const top=broken?.475+.278*m.r():.912
    m.beam(stave(i,0,.31),stave(i,.45,.37),.143,.042,wood,4,0,cut)
    m.beam(stave(i,.45,.37),stave(i,top,.313),.131,.045,0x946741,4,0,cut)
    for(const y of broken?[.09,.35]:[.09,.31,.651,.827]){
      const r=y<.1||y>.8?.361:.391
      m.beam(stave(i,y,r),stave(i+1,y,r),.026,.055,iron)
    }
  }
  m.beam([x,0,z],[x,.076,z],.664,.66,bark,16)
  if(!broken)m.beam([x,.85,z],[x,.893,z],.64,.636,cut,16)
}

// A faded trade pennant on a stripped pole. Short torn tails blow with the
// same wind field as the trees. Keep the old cloth visible over the snow.
function pennant(g:T.Group,m:Joinery){
  m.beam([3.21,3.81,1.27],[3.48,5.94,1.27],.096,.113,wood,7,.139,cut)
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1,8,4),
    new T.MeshLambertMaterial({color:ochre,side:T.DoubleSide}))
  mesh.position.set(3.426,5.69,1.27)
  mesh.geometry.boundingSphere=new T.Sphere(new T.Vector3(),2)
  g.add(mesh)
  const p=mesh.geometry.attributes.position
  return (t:number,e:Environment)=>{
    mesh.rotation.y=Math.atan2(-e.windZ,e.windX)
    const strength=T.MathUtils.smoothstep(e.wind,0,.68)
    for(let i=0;i<p.count;i++){
      const v=Math.floor(i/9)/4,u=(i%9)/8
      const tail=(1.47-.37*v-(v===.5?.219:0))*u
      const wave=Math.sin(t*(2+e.wind*5)-u*8+v*.55)
      p.setXYZ(i,tail*(.41+.59*strength),
        -.48*v-tail*(.84-.76*strength)+wave*e.wind*u*.097,.153*u*wave)
    }
    p.needsUpdate=true
    mesh.geometry.computeVertexNormals()
  }
}

export function winterPost(scene:T.Scene){
  const g=new T.Group(),structure=new Joinery()
  g.name='Wintering post'
  g.position.set(76,ground(76,-38),-38)
  chimney(structure)
  shell(structure)
  shingles(structure)
  rack(structure)
  const render=pennant(g,structure)
  cask(structure,3.97,.268,false)
  cask(structure,4.08,-.567,true)
  structure.add(g)
  g.add(chest(true))
  scene.add(g)
  const boxes:{x:number,z:number,w:number,d:number}[]=[]
  function solid(x:number,z:number,w:number,d:number){
    boxes.push({x:g.position.x+x,z:g.position.z+z,w,d})
  }
  solid(0,0,1.42,.76)
  solid(-.52,-2.72,7.98,.34)
  solid(-4.24,.46,.35,6.89)
  solid(-3.65,-.4,2.11,1.99)
  solid(-3.65,1.07,1.99,.98)
  solid(-3.65,2.58,1.04,2.14)
  solid(3.2,.46,.34,6.89)
  solid(3.58,-.74,.21,3.18)
  solid(-3.064,3.7,2.98,.41)
  solid(2.54,3.62,1.96,.58)
  solid(4.02,-.15,.88,1.66)
  return {boxes,cutaway:[g],render}
}
