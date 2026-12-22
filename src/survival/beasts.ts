import * as T from 'three'

type Species='deer'|'hare'
type V=[number,number,number]
type Section=[number,number,number,number?] // length along +Z, breadth, depth, rise
type Dye=number|((u:number,v:number,winter:boolean)=>T.Color)
const {PI,sin,cos,atan2,sqrt,max,min,abs,hypot}=Math
const tau=2*PI,smooth=T.MathUtils.smoothstep,mix=T.MathUtils.lerp
const tint=(n:number)=>new T.Color(n)
const cream=0xffebca,ink=0x271b17,umber=0x653f2b
const lengths=(hare:boolean,fore:boolean)=>hare?(fore?[.069,.063,.046]:[.089,.108,.059])
  :(fore?[.228,.283,.264]:[.269,.317,.264])
const gait=(hare:boolean)=>hare?{walk:.313,run:1.117}:{walk:.904,run:2.542}

// Loft each part in its own bone's frame. The mesh binds before any joints
// are posed, so these local vertices can be shared by an entire herd.
function sculpt(hare:boolean,buck:boolean){
  const xyz:number[]=[],rgb:number[]=[],snow:number[]=[],faces:number[]=[],bones:number[]=[],weights:number[]=[]
  const zAxis=new T.Vector3(0,0,1)
  function loft(bone:number,path:Section[],dye:Dye,n=12,origin:V=[0,0,0],q=new T.Quaternion()){
    const start=xyz.length/3
    for(let j=0;j<path.length;j++)for(let i=0;i<n;i++){
      const a=i*tau/n,u=j/(path.length-1),v=sin(a)
      const [z,w,h,y=0]=path[j]
      const p=new T.Vector3(w*cos(a),y+h*v,z).applyQuaternion(q)
      xyz.push(p.x+origin[0],p.y+origin[1],p.z+origin[2])
      bones.push(bone,0,0,0);weights.push(1,0,0,0)
      const speck=1+.042*sin(a*5+31*u)+.026*cos(a*3-47*u)
      for(const winter of [false,true]){
        const c=typeof dye==='number'?tint(dye):dye(u,v,winter)
        const colors=winter?snow:rgb
        colors.push(c.r*speck,c.g*speck,c.b*speck)
      }
      if(j+1<path.length){
        const a=start+j*n+i,b=start+j*n+(i+1)%n
        faces.push(a,b,a+n,b,b+n,a+n)
      }
    }
  }
  function oval(bone:number,c:V,r:V,dye:Dye,n=10){
    const path:Section[]=[]
    for(let i=0;i<=6;i++){
      const a=PI*i/6
      path.push([-cos(a)*r[2],sin(a)*r[0],sin(a)*r[1]])
    }
    loft(bone,path,dye,n,c)
  }
  function twig(bone:number,a:V,b:V,r:number,end:number,color:number){
    const axis=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    const length=axis.length(),q=new T.Quaternion().setFromUnitVectors(zAxis,axis.normalize())
    loft(bone,[[-r,0,0],[0,r,r],[length,end,end],[length+end,0,0]],color,7,a,q)
  }
  function fur(u:number,v:number,winter:boolean){
    const base=hare?(winter?0xeee6d9:0xad7548):(winter?0x967053:buck?0xa65425:0xbc672e)
    const shade=hare?(winter?0xaaaeb2:0x624938):(winter?0x604638:0x69361d)
    return tint(base).lerp(tint(shade),smooth(v+.055*sin(25*u),.27,1)*.84)
      .lerp(tint(winter?0xfff5e4:cream),smooth(-v+.06*cos(32*u),.49,.81))
  }
  const neck:Dye=(u,v,w)=>fur(u,v,w).lerp(tint(cream),smooth(-v,.59,.9)*smooth(u,.04,.46))
  const face:Dye=(u,v,w)=>fur(u,v,w).lerp(tint(cream),smooth(u,.51,.91)*smooth(-v,-.35,.14))
  if(hare){
    loft(0,[[-.188,0,0],[-.165,.065,.076],[-.124,.086,.1,.009],[-.065,.093,.101,.013],
      [.022,.082,.082],[.093,.068,.073],[.141,.039,.056],[.15,0,0]],fur,16)
    loft(1,[[-.06,0,0],[0,.065,.069],[.045,.056,.061],[.071,.049,.055],[.09,0,0]],neck)
    loft(2,[[-.051,0,0],[-.03,.058,.057],[.008,.069,.071],[.043,.06,.057],
      [.074,.038,.034,-.013],[.092,.021,.022,-.013],[.096,0,0]],face,16)
    oval(2,[0,-.009,.095],[.016,.009,.007],umber)
    oval(5,[0,0,.019],[.047,.04,.055],cream)
  }else{
    loft(0,[[-.447,0,0,.04],[-.423,.081,.116,.037],[-.373,.141,.178,.016],
      [-.298,.172,.204,.011],[-.217,.173,.212],[-.116,.157,.196],[-.004,.166,.213,-.008],
      [.093,.172,.229],[.177,.175,.231],[.274,.165,.214],[.351,.122,.178,.003],
      [.407,.07,.103,.013],[.429,0,0,.031]],fur,22)
    loft(1,[[-.109,0,0],[0,.149,.161],[.12,.137,.139],[.228,.12,.123],
      [.354,.098,.109],[.456,.09,.096],[.509,.082,.085],[.552,0,0]],neck,16)
    loft(2,[[-.097,0,0],[-.069,.076,.084],[-.018,.099,.113],[.042,.099,.117],
      [.092,.088,.099,-.004],[.127,.075,.082,-.019],[.17,.064,.067,-.041],
      [.214,.056,.055,-.055],[.253,.048,.047,-.058],[.271,0,0,-.058]],face,18)
    oval(2,[0,-.046,.251],[.051,.037,.035],ink)
    loft(5,[[-.023,0,0],[.034,.05,.041],[.103,.078,.046],[.165,.067,.042],
      [.222,.042,.024],[.265,0,0]],(u,v,w)=>fur(u,v,w).lerp(tint(cream),smooth(v,-.08,.3)),14)
  }
  for(let i=0;i<2;i++){
    const s=i?1:-1,ear=3+i
    const length=hare?.164:.211,width=hare?.029:.053
    // Ear local +Z is the tip. The pale lining faces forward.
    for(let j=0;j<2;j++){
      const path:Section[]=[]
      for(let k=0;k<=7;k++){
        const f=k/7,r=width*sqrt(sin(f*PI))*(.75+.48*f)
        path.push([length*(j?.135+.691*f:f),r*(j?.65:1),r*(j?.15:.39),j?-.335*r:0])
      }
      loft(ear,path,j?0xdb9e80:(u,v,w)=>fur(u,.12,w).lerp(tint(ink),smooth(u,.69,.93)),10)
    }
    const x=hare?.058:.083,y=hare?.019:.025,z=hare?.029:.079,r=hare?.013:.021
    oval(2,[s*x,y,z],[r*.97,r*1.17,r*1.48],hare?0xbd885e:0xe6af7c)
    oval(2,[s*(x+.004),y,z+.003],[r,r,r*1.29],ink)
    oval(2,[s*(x+.004+r*.77),y+r*.41,z+r*.59],[r*.22,r*.22,r*.22],0xfff4dc,6)
    if(hare)oval(2,[s*.019,-.026,.079],[.023,.018,.019],cream)
    else{
      twig(2,[s*.036,-.078,.255],[s*.051,-.081,.19],.004,.001,umber)
      if(buck){
        const a:V=[s*.078,.128,.023],b:V=[s*.174,.218,-.015]
        const c:V=[s*.269,.244,.1],d:V=[s*.249,.257,.23]
        twig(2,[s*.06,.064,.027],a,.024,.021,umber)
        twig(2,a,b,.022,.018,0xab8154);twig(2,b,c,.018,.016,0xc49f73)
        twig(2,c,d,.016,.011,0xd8b888)
        twig(2,a,[s*.08,.248,.1],.013,.002,0xe3c698)
        twig(2,b,[s*.198,.389,-.013],.015,.002,0xe1c08b)
        twig(2,c,[s*.298,.369,.098],.013,.002,0xedcf9f)
        twig(2,d,[s*.202,.311,.29],.011,.001,0xf0d6ac)
      }
    }
    for(let j=0;j<2;j++){
      const fore=j===1,b=6+4*(i*2+j),[a,h,c]=lengths(hare,fore)
      const r=hare?(fore?.032:.058):(fore?.078:.096)
      const ankle=hare?.014:.026
      const leg:Dye=(u,v,w)=>fur(u,.15+v*.23,w).lerp(tint(hare?cream:0xeac08a),smooth(u,.23,.83))
      loft(b,[[-1.18*r,0,0],[-.54*r,r*.94,r*1.07],[0,r,r*1.29],[a*.44,r*.91,r*1.33],
        [a*.84,r*.66,r*.81],[a,r*.57,r*.63],[a+r*.55,0,0]],(u,v,w)=>fur(u,.41*v,w))
      loft(b+1,[[-r*.54,0,0],[0,r*.565,r*.614],[h*.26,r*.51,r*.66],
        [h*.68,ankle*1.23,ankle*1.39],[h,ankle*1.18,ankle*1.26],[h+ankle,0,0]],leg,10)
      loft(b+2,[[-ankle,0,0],[0,ankle*1.09,ankle*1.17],[c*.37,ankle*.8,ankle*.8],
        [c*.77,ankle*.81,ankle*.87],[c,ankle,ankle],[c+ankle,0,0]],hare?cream:0xc59766,9)
      if(hare)oval(b+3,[0,-.004,fore?.013:.035],[.019,.016,fore?.035:.061],cream)
      else for(const d of [-1,1]){
        oval(b+3,[d*.016,-.018,.019],[.017,.034,.055],0x38271f,8)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(bones,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  // Three enables colour morphs through the position channel. Sharing
  // positions leaves the silhouette unchanged as the animal moults.
  g.morphAttributes.position=[g.attributes.position]
  g.morphAttributes.color=[new T.Float32BufferAttribute(snow,3)]
  g.setIndex(faces);g.computeVertexNormals()
  return g
}

const skins=new Map<string,T.BufferGeometry>()
const pelage=new T.MeshLambertMaterial({vertexColors:true})

// A fixed distance on the support arc keeps the foot planted at any speed.
// The swing overshoots each end slightly before returning to ground speed.
function stride(phase:number,length:number,duty:number){
  if(phase<duty)return length*(duty*.5-phase)
  const u=(phase-duty)/(1-duty)
  return -length*(duty*.5*cos(PI*u)+(1-duty)*sin(tau*u)/tau)
}
function clearance(phase:number,duty:number){
  return phase<duty?0:sin(PI*(phase-duty)/(1-duty))
}

// Plant the hoof, place the hock towards the rear (carpus towards the
// front), then close the two remaining links to the shoulder or hip.
function limb(bones:T.Bone[],index:number,hare:boolean){
  const fore=index%2===1,side=index<2?-1:1
  const [a,h,c]=lengths(hare,fore),d=6+4*index
  const top=bones[d],shin=bones[d+1],lower=bones[d+2],foot=bones[d+3]
  const x=side*(hare?(fore?.033:.061):(fore?.079:.109))
  const anchor=hare?(fore?.084:-.099):(fore?.245:-.251)
  const base=anchor+(hare?(fore?.012:0):(fore?.016:-.028))
  const walkStart=hare?(fore?0:.413)+side*.016:(fore?.193:0)+(side<0?.5:0)
  const runStart=(fore?.052:hare?.414:.477)+(side<0?(hare?.027:.097):0)
  const {walk:walking,run:running}=gait(hare)
  const contact=hare?.174:.186,plant=hare?.353:.627
  const rest=hare?(fore?-.017:.007)+side*.006:side*(fore?-.049:.058)
  return (height:number,pitch:number,distance:number,move:number,run:number,bed:number)=>{
    const walk=(1+distance/walking-walkStart)%1
    const gallop=(1+distance/running-runStart)%1
    const lift=move*clearance(walk,plant),tuck=clearance(gallop,contact)
    // A standing deer rests high on straighter forelegs. Let the shoulder
    // drop as it takes the load of a stride.
    const shoulder=!hare&&fore?.043*(1-move):0
    const hipY=height-sin(pitch)*anchor+shoulder,hipZ=cos(pitch)*anchor
    const z=mix(base+mix(mix(rest,stride(walk,walking,plant),move),stride(gallop,running,contact),run),anchor+(fore?-.062:.065),bed)
    const y=(hare?.02:.052)+mix(lift*(hare?.041:.101),tuck*(hare?.105:.255),run)
    const span=hypot(hipY-y,hipZ-z)
    const reach=max(.0001,min(span,a+h+c-.001))
    const aim=atan2(hipZ-z,hipY-y)
    const soleY=hipY-reach*cos(aim),soleZ=hipZ-reach*sin(aim)
    const limit=Math.acos(max(-1,min(1,(reach*reach+c*c-(a+h-.0001)**2)/(2*reach*c))))
    const fold=fore?.23+run*tuck*.93:hare?1.31-.73*run:.35+run*tuck*.65
    const joint=mix(aim+(fore?1:-1)*min(fold,limit),(fore?1:-1)*1.5,bed)
    const ankleY=soleY+c*cos(joint),ankleZ=soleZ+c*sin(joint)
    const dy=hipY-ankleY,dz=ankleZ-hipZ,r=hypot(dy,dz)
    const upper=atan2(dy,dz)+(fore?1:-1)*Math.acos(max(-1,min(1,(r*r+a*a-h*h)/(2*r*a))))
    const kneeY=hipY-a*sin(upper),kneeZ=hipZ+a*cos(upper)
    top.position.set(x,hipY,hipZ);top.rotation.x=upper
    shin.position.set(x,kneeY,kneeZ);shin.rotation.x=atan2(kneeY-ankleY,ankleZ-kneeZ)
    lower.position.set(x,ankleY,ankleZ);lower.rotation.x=PI/2+joint
    foot.position.set(x,soleY,soleZ)
    foot.rotation.x=mix(.24*lift,(fore?.83:.64)*tuck,run)
  }
}

export function beast(species:Species,buck:boolean){
  const hare=species==='hare',key=hare||!buck?species:'buck'
  let g=skins.get(key)
  if(!g){g=sculpt(hare,buck);skins.set(key,g)}
  const root=new T.Group(),mesh=new T.SkinnedMesh(g,pelage)
  const bones=Array.from({length:22},()=>new T.Bone())
  const [body,neck,head,left,right,tail]=bones
  body.add(neck,tail);neck.add(head);head.add(left,right)
  mesh.add(body,...bones.slice(6))
  mesh.bind(new T.Skeleton(bones))
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,hare?.19:.78,0),hare?.58:1.57)
  mesh.castShadow=mesh.receiveShadow=true
  root.add(mesh)
  const legs=[0,1,2,3].map(i=>limb(bones,i,hare))
  const stride=gait(hare)
  neck.position.set(0,hare?.016:.018,hare?.103:.257)
  head.position.z=hare?.061:.5
  tail.position.set(0,hare?.022:.118,hare?-.171:-.358)
  left.position.set(hare?-.029:-.067,hare?.041:.062,hare?-.004:-.014)
  right.position.copy(left.position);right.position.x*=-1

  function update(time:number,distance:number,speed:number,alert:number,winter:number,drinking=false,bed=0){
    const run=smooth(speed,.86,hare?3.4:4.1),move=smooth(speed,0,.35)
    const t=time*(hare?1.42:1),breath=sin(t*3.18)
    const listen=smooth(cos(.417*t-2.45),.46,.91)
    const sip=drinking?(1-move)*(1-alert)*(1-listen):0
    const attention=max(listen,alert,run)
    const look=max(attention,.69*move,bed*(.73+.08*sin(.86*t)))
    const walk=distance*tau/stride.walk
    const gallop=distance*tau/stride.run
    const bob=hare?.014*(1-cos(walk-1.56)):.012*sin(2*walk)
    const bound=hare?.047*(1-cos(gallop-1.56))-.017:.058*cos(2*gallop+1.45)+.044*cos(gallop+.74)
    const height=(hare?.137:.752-.502*bed)+(hare?.024:.01)*look+mix(bob*move,bound,run)
    const arch=hare?.27*cos(gallop-.59):.158*cos(gallop-1.12)
    const pitch=(hare?.082:.043)*(1-look)+mix(move*(hare?.071*cos(walk-.59):.019*sin(walk)),arch,run)
    body.position.y=height
    body.rotation.x=pitch+.099*sip
    body.scale.x=1+.024*breath
    const nibble=(1-look)*(.019*cos(8.81*t)+.016*sin(4.3*t))*(1-.71*sip)
    const neckTilt=mix(mix(hare?.67:1.149,hare?-.99:-1.08,look),-.413+.106*sin(gallop),run)
    neck.rotation.x=neckTilt-pitch+nibble+.097*sip
    const scan=.52*sin(1.4*t)+.269*sin(2.57*t)
    head.rotation.set(mix(hare?.99:1.022,.16,look)-neckTilt+nibble,
      scan*(.24+.74*attention)*(1-.83*run)*(1-.84*sip),.055*sin(t*3.11))
    const pricked=.46*attention-.17*run
    const sweep=(hare?-1.26:-1.14)-pricked-run*.85-(1-look)*(hare?1.63:1.28)
    const fan=(hare?.209:.72)-.124*attention
    const flick=.49*smooth(sin(2.8*t),.81,.999)*sin(t*16)
    left.rotation.set(sweep+.105*sin(2*t),-fan+flick,0)
    right.rotation.set(sweep+.084*cos(2.8*t)+flick,fan+.079*cos(3*t),0)
    const flag=max(run,alert)
    tail.rotation.set(PI+mix(hare?.53:-.88,1.063,flag)+.137*sin(5*t+gallop),
      .14*sin(3*t)+.29*flick,0)
    for(const leg of legs)leg(height,pitch,distance,move,run,bed)
    mesh.morphTargetInfluences![0]=winter
  }
  update(0,0,0,0,0)
  return {root,update}
}
