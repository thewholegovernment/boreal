import * as T from 'three'
import {clamp,rng,smooth} from '../land'
import type {Frame} from '../living/frame'
import type {Tree} from '../trees'

// Each brush mark is a folded leaf or a tapered length of bark. World-space
// vertices let us fit the sprays to the hillside in one opaque draw call.
const {sin,cos,abs,hypot}=Math
const capacity=8192
export function windfall(parent:T.Group){
  const g=new T.BufferGeometry()
  const xyz=new T.BufferAttribute(new Float32Array(capacity*12),3)
  const rgb=new T.BufferAttribute(new Uint8Array(capacity*12),3,true)
  const normal=new T.BufferAttribute(new Int8Array(capacity*12),3,true)
  for(const a of [xyz,rgb,normal])a.setUsage(T.DynamicDrawUsage)
  const idx=new Uint16Array(capacity*6)
  for(let i=0;i<capacity;i++){
    const a=i*4
    idx.set([a,a+2,a+1,a,a+3,a+2],i*6)
  }
  g.setIndex(new T.BufferAttribute(idx,1))
  g.setAttribute('position',xyz);g.setAttribute('color',rgb);g.setAttribute('normal',normal)
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}))
  mesh.name='Broken sprays'
  mesh.frustumCulled=false
  mesh.receiveShadow=true
  parent.add(mesh)

  let n=0,x=0,y=0,z=0,sx=0,sz=0
  // Five height samples per patch. Reject ledges and changes of grade
  // which would split a twig or suspend it in midair.
  function ground(f:Frame,X:number,Z:number,r:number){
    x=X;z=Z;y=f.height(x,z)
    const a=f.height(x-r,z),b=f.height(x+r,z),c=f.height(x,z-r),d=f.height(x,z+r)
    sx=(b-a)*.5/r;sz=(d-c)*.5/r
    return hypot(sx,sz)<.62&&abs(a+b-2*y)<.14&&abs(c+d-2*y)<.14
  }
  const wash=new T.Color(),patina=new T.Color(0x80563a),snow=new T.Color(0xe6eddf)
  function vertex(u:number,v:number,h:number,w:number){
    xyz.setXYZ(n,x+u,y+h+u*sx+v*sz,z+v)
    normal.setXYZ(n,-sx,1,-sz)
    rgb.setXYZ(n++,clamp(wash.r*w),clamp(wash.g*w),clamp(wash.b*w))
  }
  function mark(u:number,v:number,a:number,l:number,r:number,h:number,rise:number,leaf=false){
    if(n>=capacity*4)return
    const dx=sin(a),dz=-cos(a)
    const w=dz*r,q=-dx*r
    if(leaf){
      vertex(u,v,h,.52)
      vertex(u+dx*l*.4+w,v+dz*l*.4+q,h+rise*.45,.85)
      vertex(u+dx*l,v+dz*l,h+rise,1.24)
      vertex(u+dx*l*.56-w,v+dz*l*.56-q,h+rise*.45,1.07)
    }else{
      vertex(u-w,v-q,h,.57)
      vertex(u+w,v+q,h,1)
      vertex(u+dx*l+w*.63,v+dz*l+q*.63,h+rise,1.13)
      vertex(u+dx*l-w*.63,v+dz*l-q*.63,h+rise,.66)
    }
  }

  function scatter(f:Frame,tree:Tree,seed:number,wind:number,force:number,days:number,cover:number,X:number,Z:number){
    const rand=rng(seed^53767)
    const evergreen=tree.kind==='pine'||tree.kind==='fir'
    const e=f.day.air
    const length=.86+.42*force+.52*rand()+.36*clamp(tree.height/11)
    if(!ground(f,X,Z,length*.41))return
    const axis=wind+(rand()-.5)*2.1
    const age=smooth(.5,7,days),decay=smooth(2,9,days)
    const orange=tree.kind==='birch'?0xe9b642:rand()<.6?0xcf8233:0xb85a28
    const color=evergreen?(tree.kind==='fir'?0x508271:0x768a44):0x8caa48
    const leafage=evergreen?1:tree.kind==='snag'?0:clamp(e.leaves+.16*e.leafFall)
    const palette=new T.Color(color)
    if(!evergreen)palette.lerp(new T.Color(orange),smooth(.08,.75,e.autumn+rand()*.17))
    palette.lerp(patina,age*(evergreen?.69:.84))
    const bark=tree.kind==='birch'?0xa89979:0x654028
    const dry=(t:number)=>wash.setHex(t).lerp(patina,age*.64)
    const fleck=(brightness:number,white:number)=>
      wash.copy(palette).multiplyScalar(brightness).lerp(snow,white)
    const depth=.049+.055*(1-decay)
    const dx=sin(axis),dz=-cos(axis)
    let u=-dx*.51*length,v=-dz*.51*length
    const side=rand()<.5?-1:1
    // Ragged, freshly broken heel. Keep it attached to fine, forked
    // branchlets so it cannot read as a stack of harvestable deadwood.
    dry(0xeec68a)
    mark(u,v,axis+side*.44+Math.PI,.14,.026,depth,-.03)
    mark(u,v,axis-side*.28+Math.PI,.088,.039,depth+.008,-.01)
    let h=depth
    for(let i=0;i<8;i++){
      const t=i/8,b=axis+(rand()-.5)*.46
      const step=length*.119,lift=i<3?.016:-.017
      dry(bark)
      mark(u,v,b,step+.024,.046*(1-.8*t),h,lift)
      if(i===0){
        dry(0xdca463)
        mark(u,v,b,step*.83,.015,h+.006,lift,true)
      }
      if(i){
        const fork=b+side*(i%2?1:-1)*(.66+.67*rand()-.36*t)
        const len=(.19+.17*rand())*length*(1-.36*t)
        const fx=sin(fork)*len,fz=-cos(fork)*len
        mark(u,v,fork,len,.018,h,.014)
        for(let j=0;j<10;j++){
          const s=j*.1,w=rand(),light=rand(),tilt=rand(),lift=rand()
          if(w>leafage*(1-.71*decay))continue
          const a=fork+(j%2?1:-1)*(.42+.81*tilt)*(1-.45*s)
          const l=evergreen?.155+.13*lift:.134+.084*lift
          const frost=light<cover*.47&&j%2?cover*.83:0
          fleck((.59+light*.52+s*.43)*(j%2?1:.66),frost)
          mark(u+fx*s,v+fz*s,a,l,evergreen?.061:.078,h+.012+s*.014,.027+lift*.058,true)
        }
      }
      u+=sin(b)*step;v-=cos(b)*step;h+=lift
    }

    // Short drifts collect in pockets farther downwind. Each pocket has
    // its own supporting plane and age, rather than a uniform confetti field.
    const knots=2+Math.floor(rand()*2)
    for(let i=0;i<knots;i++){
      const r=rng(seed+Math.imul(756733,i+1))
      const along=.61+i*.94+r()*.64,across=(r()-.5)*1.26
      const px=X+sin(wind)*along+cos(wind)*across,pz=Z-cos(wind)*along+sin(wind)*across
      if(r()>.99-.77*decay-.55*cover||!ground(f,px,pz,.43))continue
      dry(bark)
      mark(-.11,.04,wind+(r()-.5)*1.6,.36,.018,.04,.019)
      mark(.02,-.04,wind+(r()-.5)*2.8,.27,.016,.047,.014)
      for(let k=0;k<21;k++){
        const len=(r()-.45)*(.41+.83*r()),spread=(r()-.5)*.54
        const a=wind+(r()-.5)*3.71
        const green=r()<leafage*.84
        if(green)fleck(.68+r()*.75,0)
        else dry(r()<.45?0xbb8a47:0x7b4a2b)
        mark(len*sin(wind)+spread*cos(wind),-len*cos(wind)+spread*sin(wind),a,
          .093+r()*.166,green&&!evergreen?.062:.019+r()*.012,.035+r()*.022,.022*r(),true)
      }
    }
  }
  return {mesh,scatter,begin(){n=0},end(){
    g.setDrawRange(0,n/4*6)
    mesh.visible=n>0
    if(n)for(const a of [xyz,rgb,normal]){
      a.clearUpdateRanges()
      a.addUpdateRange(0,n*3)
      a.needsUpdate=true
    }
  }}
}
