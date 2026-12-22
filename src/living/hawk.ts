import * as T from 'three'
import {bank,smooth} from '../land'
import {bank as river} from '../crossing/land'
import {meadow,overlook,town} from '../high/land'
import {seed} from '../survey/land'
import type {Habitat} from './frame'

const {cos,sin,abs,floor,max}=Math

// A broad-winged hawk above the frame. Paint the penumbra once, with
// separated primary tips, a short fanned tail and a hooked leading edge.
function silhouette(){
  const page=document.createElement('canvas')
  page.width=page.height=128
  const c=page.getContext('2d')!
  c.translate(64,64)
  c.filter='blur(1.6px)'
  c.beginPath()
  for(let side=0;side<2;side++){
    c.moveTo(0,-15)
    c.bezierCurveTo(6,-12,2,-8,9,-8)
    c.bezierCurveTo(26,-8,37,-15,51,-13)
    for(let i=0;i<5;i++){
      const x=58-1.12*i*i,y=i*5-16
      c.quadraticCurveTo(x+2,y,x-2,y+2)
      c.lineTo(x-10,y+6)
    }
    c.bezierCurveTo(21,9,16,6,4,7)
    c.lineTo(10,23)
    c.quadraticCurveTo(6,25,0,25)
    c.lineTo(0,-15)
    c.scale(-1,1)
  }
  c.fill()
  return new T.CanvasTexture(page)
}

export const hawk:Habitat=parent=>{
  const g=new T.PlaneGeometry(2,2,3,3).rotateX(-Math.PI/2)
  const shade=new T.MeshBasicMaterial({map:silhouette(),transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
  const m=new T.Mesh(g,shade)
  m.name='Redtail shadow'
  m.frustumCulled=false
  const pos=g.attributes.position as T.BufferAttribute
  pos.setUsage(T.DynamicDrawUsage)
  parent.add(m)
  let next=0,launched=-100,x=0,z=0,bearing=0
  return f=>{
    const {player:p,t,day:{away,air:e}}=f
    const clear=e.sunY>.18&&e.cloud<.53&&e.fog<.25&&e.rain+e.snowfall<.06
    m.visible=false
    if(f.reset){next=t+13+e.day%32;launched=-100}
    if(t>=next){
      const id=seed(floor(p.x/17),floor(p.z/17)+floor(t/11))
      next=t+12+id%23
      if(!clear||f.day.sheltered||away&&town(p.x,p.z))return
      if(away&&max(meadow(p.x,p.z),overlook(p.x,p.z))<.43&&id%4>0)return
      if(f.trees.filter(s=>(s.x-p.x)**2+(s.z-p.z)**2<81).length>8)return
      next=t+79+id%119
      launched=t;x=p.x;z=p.z
      bearing=(id%100)*.061
      if(id%3)f.call('hawk',x-8*sin(bearing),z-8*cos(bearing),.62)
    }
    const age=t-launched
    if(age>9||!clear)return
    const d=(age-4.5)*5.7,bend=2.7*cos(.15*d)
    const u=x+sin(bearing)*d+cos(bearing)*bend,v=z+cos(bearing)*d-sin(bearing)*bend
    if(abs(u-p.x)>20||abs(v-p.z)>17)return
    const ground=away?river:bank
    if(ground(u,v)<1)return
    const a=bearing-.38*sin(.15*d)
    const cx=cos(a),sz=sin(a),y=f.height(u,v)
    // Drape a small grid on the same surface as the feet. Skip drops.
    for(let i=0;i<16;i++){
      const dx=((i%4)/1.5-1)*1.09,dz=(1-floor(i/4)/1.5)*1.09
      const px=u-cx*dx+sz*dz,pz=v+sz*dx+cx*dz,py=f.height(px,pz)
      if(abs(py-y)>.46)return
      pos.setXYZ(i,px,py+.033,pz)
    }
    pos.needsUpdate=true
    shade.opacity=.34*(1-e.cloud)*smooth(.18,.39,e.sunY)*smooth(0,.8,age)*smooth(9,8.2,age)
    m.visible=true
  }
}
