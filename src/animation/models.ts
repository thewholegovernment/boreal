import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export type V=[number,number,number]
export type Builder=(group:T.Group)=>void

const {sin,cos,PI,abs,min,max}=Math
const smooth=T.MathUtils.smoothstep
const sides=[-1,1]
const oak=0x9a6036, ash=0xc08b57, walnut=0x623a25, iron=0x403c38
const hide=0x774127, edge=0xa46538, brass=0xcda050, flax=0xd3bc8b
const dyes=new Map<number,T.MeshLambertMaterial>()
const painted=new T.MeshLambertMaterial({vertexColors:true})
const water=new T.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.65,depthWrite:false})
function pigment(color:number){
  let m=dyes.get(color)
  if(!m){m=new T.MeshLambertMaterial({color});dyes.set(color,m)}
  return m
}

function part(g:T.Group,shape:T.BufferGeometry,mat:T.MeshLambertMaterial,center:V,rotation?:V){
  const m=new T.Mesh(shape,mat)
  m.position.set(...center)
  if(rotation)m.rotation.set(...rotation)
  m.castShadow=!mat.transparent
  m.receiveShadow=true
  g.add(m)
  return m
}

export function box(g:T.Group,color:number,center:V,size:V,rotation?:V){
  const bevel=min(.008,min(...size)*.13)
  const shape=bevel<.002 ? new T.BoxGeometry(...size) : new RoundedBoxGeometry(...size,1,bevel)
  return part(g,shape,pigment(color),center,rotation)
}

export function rod(g:T.Group,color:number,a:V,b:V,r:number,endRadius=r){
  const axis=new T.Vector3(...b).sub(new T.Vector3(...a))
  const m=part(g,new T.CylinderGeometry(endRadius,r,axis.length(),r<.011?6:10),
    pigment(color),[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2])
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize())
  return m
}

export function ball(g:T.Group,color:number,center:V,radii:V,rotation?:V){
  const m=part(g,new T.SphereGeometry(1,14,9),pigment(color),center,rotation)
  m.scale.set(...radii)
  return m
}

// Bake fixed subparts into a single mesh in prop space. Moving pieces can
// still use the same construction helpers on separate attachment groups.
export function fixed(draw:Builder):Builder{
  return group=>{
    const parts=new T.Group()
    draw(parts)
    const xyz:number[]=[],rgb:number[]=[],normals:number[]=[],indices:number[]=[]
    const point=new T.Vector3(),normalMatrix=new T.Matrix3()
    for(const mesh of [...parts.children]){
      if(!(mesh instanceof T.Mesh))continue
      if(mesh.material.transparent){group.add(mesh);continue}
      mesh.updateMatrix()
      normalMatrix.getNormalMatrix(mesh.matrix)
      const geo=mesh.geometry, {position,normal,color}=geo.attributes
      const offset=xyz.length/3,c=mesh.material.color
      for(let i=0;i<position.count;i++){
        point.fromBufferAttribute(position,i).applyMatrix4(mesh.matrix)
        xyz.push(point.x,point.y,point.z)
        point.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix)
        normals.push(point.x,point.y,point.z)
        if(color) rgb.push(color.getX(i)*c.r,color.getY(i)*c.g,color.getZ(i)*c.b)
        else rgb.push(c.r,c.g,c.b)
      }
      if(geo.index)for(const i of geo.index.array)indices.push(i+offset)
      else for(let i=0;i<position.count;i++)indices.push(i+offset)
      geo.dispose()
    }
    const shape=new T.BufferGeometry()
    shape.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    shape.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    shape.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    shape.setIndex(indices)
    part(group,shape,painted,[0,0,0])
  }
}

// Rectangular or radial surface with a continuous palette. The sampling
// order defines the winding. +X by +Z yields an upward-facing textile.
type Sample=(u:number,v:number)=>[number,number,number,T.Color]
function fabric(g:T.Group,nx:number,nz:number,sample:Sample,mat=painted){
  const xyz:number[]=[],rgb:number[]=[],indices:number[]=[]
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const [x,y,z,c]=sample(i/nx,j/nz)
    xyz.push(x,y,z)
    rgb.push(c.r,c.g,c.b)
    if(i===nx||j===nz)continue
    const k=i+j*(nx+1)
    indices.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2)
  }
  const shape=new T.BufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  shape.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  shape.setIndex(indices);shape.computeVertexNormals()
  return part(g,shape,mat,[0,0,0])
}

// The thinnest scratches are deliberately shorter than their parent plank.
function grain(g:T.Group,x:number,top:number,z:number,w:number,d:number,seed:number){
  for(let n=0;n<7;n++){
    const u=sin(seed+n*14.3), v=cos(seed*8.2+n)
    const a=x-w*(.27+.19*u), b=a+w*(.22+.13*v)
    const y=top+.0004, r=z+d*(n-3)*.123
    rod(g,n%3===0?0xbe8552:0x70432a,[a,y,r],[b,y,r+.013*v],.002+.0015*abs(u),.0007)
  }
}

const bench=fixed(g=>{
  for(const s of sides){
    const x=.515*s
    // Splayed trestles are wedged under the plank seat.
    for(const d of sides){
      rod(g,walnut,[x+.05*s,.007,-.08+d*.185],[x,.376,-.08+d*.12],.039,.05)
      rod(g,ash,[x,.44,-.08+d*.12],[x,.461,-.08+d*.12],.016)
    }
    box(g,oak,[x,.355,-.08],[.135,.082,.435])
    rod(g,walnut,[x,.174,-.08],[x*.38,.394,-.08],.023)
  }
  rod(g,oak,[-.55,.175,-.08],[.55,.175,-.08],.034)
  for(let i=0;i<2;i++){
    const z=.041-i*.242
    box(g,i?0x9a6034:0xa26a3f,[0,.426,z],[1.45,.068,.238])
    grain(g,0,.46,z,1.45,.238,3.1+i)
  }
})

function wool(g:T.Group,start:number,end:number,width:number,bottom:number,top:number,linen=false){
  const height=top-bottom
  fabric(g,28,84,(u,v)=>{
    const x=(u-.5)*width,z=start+(end-start)*v
    const hem=min(u,1-u,v,1-v)
    const pressure=smooth(hem,0,linen?.21:.064)
    const wave=.56*sin(29*u+3*v)+.25*cos(74*u-27*v)+.19*sin(41*v)
    const y=bottom+height*(.09+.91*pressure)+min(.008,height*.24)*wave
    const stripe=abs(v-.866)
    const dye=linen?0xe8d2a5:stripe<.022?0x8d412b:stripe<.036?0xe9c79a:stripe<.058?0x4e6764:
      v<.053||v>.968?0x53706a:0xb6a379
    const c=new T.Color(dye).multiplyScalar((.68+.32*pressure)*(1+.09*wave))
    return [x*(1-.045*(1-smooth(min(v,1-v),0,.09))),
      max(.003,y),z+.006*cos(19*u),c]
  })
}

const bed=fixed(g=>{
  // The tick rests on laced side rails. The foot stays open for sitting.
  for(const s of sides){
    const x=.537*s
    box(g,oak,[x,.296,-.965],[.08,.117,2.2])
    for(const z of [-2.037,.106]){
      const h=z<0?.76:.353
      rod(g,walnut,[x,0,z],[x,h,z],.037,.041)
      rod(g,oak,[x,.051,z],[x,.196,z],.045,.031)
      if(z<0)ball(g,oak,[x,h,z],[.053,.064,.053])
      ball(g,iron,[x+.038*s,.291,z],[.009,.014,.014])
    }
    for(let i=0;i<16;i++){
      const z=-1.897+i*.124
      rod(g,flax,[s*.576,.317,z],[s*.481,.361,z+.04],.006)
    }
  }
  box(g,oak,[0,.29,.11],[1.12,.121,.077])
  box(g,walnut,[0,.505,-2.044],[1.08,.324,.061])
  box(g,oak,[0,.695,-2.045],[1.117,.062,.078])
  box(g,0x97856b,[0,.365,-.965],[1.151,.077,2.219])
  wool(g,-2.08,.154,1.175,.394,.46)
  wool(g,-1.986,-1.58,.863,.447,.578,true)
})

const bedroll=fixed(g=>{
  wool(g,-1.036,1.213,.975,.003,.031)
  for(let i=0;i<23;i++){
    const x=(i-11)*.04
    rod(g,flax,[x,.01,1.183],[x+.009*sin(i*1.3),.007,1.224+.006*cos(i)],.004,.002)
  }
})

const crate=fixed(g=>{
  // Split boards, cleats, forged square nails and recessed side handles.
  box(g,walnut,[0,-.155,0],[.477,.027,.341])
  for(const side of sides){
    for(let i=0;i<4;i++){
      box(g,[0x925932,0xac7144,0x965931,0xa7703d][i],[0,-.119+i*.079,.159*side],[.466,.075,.025])
    }
    for(const x of [-.196,.196]){
      box(g,oak,[x,0,.177*side],[.056,.34,.016])
      for(const y of [-.116,.117])ball(g,iron,[x,y,.185*side],[.009,.009,.003])
    }
    for(const y of [-.117,.117]){
      box(g,oak,[.234*side,y,0],[.028,.101,.342])
    }
    for(const z of [-.118,.118]){
      box(g,oak,[.234*side,0,z],[.028,.137,.102])
      rod(g,iron,[.23*side,0,z],[.264*side,0,z*.73],.011)
    }
    rod(g,walnut,[.264*side,0,-.094],[.264*side,0,.094],.016)
    rod(g,0x876041,[.264*side,0,-.059],[.264*side,0,.059],.017)
  }
  box(g,walnut,[0,.137,0],[.449,.012,.327])
  for(let i=0;i<4;i++){
    const z=(i-1.5)*.082
    box(g,i%2?0xae7443:0xa16539,[0,.155,z],[.444,.024,.078])
    grain(g,0,.167,z,.444,.078,i+4)
  }
})

const stick=fixed(g=>{
  // The irregular shaft stays centered through the hand and at ground contact.
  const points:V[]=[[0,-.93,0],[.012,-.711,-.009],[-.008,-.403,.016],
    [.004,-.202,.005],[0,-.106,0],[0,.083,0],[.019,.194,-.008],[.007,.286,.014]]
  for(let i=1;i<points.length;i++)rod(g,i%2?0x805331:0x815835,points[i-1],points[i],.016+i*.001,.017+i*.001)
  rod(g,iron,[0,-.93,0],[.004,-.868,-.002],.014,.021)
  rod(g,hide,[0,-.105,0],[0,.103,0],.024)
  for(let j=0;j<9;j++){
    const y=j*.022-.096
    rod(g,edge,[-.001,y,.001],[.001,y+.005,-.001],.025)
  }
  ball(g,oak,[.007,.284,.014],[.032,.026,.031])
  rod(g,ash,[.002,.147,0],[-.024,.196,.01],.012,.008)
})

const satchel=fixed(g=>{
  for(const s of sides)box(g,hide,[s*.066,-.043,-.023],[.036,.103,.018])
  box(g,hide,[0,-.163,0],[.244,.189,.081])
  box(g,edge,[0,-.112,.031],[.238,.107,.031])
  for(const s of sides){
    ball(g,0x5b3021,[s*.11,-.169,0],[.021,.085,.039])
    for(let i=0;i<6;i++)box(g,flax,[s*(.029+i*.014),-.153,.047],[.007,.002,.002])
  }
  box(g,0x552c1b,[0,-.165,.049],[.036,.108,.012])
  box(g,brass,[0,-.179,.056],[.046,.031,.007])
  box(g,hide,[0,-.179,.06],[.033,.018,.003])
  ball(g,brass,[0,-.135,.055],[.005,.005,.004])
})

// Both walking samples have a soft irregular lip. The surface meets the
// neutral floor just above zero and reaches full depth around the feet.
function bank(u:number,v:number){
  const a=-2*PI*u
  const r=(1.39+.063*sin(5*a)+.046*cos(3*a)+.027*sin(13*a))*v
  const x=cos(a)*r,z=sin(a)*r
  const ripple=.55*sin(5*x+2.2*z)*cos(3*z-x)+.32*cos(11*z+x)+.13*sin(19*x-7*z)
  return {x,z,ripple}
}

const shallows=fixed(g=>{
  fabric(g,60,17,(u,v)=>{
    const {x,z,ripple}=bank(u,v)
    const s=smooth(v,.3,1)
    const c=new T.Color(0x395a59).lerp(new T.Color(0x887452),s).multiplyScalar(.93+.24*ripple)
    return [x,.004+(.01+.004*ripple)*(1-s),z,c]
  })
  for(let i=0;i<27;i++){
    const theta=i*2.399,r=.84+.37*(.5+.5*sin(i*5)),a=.03+.039*(1+sin(i*7.7))
    ball(g,i%2?0x746955:0x526360,[r*cos(theta),.017,r*sin(theta)],[a,.45*a,.64*a],[.18,theta,.09])
  }
  fabric(g,84,35,(u,v)=>{
    const {x,z,ripple}=bank(u,v)
    const edge=smooth(v,.72,1)
    const shimmer=.5+.5*cos(29*z+5*x+3*ripple)
    const c=new T.Color(0x2c827f).lerp(new T.Color(0x91b8a2),edge)
    c.multiplyScalar(.92+.16*ripple+.43*shimmer**6)
    const y=.006+(1-edge)*(.176+.011*ripple+.003*shimmer)
    return [x*.975,y,z*.975,c]
  },water)
  for(const s of sides)for(let i=0;i<9;i++){
    const x=s*(1.1+.058*cos(i*2.4)),z=-.61+.071*sin(i*2.4)
    rod(g,i%2?0x7c833c:0xb29948,[x,.01,z],[x+.127*sin(i),.29+.14*cos(i*1.21),z+.08*sin(2*i)],.014,.002)
  }
})

const snowbank=fixed(g=>{
  fabric(g,88,36,(u,v)=>{
    const {x,z,ripple}=bank(u,v)
    const flank=smooth(abs(x),.15,.72)
    const depth=(.233+.11*flank+.055*ripple)*(1-smooth(v,.76,1))
    const c=new T.Color(0x91aabf).lerp(new T.Color(0xe0ecf4),min(1,depth*2.96))
    return [x,.005+depth,z,c.multiplyScalar(1+.064*ripple)]
  })
  for(let i=0;i<9;i++){
    const x=-1.06+.091*sin(i*1.53),z=-.55+.13*cos(i*2.3)
    rod(g,i%2?0xab8247:0x876331,[x,.014,z],[x+.061*cos(i),.348+.075*sin(i),z-.052],.009,.001)
  }
})

export const foundations:Record<string,Builder>={bench,bed,bedroll,crate,stick,satchel,shallows,snowbank}
