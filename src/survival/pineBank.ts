import * as T from 'three'
import {cutaway} from '../air'
import {Joinery} from '../cabin'
import {floor} from '../land'
import {chest,freight} from '../crossing/freight'
import {createPlayer} from '../player'
import {road} from './pineRoute'

const wood=0x815032,cut=0xbf9160,iron=0x393030,blue=0x397b95
const x=-84,z=2
const ground=(u:number,v:number)=>floor(x+u,z+v)

// Raised sill on a slope, with a shuttered storeroom behind the counter.
function store(){
  const g=new T.Group(),m=new Joinery(),light=new Joinery()
  g.position.set(x,ground(0,0),z)
  for(let j=0;j<12;j++){
    const y=.1+.231*j
    m.beam([-3.25,y,0],[3.25,y,0],.275,.274,wood,8,.15,cut)
    for(const side of [-3,3])m.beam([side,y,-3.54],[side,y,.19],.275,.274,wood,8,.15,cut)
    m.beam([-3.25,y,-3.35],[3.25,y,-3.35],.275,.274,wood,8,.15,cut)
  }
  for(const side of [-1,1]){
    for(let i=0;i<30;i++){
      const u=-3.43+i*.236
      m.beam([u,4.24,-1.67],[u,2.66,-1.67+side*(2.22+m.r()*.13)],.25,.14,i%4?0x664338:0x76533a)
    }
    for(let i=0;i<7;i++){
      const r=1.76-i*.233
      m.beam([side*3,2.78+i*.2,-1.67-r],[side*3,2.78+i*.2,-1.67+r],.21,.24,wood)
    }
    const u=side*2
    light.beam([u-.47,1.55,.162],[u+.47,1.55,.162],.045,.86,0xffba59)
    for(const h of [1.09,1.55,2])m.beam([u-.56,h,.2],[u+.56,h,.2],.14,.08,iron)
    for(const a of [-.47,0,.47])m.beam([u+a,1.09,.2],[u+a,2,.2],.068,.135,iron)
    m.beam([u*1.42,-.66,.73],[u*1.42,2.51,.73],.18,.19,cut)
  }
  for(let i=-3;i<=3;i++)m.beam([i*.17,0,.18],[i*.17,2.03,.18],.162,.1,0x473125)
  for(const y of [.4,1.67])m.beam([-.59,y,.27],[.59,y,.27],.09,.094,iron)
  for(let i=0;i<4;i++)m.beam([-3,2.83-i*.098,.21+i*.239],[3,2.83-i*.098,.21+i*.239],.27,.1,0x654535)
  m.beam([-3.53,4.31,-1.67],[3.53,4.31,-1.67],.23,.24,wood,7)
  for(let i=0;i<9;i++)m.rock(-1.96,3.15+i*.29,-1.5,.88,.38,.88,i%2?0x77635a:0x958374)
  for(const u of [-1.23,1.23])m.beam([u,-.69,1.31],[u,.58,1.31],.2,.28,wood)
  for(const d of [1.1,1.42])m.beam([-1.56,.59,d],[1.56,.59,d],.32,.115,cut)
  for(let i=0;i<4;i++)m.beam([-.99,.72+i*.119,1.29],[-.52,.72+i*.119,1.29],.36,.132,[blue,0xdebf88,iron,0x983e26][i])
  for(const u of [.67,.9,1.13])m.beam([u,.65,1.25],[u,.97,1.25],.175,.175,iron,9)
  m.add(g)
  light.add(g,true)
  const box=chest(true),bales=freight()
  box.position.set(-2.18,ground(-2.18,1.13)-g.position.y,1.13)
  bales.position.set(2.11,ground(2.11,1.12)-g.position.y,1.12)
  g.add(box,bales)
  return g
}
export function pineBank(scene:T.Scene){
  const trail=new T.Group(),m=new Joinery()
  for(const [u,v] of road.slice(0,-1)){
    const y=floor(u,v-.94)
    m.beam([u,y-.2,v-.94],[u,y+1.78,v-.94],.115,.12,wood,7)
    m.beam([u-.53,y+1.58,v-.94],[u+.47,y+1.58,v-.94],.12,.11,cut)
    m.beam([u-.32,y+.94,v-.89],[u-.32,y+1.65,v-.89],.33,.047,blue)
    for(const h of [1.05,1.15])m.beam([u-.49,y+h,v-.85],[u-.16,y+h,v-.85],.036,.04,0xe7d49d)
  }
  m.add(trail)
  scene.add(trail)
  const boxes=[{x,z:1.02,w:6.35,d:5.2}]
  let reveal:ReturnType<typeof cutaway>
  let keeper:ReturnType<typeof createPlayer>|undefined,building:T.Group|undefined,last=0
  function update(t:number,p:T.Vector3,camera:T.Camera,trading:boolean){
    const dx=p.x-x,dz=p.z-z
    const visible=Math.abs(dx)<46&&Math.abs(dz)<46
    if(building)building.visible=visible
    if(keeper)keeper.root.visible=visible
    if(!visible)return
    if(!keeper){
      building=store()
      scene.add(building)
      reveal=cutaway([building])
      keeper=createPlayer(scene,false)
      keeper.bag.visible=false
      keeper.root.position.set(x,ground(0,.7),z+.7)
      keeper.root.rotation.y=0
      // Indigo waistcoat and a knitted cap distinguish the factor.
      keeper.body.traverse(o=>{
        if(!(o instanceof T.Mesh))return
        const c=o.geometry.attributes.color
        if(!c)return
        for(let i=0;i<c.count;i++){
          const r=c.getX(i),b=c.getZ(i)
          if(r>.31&&b<.04&&c.getY(i)<r*.24)c.setXYZ(i,.035,.13,.21)
        }
      })
      const cap=new Joinery()
      cap.beam([0,.235,.01],[0,.37,.01],.383,.41,blue,12)
      cap.beam([0,.35,.01],[-.044,.43,-.06],.277,.25,blue,10)
      cap.add(keeper.head)
    }
    reveal(p,camera)
    keeper.update(Math.min(.06,t-last),0,0,floor)
    last=t
    if(Math.hypot(dx,dz)<5){
      keeper.head.rotation.y=T.MathUtils.clamp(Math.atan2(dx,dz),-.69,.69)
      keeper.head.rotation.x=.1+.1*Math.sin(t*3)
      keeper.legs[1].shoulder.rotation.x=trading?-.65:-.18
    }
  }
  return {boxes,update}
}
