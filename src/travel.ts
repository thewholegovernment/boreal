import * as T from 'three'
import {shallowFord,bank,ground,floor,onBridge,slope,bridgeZ,bridgeX,span,pathDistance} from './land'
import type {Circle} from './region'
import type {Rock} from './rocks'

type Box={x:number,z:number,w:number,d:number}
const radius=.24
export function navigation(circles:Circle[],stones:Rock[],boxes:Box[]){
  const ledges=stones.filter(t=>t.h>.22)
  const rails=[-1,1].map(s=>({x:bridgeX,z:bridgeZ+s*1.15,w:span,d:.14}))
  const solids=[...boxes,...rails]
  // Bin collision footprints once. Only nearby solids take part in each substep.
  function index<T extends {x:number,z:number}>(list:T[],width:(t:T)=>number){
    const bins=new Map<number,T[]>()
    for(const t of list){
      const r=width(t)+radius
      for(let i=Math.floor((t.x-r)/5);i<=Math.floor((t.x+r)/5);i++)
      for(let j=Math.floor((t.z-r)/5);j<=Math.floor((t.z+r)/5);j++){
        const k=i+j*64
        if(!bins.has(k))bins.set(k,[])
        bins.get(k)!.push(t)
      }
    }
    return (x:number,z:number)=>bins.get(Math.floor(x/5)+64*Math.floor(z/5))
  }
  const trunks=index(circles,t=>t.r),boulders=index(ledges,t=>Math.max(t.rx,t.rz))
  function open(x:number,z:number){
    if(Math.max(Math.abs(x),Math.abs(z))>108)return false
    if(solids.some(b=>Math.abs(x-b.x)<b.w*.5+radius&&Math.abs(z-b.z)<b.d*.5+radius))return false
    if(onBridge(x,z))return true
    if(bank(x,z)<.14 && !shallowFord(x,z) || slope(x,z)>(pathDistance(x,z)<.15?1.46:1.06))return false
    if(trunks(x,z)?.some(t=>Math.abs(x-t.x)<1&&(x-t.x)**2+(z-t.z)**2<(radius+t.r)**2))return false
    if(boulders(x,z)?.some(t=>Math.abs(t.x-x)<t.rx+radius&&((x-t.x)/(radius+t.rx*.94))**2+((z-t.z)/(radius+t.rz*.94))**2<1 && t.h+t.y>ground(x,z)+.18))return false
    return true
  }
  function move(p:T.Vector3,dx:number,dz:number,clear?:(x:number,z:number)=>boolean){
    const attempts=Math.abs(dx)>Math.abs(dz)?[[dx,dz],[dx,0],[0,dz]]:[[dx,dz],[0,dz],[dx,0]]
    for(const [u,v] of attempts){
      if(Math.abs(u)+Math.abs(v)<.000001)continue
      if(open(p.x+u,p.z+v)&&(!clear||clear(p.x+u,p.z+v))){
        p.x+=u;p.z+=v;p.y=floor(p.x,p.z)
        return
      }
    }
  }
  function debug(scene:T.Scene){
    const edges:number[]=[]
    function line(x:number,z:number,a:number,b:number){
      edges.push(x,floor(x,z)+.08,z,a,floor(a,b)+.08,b)
    }
    for(const t of [...circles.map(c=>({...c,rx:c.r,rz:c.r})),...ledges]){
      for(let i=0;i<20;i++){
        const a=i*Math.PI/10,b=(i+1)*Math.PI/10
        line(t.x+t.rx*Math.cos(a),t.z+t.rz*Math.sin(a),t.x+t.rx*Math.cos(b),t.z+t.rz*Math.sin(b))
      }
    }
    for(const {x,z,w,d} of solids)for(const side of [-1,1]){
      line(x-w/2,z+side*d/2,x+w/2,z+side*d/2)
      line(x+side*w/2,z-d/2,x+side*w/2,z+d/2)
    }
    for(let i=-108;i<108;i+=.5)for(let j=-108;j<108;j+=.5)
      if(!onBridge(i,j)&&(bank(i,j)<.14&&!shallowFord(i,j)||slope(i,j)>(pathDistance(i,j)<.15?1.46:1.06)))line(i-.16,j-.16,i+.16,j+.16)
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(edges,3))
    const wire=new T.LineSegments(g,new T.LineBasicMaterial({color:0xff6955,transparent:true,depthTest:false,opacity:.8}))
    wire.renderOrder=90
    scene.add(wire);return wire
  }
  return {open,move,debug}
}
