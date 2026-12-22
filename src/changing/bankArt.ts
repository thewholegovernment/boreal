import type {Frame} from '../living/frame'
import {bends,dayLength,traceLife,sticks,exterior,nearby} from './banks'
import {Group} from 'three'
import {Joinery} from '../cabin'
import {waterY} from '../crossing/land'
import {smooth} from '../land'

type Bend={x:number,z:number,side:number,ford?:number}
type Point=[number,number,number]
const ochre=0xc09d65,poplar=0xe5c081,bark=0x755039
// Rough sections of reed caught on the upstream face of the existing
// gauge piles. Leave the painted red danger mark clear below the line.
function rack(m:Joinery,b:Bend,level:number){
  if(b.ford===undefined)return
  const outer=b.ford===516
  for(const s of [-1,1]){
    const x=outer?166+8.3*s:2.5*s,z=b.ford-(outer?1.6:1.38)
    const width=outer?.25:.34
    m.beam([x,level,z],[x,level+.064,z],width,width,0x493322,7,.1)
    for(let j=0;j<8;j++){
      const d=z-width*.45+.07*m.r(),y=level+.085*m.r()
      const a:Point=[x-s*(.12+m.r()*.28),y,d]
      const v:Point=[x+s*(.17+m.r()*.22),y+.09*m.r(),d]
      m.beam(a,v,.038,.05,j%3===0?poplar:ochre,5)
      if(j%2===0)m.beam(v,[v[0]+.08*s,v[1]-.16*m.r(),d+.26*m.r()],.025,.038,0xa07543)
    }
  }
}

function strand(bend:Bend,left:number,peak:number,height:(x:number,z:number)=>number){
  const root=new Group(),bed=new Joinery(),loose=new Joinery()
  root.name='Flood line'
  const {x,z,side,ford}=bend
  bed.seed=loose.seed=71+left+Math.abs(Math.floor(z*2671))
  const r=()=>bed.r(),level=Math.abs(z)>120?peak*.48:waterY(peak)
  rack(bed,bend,level)
  // Trace the stranded reed line along the measured crest, broken into
  // rafts where brush and bark have snagged. The banks bend, so project
  // each little section back to the ground rather than hanging it in air.
  function lip(v:number){
    let a=-1.7,b=1.7
    for(let i=0;i<7;i++){
      const m=(a+b)/2
      if(height(x+side*m,v)>level)b=m
      else a=m
    }
    return x+side*(a+b)*.5
  }
  function foot(u:number,v:number,dy:number):Point{return [u,height(u,v)+dy,v]}
  const start=ford===undefined?-2.91:-.14
  for(const shift of [start,1.12,2.37,4.07]){
    const v=z+shift+.54*r(),u=lip(v)
    if(Math.abs(height(u,v)-level)>.09)continue
    const drift=(lip(v+.5)-lip(v-.5))
    for(let j=0;j<11;j++){
      const d=r()-.5,w=u+drift*d+.43*(r()-.5)
      const l=.26+.73*r(),yaw=.34*(r()-.5)+drift
      const a=foot(w-l*yaw*.5,v+d-l*.5,.024)
      const b=foot(w+l*yaw*.5,v+d+l*.5,.025+.067*r())
      const size=.044+.084*r()
      bed.beam(a,b,size,size*.72,j%3===1?bark:j%3?ochre:0x99784d,5,.3,poplar,.18)
      if(j%3===0)bed.beam(b,foot(b[0]+.17*side,b[2]+.23,.038),.047,.04,ochre,5)
    }
  }
  // Bundled by the current, not tied. An old fork, light exposed sapwood
  // and a few crooked branches lift clear of the dark mat on the shingle.
  for(let i=0;i<5;i++){
    const l=.41+.44*r(),d=(i-2)*.081,tip=.5*(r()-.5)
    const a=foot(x+d-tip,z-l,.046),c=foot(x+d+tip,z+l,.076)
    const mid=foot(x+d,z,.087+.025*i)
    const w=.086+.054*r(),color=i%2?poplar:0xc78b50
    loose.beam(a,mid,w,w,color,6,0,0xe8c387,.17)
    loose.beam(mid,c,w*.86,w*.84,i%2?0xcdad80:bark,6,.15,poplar,.13)
    if(i%2===0){
      const end=foot(x+d+side*(.16+.19*r()),z+l*.71,.14+.16*r())
      loose.beam(mid,end,.078,.066,bark,5,0,poplar)
    }
  }
  const reeds=bed.add(root),fork=loose.add(root)
  function weather(days:number,wood:boolean){
    fork.visible=wood
    const bleach=smooth(.12,3.8,days)
    reeds.material.color.setRGB(.64+.59*bleach,.55+.69*bleach,.46+.87*bleach)
    fork.material.color.setRGB(.93+.42*bleach,.81+.53*bleach,.72+.81*bleach)
  }
  function dispose(){
    root.removeFromParent()
    for(const part of [reeds,fork]){
      part.geometry.dispose()
      part.material.dispose()
    }
  }
  return {root,bend,left,peak,weather,dispose}
}

export function bankView(root:Group){
  // All six bends are well separated. Keep at most one two-batch
  // construction resident, outside the harvest/collision/occlusion grids.
  let art:ReturnType<typeof strand>|undefined
  function reset(){
    art?.dispose()
    art=undefined
  }
  function draw(f:Frame){
    const {day,player}=f
    if(!exterior(day))return reset()
    const b=day.changes.banks,age=day.body.minutes-b.left
    if(age<0||age>=traceLife)return reset()
    for(let i=0;i<bends.length;i++){
      const bend=bends[i]
      // Avoid churning geometry if the player paces at the edge of range.
      const range=art?.bend===bend?42:35
      if((player.x-bend.x)**2+(player.z-bend.z)**2>range*range)continue
      if(!art||art.bend!==bend||art.left!==b.left||art.peak!==b.peak){
        reset()
        art=strand(bend,b.left,b.peak,f.height)
      }
      if(art.root.parent!==root)root.add(art.root)
      art.weather(age/dayLength,sticks(b,i,age))
      return
    }
    reset()
  }
  return {draw,nearby,reset}
}
