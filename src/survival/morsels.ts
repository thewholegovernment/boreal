import {type Group,IcosahedronGeometry,Mesh,MeshLambertMaterial} from 'three'
import {actions as meals} from '../animation/meals'
import {ball,fixed,rod,type Builder} from '../animation/models'
import type {Clip,V} from '../animation/types'

const {sin,cos}=Math

// Small portions share the berry study's pinch. Centre the bite just ahead
// of the lips, with the rest of the food cradled in the other hand.
function bead(g:Group,color:number,at:V,radii:V){
  const fruit=new Mesh(new IcosahedronGeometry(),new MeshLambertMaterial({color}))
  fruit.position.fromArray(at)
  fruit.scale.fromArray(radii)
  g.add(fruit)
}

function currant(g:Group,x:number,y:number,z:number){
  bead(g,0x8c233a,[x,y,z],[.021,.016,.019])
  bead(g,0xc52e32,[x+.005,y+.008,z],[.014,.011,.016])
  bead(g,0x49222c,[x-.004,y+.016,z+.003],[.007,.003,.006])
}

function chanterelle(g:Group,x:number,y:number,z:number){
  rod(g,0xf6c379,[x-.004,y-.021,z+.037],[x,y,z],.009,.015)
  rod(g,0xffc05b,[x,y-.009,z+.014],[x,y+.003,z],.012,.027)
  for(let i=0;i<5;i++){
    const a=i*1.257
    bead(g,i%2?0xe57518:0xf2921c,[x+.016*cos(a),y+.008+.003*sin(a*2),z+.013*sin(a)],[.018,.011,.016])
  }
}

export const props:Record<string,Builder>={
  'dried-handful':fixed(g=>{
    for(let i=0;i<8;i++){
      const a=i*2.4,r=.015*Math.sqrt(i)
      currant(g,r*cos(a),.013-.003*i,r*sin(a))
    }
  }),
  'dried-bite':fixed(g=>currant(g,0,0,.015)),
  'golden-handful':fixed(g=>{
    chanterelle(g,-.023,-.005,-.023)
    chanterelle(g,.022,-.003,-.008)
    chanterelle(g,-.018,.017,.01)
  }),
  'golden-bite':fixed(g=>chanterelle(g,0,0,.02)),

  // The bread study holds either end of the cut. Both grips are 13 cm
  // forward and 5 cm lower than the mouth-space origin of the prop.
  'cured-strips':fixed(g=>{
    for(let i=-1;i<=1;i++){
      const color=[0x7d371c,0xa24c29,0x6b2b1b][i+1]
      const grain=(j:number,edge=false):V=>{
        const z=i?j*.039+.02+.009*i:j*.05-.004
        return [i*(.052-.057*z)+.006*sin(j*3+i)-(edge?.012:0),
          -.343*z+.004*cos(i+j*2)-.007*i+(edge?.012:0),z]
      }
      const width=(j:number)=>.026+.005*sin(i+j*2)
      for(let j=0;j<5;j++){
        rod(g,color,grain(j),grain(j+1),width(j),width(j+1)).scale.z=.57
        rod(g,0xcc6936,grain(j,true),grain(j+1,true),.004,.003)
      }
    }
  }),
  'trout-fillet':fixed(g=>{
    ball(g,0x633e2b,[0,-.055,.117],[.072,.031,.118],[.31,0,0])
    ball(g,0xd76b26,[0,-.032,.113],[.072,.038,.119],[.31,0,0])
    for(let i=0;i<5;i++){
      const z=.043+.034*i
      const y=.006-.318*(z-.113)-1.38*(z-.113)**2
      for(const s of [-1,1])rod(g,0xffb66c,[0,y,z],[s*.054,y-.022,z+.021],.005,.003)
    }
  })
}

// Keep the source clips' timing, socket transforms, attachment keys, bite
// and swallow cues. Only the visible prop changes in the live game.
function variant(source:string,id:string,name:string,items:Record<string,string>):Clip{
  const base=meals.find(c=>c.id===source)!
  return {...base,id,name,sample(p,t,request){
    base.sample!(p,t,request)
    for(const item of p.props)item.id=items[item.id]??item.id
  }}
}

export const actions:Clip[]=[
  variant('eat-bread','eat-strips','Eat dried meat',{'bread-heel':'cured-strips'}),
  variant('eat-bread','eat-fillet','Eat trout',{'bread-heel':'trout-fillet'}),
  variant('eat-berries','eat-dried-berries','Eat dried berries',{'handful':'dried-handful','single-berry':'dried-bite'}),
  variant('eat-berries','eat-chanterelles','Eat chanterelles',{'handful':'golden-handful','single-berry':'golden-bite'})
]
