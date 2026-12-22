import * as T from 'three'

// Broad markings carry the species from the ordinary camera. Each moving
// animal is one indexed surface. The wing roots and bill are independent.
export type Swimmer='loon'|'drake'|'hen'|'beaver'|'trout'|'branch'
type Point=[number,number,number]
type Ring=[number,number,number,number?] // distance along body, breadth, depth, rise
type Paint=number|((u:number,v:number,w:number)=>number)
const {sin,cos,PI}=Math
const charcoal=0x182127,white=0xfff4d5,umber=0x71452a
const axis=new T.Vector3(0,0,1)
const cache=new Map<Swimmer,T.BufferGeometry>()
const coat=new T.MeshLambertMaterial({vertexColors:true})

function sculpt(kind:Swimmer){
  const pos:number[]=[],color:number[]=[],index:number[]=[],joint:number[]=[],weight:number[]=[]
  const c=new T.Color()
  function shell(i:number,points:Ring[],tint:Paint,n=10,offset:Point=[0,0,0],q=new T.Quaternion()){
    const start=pos.length/3
    for(let k=0;k<points.length;k++){
      const [z,w,r,y=0]=points[k]
      for(let j=0;j<n;j++){
        const a=2*PI*j/n
        const p=new T.Vector3(cos(a)*w,y+sin(a)*r,z).applyQuaternion(q)
        pos.push(p.x+offset[0],p.y+offset[1],p.z+offset[2])
        c.set(typeof tint==='number'?tint:tint(k/(points.length-1),sin(a),cos(a)))
        c.multiplyScalar(.95+.09*sin(17*k+29*a))
        color.push(c.r,c.g,c.b)
        joint.push(i,0,0,0)
        weight.push(1,0,0,0)
        if(k===0)continue
        const b=start+(k-1)*n+j,d=start+(k-1)*n+(j+1)%n
        index.push(b,d,b+n,b+n,d,d+n)
      }
    }
  }
  function oval(i:number,x:number,y:number,z:number,w:number,h:number,l:number,tint:Paint,n=8){
    shell(i,[[-l,0,0],[-.72*l,.69*w,.69*h],[0,w,h],[.72*l,.69*w,.69*h],[l,0,0]],tint,n,[x,y,z])
  }
  function beam(i:number,a:Point,b:Point,w:number,h:number,tint:number){
    const v=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),l=v.length()
    shell(i,[[0,0,0],[0,w,w],[l,h,h],[l,0,0]],tint,7,a,new T.Quaternion().setFromUnitVectors(axis,v.normalize()))
  }
  const loon=kind==='loon',drake=kind==='drake'
  if(loon||drake||kind==='hen'){
    const back=loon?0x1a2c34:drake?0x6b6256:0x925d36
    const cap=loon?0x14252c:drake?0x115340:0x89542d
    const chest=loon?white:drake?0x904225:0xe5b876
    // Folded wings, pale flanks and the darker saddle.
    shell(0,[[-.45,0,0,.13],[-.32,.11,.08,.085],[-.18,.16,.134,.054],
      [.04,.181,.171,.04],[.21,.152,.166,.047],[.32,.095,.104,.049],[.356,0,0,.057]],
      (u,v)=>u<.26?back:v>.44?back:u>.72?chest:loon?white:drake?0xe9debf:0xc79653,14)
    // Neck pivots from just forward of the breast. The independent head
    // levels its beak as the neck extends for a call or flight.
    beam(1,[0,0,0],[0,.12,0],.102,.068,chest)
    beam(1,[0,.084,0],[0,.145,0],.083,.075,loon?charcoal:chest)
    beam(1,[0,.132,0],[0,.173,0],.08,.074,drake||loon?white:0xc18346)
    beam(1,[0,.17,0],[0,.24,0],.076,.08,cap)
    oval(2,0,.004,.008,.1,.106,.129,cap,12)
    shell(2,[[.062,.052,.04],[.12,.045,.034],[.19,loon?.023:.047,.018,-.007],
      [loon?.273:.231,loon?0:.024,0,loon?.005:-.012]],loon?0x23333e:drake?0xffb825:0xce7928)
    for(const s of [-1,1]){
      oval(2,s*.092,.026,.054,.012,.017,.017,loon?0xbd4332:charcoal)
      if(loon){
        for(let k=0;k<4;k++)for(let j=0;j<2;j++){
          oval(0,s*(.064+j*.062),.172-j*.044+.011*k,-.205+k*.082-j*.024,.029,.016,.026,white,6)
        }
        for(let k=0;k<3;k++)beam(1,[s*.07,.175,-.048+k*.033],[s*.065,.219,-.043+k*.033],.008,.007,white)
      }else{
        oval(0,s*.119,.124,-.12,.048,.042,.128,0x453b3a)
        oval(0,s*.13,.16,-.16,.031,.011,.053,0x225274)
        if(!drake)oval(2,s*.089,.05,.006,.009,.017,.078,0xf8d898)
        // The swept, tapered hand primaries fan away from the near-white
        // underwing. Local +Z follows the span on both sides.
        const b=s<0?3:4
        shell(b,[[0,.105,.034],[.218,.154,.033,.053],[.362,.126,.019,.051],
          [.49,.061,.012,.034],[.542,0,0,.017]],(u,v)=>v<0?0xd2c29e:u>.63?charcoal:back,8)
        for(let k=0;k<5;k++)oval(b,s*(.012+k*.019),.017,.46-.022*k,.031,.013,.149,charcoal,6)
        oval(b,s*.078,.076,.276,.04,.016,.117,white)
        oval(b,s*.115,.072,.268,.046,.015,.106,0x204670)
      }
    }
  }else if(kind==='beaver'){
    shell(0,[[-.42,0,0],[-.29,.168,.146],[-.18,.21,.185],[.04,.201,.168],[.269,.149,.13],[.309,0,0]],
      (u,v)=>v>.33?0x6f4128:0x482b1f,14)
    oval(1,0,0,.033,.149,.142,.19,0x8c522d,12)
    oval(1,0,-.021,.188,.098,.08,.098,0xad794a)
    oval(1,0,.043,.261,.049,.03,.04,0x39271d)
    for(const s of [-1,1]){
      oval(1,s*.111,.063,.119,.023,.021,.021,charcoal)
      oval(1,s*.115,.106,-.046,.041,.049,.042,0x403024)
      oval(1,s*.114,.11,-.02,.022,.032,.019,0x996445)
    }
    shell(2,[[-.48,0,0],[-.435,.076,.023],[-.31,.098,.031],[-.162,.083,.037],[0,.051,.049]],0x402c23)
    // Willow cutting, held sideways in the front teeth.
    beam(3,[-.45,0,0],[.32,0,.08],.025,.016,0x986033)
    beam(3,[-.21,0,.02],[-.361,.089,.161],.015,.008,0xc7a66c)
    for(let i=0;i<4;i++)oval(3,-.32+i*.034,.095,.137-i*.033,.034,.017,.052,i%2?0x9baf59:0x748837)
  }else if(kind==='trout'){
    shell(0,[[-.21,.021,.038],[-.11,.047,.067],[.024,.055,.085],[.16,.048,.061],[.25,0,0]],
      (_,v)=>v>.21?0x445c45:v<-.23?0xf4da97:0xdc7944)
    shell(1,[[-.105,.005,.079],[-.064,.01,.067],[0,.026,.04]],0x9a5034,8)
    oval(0,0,.074,-.032,.006,.043,.054,0x885332)
    for(const s of [-1,1])oval(0,s*.035,.022,.183,.011,.011,.012,charcoal,6)
  }else{
    beam(0,[.05,0,-.57],[0,0,.48],.042,.027,umber)
    beam(0,[.027,0,-.229],[-.172,.068,.048],.023,.012,0xb59365)
    beam(0,[0,0,.08],[.184,.045,.352],.018,.009,umber)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(color,3))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joint,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

export function swimmer(kind:Swimmer){
  let shape=cache.get(kind)
  if(!shape){shape=sculpt(kind);cache.set(kind,shape)}
  const mesh=new T.SkinnedMesh(shape,coat)
  const joints=Array.from({length:5},()=>new T.Bone())
  const [body,neck,head,left,right]=joints
  mesh.name=kind
  mesh.add(body)
  body.add(neck)
  if(kind==='beaver'){
    body.add(head,right)
    neck.add(left)
  }else{
    neck.add(head)
    body.add(left,right)
  }
  mesh.bind(new T.Skeleton(joints))
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.2,0),1.2)
  mesh.castShadow=mesh.receiveShadow=true
  if(kind==='beaver'){
    neck.position.set(0,.061,.226)
    head.position.set(0,-.04,-.34)
    left.position.set(0,-.024,.28)
  }else if(kind==='trout')neck.position.z=-.21
  else if(kind!=='branch'){
    neck.position.set(0,.106,.208);head.position.y=.223
    left.position.set(-.098,.095,.062);right.position.set(.098,.095,.062)
    mesh.scale.setScalar(kind==='loon'?1.05:kind==='drake'?.827:.75)
  }
  return {mesh,neck,head,left,right}
}
