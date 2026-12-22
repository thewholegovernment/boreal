import * as T from 'three'
import {bridge,Joinery} from '../cabin'
import {waterGrid,waterPaint,spray} from '../water'
import type {Environment} from '../environment'
import {rocks,type Rock} from '../rocks'
import {bridges,height,brookSurface} from './land'

// A tributary tumbles over the west wall, pools on the shelf, then
// runs down the bedding into the main current. Its crest faces the camera.
export function waterworks(scene:T.Scene){
  for(const [x,z,l] of bridges){
    const road=z<0?logSpan(l):bridge(l,2.66)
    road.position.set(x,1.09,z)
    scene.add(road)
  }
  const x=-115,z=-816,base=12.25,crest=18.4
  const {material,uniforms,update}=waterPaint(x,z)
  const falls=material(true),glide=material(false,true)
  falls.side=glide.side=T.DoubleSide
  for(const [c,w,reach] of [[-2,.38,1.35],[-1,.73,1.99],[0,.43,1.54],[1,.62,1.84],[1.8,.27,1.34]]){
    const ribbon=waterGrid(10,24,(u,v)=>[
      x+c+(2*u-1)*w*(1+.25*Math.sin(6*v+c)),crest+.04-(crest-base+.26)*v*v,
      z-1.72+v*(reach+.16*Math.sin(4*c+u*5)),v,u,0,0])
    scene.add(new T.Mesh(ribbon,falls))
  }
  const pool=waterGrid(35,65,(u,v)=>{
    const a=x-3.44+19.44*v,b=z+(2*u-1)*(1.52+1.38*Math.exp(-((v-.17)**2)*77))+.36*Math.sin(11*v)
    const y=brookSurface(a)-.23*Math.max(0,(Math.abs(2*u-1)-.78)/.22)-.39*Math.max(0,1-v*18)
    return [a,y,b,.62,1-Math.abs(2*u-1),.32,2*u-1]
  })
  scene.add(new T.Mesh(pool,glide),spray(x,base,z,uniforms))
  const marks=new T.Group(),piles=new Joinery()
  for(const side of [-1,1]){
    const u=166+side*8.3
    // The ochre lower mark disappears under a flooded road.
    for(const [a,b,c] of [[-.4,1.32,0x6c482c],[.24,.32,0xde7227],[.95,1.09,0xe9d49e]]){
      const d=a<0?.19:.22
      piles.beam([u,a,514.4],[u,b,514.4],d,d,c,7)
    }
    for(let i=0;i<6;i++){
      const a=166+side*(1.25+i*1.14),h=height(a,518)-.21
      piles.beam([a,h,518],[a+.13,h+.52+piles.r()*.78,518],.29,.29,0x544132,7)
      if(i<3)piles.beam([a,h+.41,518],[a+side,h+.26,518],.29,.17,0x765233)
    }
  }
  piles.add(marks);scene.add(marks)
  const blocks:Rock[]=[]
  function boulder(a:number,b:number,r:number,h:number,baseY:number){
    blocks.push({x:a,y:baseY-h*.56,z:b,rx:r,rz:r*(.8+piles.r()*.39),h,seed:560+blocks.length,wet:true})
  }
  for(let i=0;i<78;i++){
    const a=-118+piles.r()*16,v=(a+118)/19
    const b=z+(i%2===0?-1:1)*(1.25+1.24*Math.exp(-((v-.17)**2)*77)+piles.r()*.65)+.36*Math.sin(11*v)
    const s=.16+piles.r()**2*.6
    boulder(a,b,s,1.8*s,brookSurface(a)-.15)
  }
  for(const side of [-1,1]){
    for(let i=0;i<10;i++){
      const a=x+side*(3.35+1.26*piles.r()),b=z-1.4-piles.r()*2.7
      boulder(a,b,1.15+piles.r()*.48,6+piles.r()*2,base+1.4)
    }
    for(let i=0;i<31;i++){
      const a=-55+side*(5.3+piles.r()*1.3),b=-880+(i%2?1:-1)*(2+piles.r()*9)
      boulder(a,b,.46+piles.r()*.8,.83+piles.r()*2.25,height(a,b)+.01)
    }
  }
  const stone=rocks(scene,blocks)
  function open(x:number,z:number){
    if(Math.abs(x+115)>19&&Math.abs(x+55)>10)return true
    if(Math.abs(z+816)>6&&Math.abs(z+880)>14)return true
    // Let the walker step on shingle, but not into the buttresses.
    for(const r of blocks)if(r.h>1.1&&(r.x-x)**2+(r.z-z)**2<(r.rx*.82+.19)**2)return false
    return true
  }
  function render(t:number,e:Environment,level:number){
    update(t,e);stone(e)
    uniforms.runoff.value=level
  }
  return {render,open}
}
// The gorge has no wagon road. A lashed corduroy crossing rides on
// three rough stringers with a single bark rail on the upstream side.
function logSpan(length:number){
  const m=new Joinery(),g=new T.Group(),d=length*.5
  for(const z of [-.88,0,.88])m.beam([-d,-.42,z],[d,-.42,z],.58,.55,0x514032,8,0,0xc99a5e)
  for(let x=-d+.14;x<d;x+=.284){
    m.beam([x,-.134,-1.32-m.r()*.24],[x+.052*m.r(),-.14,1.33+m.r()*.21],.29,.29,m.r()<.35?0x886348:0x72533c,8,.16,0xceaa79)
  }
  for(let i=0;i<6;i++){
    const x=-d+.34+(length-.68)*i/5
    m.beam([x,-1.9,-1.19],[x+.04,1.1,-1.19],.24,.21,0x4a3728,7)
    for(let j=0;j<4;j++)m.beam([x,.66+.062*j,-1.09],[x,.71+.062*j,-1.09],.29,.48,0x927856,8)
  }
  m.beam([-d,.83,-1.01],[d,.83,-1.01],.14,.16,0x695037,7)
  m.add(g,false,'deck')
  return g
}
