import * as textile from '../animation/textile'
import {fixed,box,rod,ball} from '../animation/models'
import {sample} from '../animation/director'
import {clamp,ease,grips,lerp,point,put} from '../animation/motion'
import type {Clip,Pose,V} from '../animation/types'

const study=(name:string)=>textile.actions.find(c=>c.id===name)!
const scrape=study('tail-scrape'),stretch=study('tail-stretch'),sew=study('tail-sew')
const {PI,sin,cos}=Math
const zero:V=[0,0,0],beam:V=[0,.953,.525],tilt:V=[-.776,0,0]
const ramp=(t:number,a:number,b:number)=>ease((t-a)/(b-a))
const category='Needlework & hides'

export const props={
  ...textile.props,
  'hide-rubber':fixed(g=>{
    // A polished antler wedge to work the grain of the drying leather.
    rod(g,0xa77848,[0,-.074,0],[0,.073,0],.032,.022)
    rod(g,0xf5dfac,[0,-.07,0],[0,-.09,.065],.032,.018)
  }),
  'seam-fur':fixed(g=>{
    box(g,0x9c5932,[.071,-.074,.012],[.319,.172,.034],[-.162,0,0])
    box(g,0x774326,[.071,-.175,.055],[.316,.096,.032],[-.62,0,0])
    for(let i=0;i<=10;i++){
      const x=.03*i-.079
      ball(g,i%3?0xf3dcba:0xd3ad82,[x,-.019,.022],[.03,.033+.01*cos(3*i),.026])
      rod(g,0x764629,[x,.007,.038],[x+.012,-.012,.052],.0038)
    }
  })
}

// One continuous skin belongs to the world throughout preparation, drying
// and collection. The animated hands and the world use the same corner
// transforms, including the change of scale for a hare.
export function sheet(small:boolean,clip:string|undefined,t:number){
  const w=small?.53:1,h=small?.63:1
  if(clip?.endsWith('-prepare')){
    const lift=ramp(t,.49,.585)
    const u=clamp((t-.585)/.415)
    const spread=ramp(u,.248,.529),tension=ramp(u,.318,.479)-ramp(u,.67,.789)
    const center=lerp(beam,[0,1.063+.018*spread,.573],lift)
    center[1]+=.09*sin(lift*PI)
    const rot=lerp(tilt,zero,lift)
    const scale=lerp([.79*w,.73*h,1],[w*(.699+.301*spread+.081*tension),h*(.783+.217*spread),1],lift)
    return {center,rot,scale,cord:ramp(t,.57,.632),spread}
  }
  const fold=clip?.endsWith('-finish')?ramp(t,.681,.973):0
  return {
    center:lerp([0,1.081,.573],[0,.887,.317],fold),
    rot:lerp(zero,[-.54,0,0],fold),
    scale:lerp([w,h,1],[.44,.32,2],fold),cord:1-ramp(fold,0,.23),spread:1-fold
  }
}

function corners(p:Pose,f:ReturnType<typeof sheet>,hold:number){
  const corner=(s:number)=>point(f.center,f.rot,[s*.342*f.scale[0],.391*f.scale[1],-.026])
  p.right=lerp(p.right,corner(-1),hold)
  p.left=lerp(p.left,corner(1),hold)
}

function prepare(p:Pose,t:number,small:boolean){
  const f=sheet(small,'-prepare',t)
  if(t<.49){
    // Scrape twice. Shorten the stroke on the smaller pelt so the edge
    // stays on the hide. Leave the original hand spacing on the handles.
    const v=clamp((t-.041)/.376)*2
    const a=sample(scrape,v%1)
    const tool=a.props.find(x=>x.id==='tailFlesher')!
    if(small){
      const local=point(zero,[.776,0,0],[tool.pos[0],tool.pos[1]-beam[1],tool.pos[2]-beam[2]])
      local[1]*=.63
      tool.pos=point(beam,tilt,local)
    }
    const take=ramp(t,0,.041),leave=ramp(t,.417,.49)
    tool.pos=lerp([0,.908,.248],tool.pos,take)
    grips(a)
    a.props.length=0
    if(t<=.417)a.props.push(tool)
    Object.assign(p,a)
    corners(p,f,leave)
  }else{
    // The beam is put away as the worker raises the skin and tensions
    // the frame. Keep the hands planted until the last turn is secure.
    const u=clamp((t-.585)/.415)
    const a=sample(stretch,u)
    a.props.length=0
    const rise=ramp(t,.49,.585)
    if(small)a.head[0]+=.15
    a.head=lerp([.319,0,0],a.head,rise)
    a.body=lerp([.214,0,0],a.body,rise)
    a.right=p.right
    a.left=p.left
    Object.assign(p,a)
    corners(p,f,1-ramp(u,.811,.994))
  }
}

function finish(p:Pose,t:number,small:boolean){
  const f=sheet(small,'-finish',t)
  const reach=ramp(t,0,.12)
  const work=reach-ramp(t,.52,.63)
  const phase=PI*6*clamp((t-.12)/.4)
  // Brace the edge with the left hand, burnish down and across, then
  // take the weight of the hide as the laces are released.
  const hold=point(f.center,f.rot,[.224*f.scale[0],.09*f.scale[1],-.022])
  const contact=point(f.center,f.rot,[f.scale[0]*(-.142+.201*ramp(t,.12,.52)),
    (.207*cos(phase)+.054)*f.scale[1],0])
  const palm:V=[contact[0],contact[1]+.09,contact[2]-.079]
  const grip=ramp(t,.55,.679)
  p.body=[.07+work*(.217-.173*cos(phase))+.146*ramp(t,.71,.965),-.117*work,.027*work*sin(phase)]
  p.head=[.16+.06*cos(phase)+.215*ramp(t,.69,.947),-.139*work,.026*sin(phase)]
  p.left=lerp(p.left,hold,reach)
  p.right=lerp(p.right,palm,reach)
  corners(p,f,grip)
  if(t<.55)put(p,'hide-rubber',p.right,zero,zero)
}

function stitch(p:Pose,t:number){
  const v=2*clamp((t-.06)/.84)
  const a=sample(sew,v%1)
  p.body=a.body;p.head=a.head
  // Lift the handwork from lap to chest. The sewing study's needle,
  // folded edge and six thread segments move together with the seam.
  for(const item of a.props){
    if(item.id==='bench'||item.id==='tailKit')continue
    if(item.id==='tailCloth')item.id='seam-fur'
    item.pos[1]+=.416-.231*(1-ramp(t,0,.06)+ramp(t,.9,1))
    item.pos[2]+=.094
    p.props.push(item)
  }
}

export const actions:Clip[]=[]
for(const small of [false,true]){
  const id=small?'pelt':'hide'
  actions.push(
    {id:id+'-prepare',name:'Scrape and stretch',category,stance:'stand',mode:'once',duration:9,
      events:[{at:.133,name:'draw down'},{at:.321,name:'draw down'},{at:.49,name:'lift skin'},
        {at:.783,name:'stretch'},{at:.922,name:'let go'}],sample(p,t){prepare(p,t,small)}},
    {id:id+'-finish',name:'Soften and smoke',category,stance:'stand',mode:'once',duration:7,
      events:[{at:.186,name:'rub'},{at:.681,name:'unlace'},{at:.973,name:'fold'}],
      sample(p,t){finish(p,t,small)}}
  )
}
actions.push({id:'sew-lining',name:'Sew fur lining',category,stance:'stand',mode:'once',duration:6,
  events:[{at:.171,name:'stitch'},{at:.317,name:'draw taut'},{at:.591,name:'stitch'},{at:.737,name:'draw taut'}],
  sample:stitch})
