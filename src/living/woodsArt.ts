import * as T from 'three'

type XYZ=[number,number,number]
// Cross-sections along a part's +Z axis. Each outline has its own
// asymmetrical vertical profile e.g. a fox's belly and narrow waist.
type Ring=[number,number,number,number?]
type Dye=number|((length:number,top:number)=>number)
const {PI,sin,cos,abs,atan2,hypot,min,max,acos}=Math
const half=PI/2,tau=PI*2
const material=new T.MeshLambertMaterial({vertexColors:true})
const ink=0x241f1c,coal=0x38271e,milk=0xffeed1,red=0xdc6525,slate=0x273144

// One draw per animal. Skin only rigid parts. Binds are identity, so
// geometry can be authored around each joint in its local coordinates.
function rig(parent:T.Group,name:string){
  const xyz:number[]=[],rgb:number[]=[],idx:number[]=[],skin:number[]=[],wt:number[]=[]
  const root=new T.Group(),bones:T.Bone[]=[]
  const pigment=new T.Color()
  root.name=name
  function joint(attach?:T.Bone){
    const b=new T.Bone()
    bones.push(b)
    attach?.add(b)
    return b
  }
  function loft(b:T.Bone,rings:Ring[],dye:Dye,at:XYZ=[0,0,0],rx=0,n=9){
    const start=xyz.length/3,k=bones.indexOf(b)
    const [x,y,z]=at,c=cos(rx),s=sin(rx)
    rings.forEach(([l,w,h,shift=0],j)=>{
      for(let i=0;i<n;i++){
        const a=tau*i/n,v=sin(a),r=shift+h*v
        xyz.push(x+w*cos(a),y+c*r-s*l,z+s*r+c*l)
        const col=typeof dye==='number'?dye:dye(j/(rings.length-1),v)
        pigment.setHex(col).multiplyScalar(.99+.065*cos(17*i+j*7))
        rgb.push(pigment.r,pigment.g,pigment.b)
        skin.push(k,0,0,0);wt.push(1,0,0,0)
        if(j+1<rings.length){
          const f=start+j*n+i,g=start+j*n+(i+1)%n
          idx.push(f,g,f+n,g,g+n,f+n)
        }
      }
    })
  }
  function oval(b:T.Bone,at:XYZ,w:number,h:number,l:number,dye:Dye,rx=0){
    loft(b,[[-l,0,0],[-l*.72,w*.7,h*.7],[0,w,h],[l*.72,w*.7,h*.7],[l,0,0]],dye,at,rx,8)
  }
  function bind(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(skin,4))
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(wt,4))
    g.setIndex(idx);g.computeVertexNormals()
    const mesh=new T.SkinnedMesh(g,material)
    for(const b of bones)if(!b.parent)mesh.add(b)
    mesh.bind(new T.Skeleton(bones,bones.map(()=>new T.Matrix4())),new T.Matrix4())
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.27,0),1.3)
    mesh.castShadow=mesh.receiveShadow=true
    root.add(mesh)
    root.visible=false
    parent.add(root)
    return root
  }
  return {joint,loft,oval,bind}
}

export function runner(parent:T.Group,fox:boolean){
  const {joint,loft,oval,bind}=rig(parent,fox?'Red fox':'Red squirrel')
  const body=joint(),neck=joint(body),head=joint(neck),tail=joint(body)
  const fur:Dye=(_,v)=>v<-.58?milk:v>.66?(fox?0x9d3b19:0x77391e):fox?red:0xba5522
  const face:Dye=(u,v)=>v<-.43||u>.5&&v<0?milk:fox?0xdb692b:0xad5422
  if(fox){
    loft(body,[[-.342,0,0],[-.31,.081,.103],[-.22,.11,.139],[-.102,.086,.104,.005],
      [.003,.081,.109],[.16,.102,.141,-.013],[.24,.09,.124],[.29,.047,.081],[.297,0,0]],fur)
    loft(neck,[[-.1,0,0],[0,.101,.126],[.055,.1,.141],[.127,.083,.094],[.211,0,0]],fur)
    loft(head,[[-.097,0,0],[-.058,.092,.09],[.012,.097,.092],[.079,.065,.06],
      [.132,.034,.035,-.015],[.194,.024,.026,-.02],[.211,0,0,-.02]],face)
    oval(head,[0,-.013,.199],.028,.019,.019,ink)
    // Dark saddle along the first half of the brush, pale tip on the move.
    loft(tail,[[-.06,0,0],[.03,.053,.059],[.15,.076,.09],[.292,.093,.104,-.028],
      [.411,.081,.098,-.05],[.49,.066,.076,-.075],[.58,.044,.052,-.086],[.68,0,0,-.08]],
      (u,v)=>u>.7?milk:v<-.36&&u<.6?0x763522:v>.1?0xc14d16:0xb13910)
  }else{
    loft(body,[[-.167,0,0],[-.113,.072,.088,.012],[-.038,.078,.083,.023],[.036,.06,.067],
      [.12,.052,.054],[.153,0,0]],fur)
    oval(neck,[0,0,.026],.056,.055,.061,fur)
    loft(head,[[-.063,0,0],[-.028,.057,.068],[.02,.062,.066],[.067,.039,.044,-.011],
      [.09,.027,.023,-.015],[.108,0,0,-.018]],face)
    oval(head,[0,-.013,.095],.011,.008,.01,ink)
    // A curled plume above the back at rest. The tail stretches out
    // behind when bounding and curves outward away from the climbing trunk.
    loft(tail,[[-.034,0,0],[0,.027,.036],[.062,.045,.055],[.158,.069,.076,-.013],
      [.237,.073,.078,-.047],[.308,.064,.07,-.11],[.322,.046,.063,-.185],[.312,0,0,-.248]],
      (u,v)=>u>.77?0xebbb82:v<-.64?0x863c1d:0xc26727)
  }
  for(const s of [-1,1]){
    const x=s*(fox?.073:.054),y=fox?.013:.009,z=fox?.064:.034
    oval(head,[x,y,z],.014,.015,.017,ink)
    oval(head,[x+s*.0115,y+.006,z+.004],.003,.004,.004,milk)
    const ear=fox?.131:.059
    loft(head,[[0,0,0],[.21*ear,.36*ear,.22*ear],[.59*ear,.273*ear,.139*ear],
      [ear,0,0]],(u,v)=>v<-.38?0xefaa72:fox?ink:0x82381b,
      [s*(fox?.061:.039),fox?.042:.038,fox?-.035:-.016],-1.79)
  }
  const legs:((phase:number,move:number,h:number,pitch:number)=>void)[]=[]
  for(const fore of [false,true])for(const s of [-1,1]){
    const thick=fox?(fore?.047:.065):(fore?.022:.041)
    const anchor=fox?(fore?.199:-.203):(fore?.088:-.086)
    const side=s*(fox?.071:.048)
    const l=fox?.188:(fore?.063:.088),r=fox?.19:(fore?.065:.067)
    const thigh=joint(),shin=joint(),paw=joint()
    loft(thigh,[[-thick*1.46,0,0],[0,thick,thick*1.42],[.48*l,.79*thick,thick],
      [l,.51*thick,.52*thick],[l+.42*thick,0,0]],fox?red:0xab4e20)
    const w=fox?.021:.011
    loft(shin,[[-w,0,0],[0,thick*.53,thick*.57],[.44*r,w*1.13,w*1.2],[r,w,w],[r+w,0,0]],
      (u)=>u>.35?coal:fox?red:0x983d15)
    oval(paw,[0,0,w],w*1.16,w,w*1.91,fox?coal:0xb9663a)
    const duty=fox?.46:.26
    legs.push((phase:number,move:number,h:number,pitch:number)=>{
      const t=(phase+(fore?.5:0)+(s>0?(fox?.5:.032):0))%1
      const u=max(0,(t-duty)/(1-duty))
      const lift=sin(PI*u)*move
      const length=fox?.825:.508
      const stretch=t<duty?duty*.5-t:-.5*duty*cos(PI*u)-(1-duty)*sin(tau*u)/tau
      const z=anchor+stretch*length*move+(1-move)*s*(fox?.026:.008)
      const y=w+lift*(fox?.118:.055)
      const hipZ=anchor*cos(pitch),hipY=h-anchor*sin(pitch)
      const dy=hipY-y,dz=z-hipZ,reach=max(.001,min(l+r-.0001,hypot(dy,dz)))
      const angle=atan2(dy,dz)+(fore?1:-1)*acos(min(1,max(-1,(l*l+reach*reach-r*r)/(2*l*reach))))
      const ky=hipY-l*sin(angle),kz=hipZ+l*cos(angle)
      thigh.position.set(side,hipY,hipZ);thigh.rotation.x=angle
      shin.position.set(side,ky,kz);shin.rotation.x=atan2(ky-y,z-kz)
      paw.position.set(side,y,z);paw.rotation.x=lift*.36
    })
  }
  const root=bind()
  neck.position.set(0,fox?.027:.009,fox?.218:.099)
  head.position.z=fox?.157:.065
  tail.position.set(0,fox?.04:.019,fox?-.28:-.133)
  function pose(t:number,distance:number,move:number,sniff:number,alert:number){
    const phase=distance/(fox?.825:.508)%1,wave=cos(phase*tau*2)
    const pitch=(fox?-.056:-.13)+move*wave*(fox?.068:.14)+sniff*.085
    const h=(fox?.34:.107)+.004*sin(t*5.7)-move*wave*(fox?.024:.018)
    body.position.y=h;body.rotation.x=pitch
    neck.rotation.x=(fox?-.54:-.37)+sniff*(fox?1.66:1.09)-alert*.21
    head.rotation.set(-.88*neck.rotation.x+sniff*(fox?1.04:.48),sin(t*2.74)*.16,0)
    tail.rotation.set(fox?PI-.44+move*.29+.075*sin(t*5):
      PI+.9-move*.94+.11*sin(t*9),.21*sin(t*4.2),0)
    for(const leg of legs)leg(phase,move,h,pitch)
  }
  return {root,pose}
}

export function bird(parent:T.Group,pecker:boolean){
  const {joint,loft,oval,bind}=rig(parent,pecker?'Pileated woodpecker':'Crow')
  const body=joint(),head=joint(body),tail=joint(body)
  const dark=0x171820,tip=0x4e5565,crest=0xee3521
  loft(body,[[-.193,0,0],[-.108,.064,.066],[.006,.089,.101],[.081,.074,.095],
    [.149,.048,.049],[.189,0,0]],(_,v)=>v<.08?dark:slate)
  loft(tail,[[-.018,0,0],[.019,.045,.023],[.128,.056,.015],[.186,.046,.009],[.198,0,0]],dark)
  oval(head,[0,0,0],.064,.068,.081,pecker?dark:0x1c222d)
  loft(head,[[.034,0,0],[.061,.033,.025],[.12,.021,.017,-.002],[.168,0,0,pecker?.003:-.015]],
    pecker?0xb19772:0x191a22)
  if(pecker)loft(head,[[0,0,0],[.054,.053,.041],[.131,.035,.019],[.181,0,0]],crest,[0,.019,.066],-2.58)
  const wings:T.Bone[]=[],feet:T.Bone[]=[]
  const roll=new T.Quaternion(),along=new T.Vector3(0,0,1)
  for(const s of [-1,1]){
    oval(head,[s*.054,.012,.037],.009,.013,.012,0x030204)
    oval(head,[s*.062,.016,.037],.003,.004,.005,milk)
    if(pecker){
      oval(head,[s*.054,-.021,-.004],.011,.016,.085,milk,-.148)
      oval(body,[s*.068,-.018,.073],.012,.014,.107,milk,-.112)
    }
    const foot=joint()
    // Narrow charcoal tarsi and two forward toes.
    loft(foot,[[0,0,0],[.041,.016,.02],[.091,.011,.011],[.148,.011,.013],[.158,0,0]],dark,
      [0,0,0],pecker?.14:1.66,6)
    oval(foot,[0,pecker?-.024:-.145,pecker?.149:.004],.018,.012,.044,coal)
    feet.push(foot)
    const wing=joint(body)
    wings.push(wing)
    oval(wing,[0,0,.125],.034,.076,.166,slate)
    // Broken primary tips fan across the trailing edge in flight.
    for(let j=0;j<6;j++){
      const l=.44-.029*j
      loft(wing,[[0,0,0],[.094,.018,.029],[l*.73,.012,.03],[l,.007,.013],[l+.02,0,0]],
        j%2?0x1f2432:dark,[0,.041-.018*j,.057],.12*j-.061,6)
    }
    if(pecker)oval(wing,[s*.029,-.012,.157],.006,.018,.101,milk,.14)
  }
  const root=bind()
  tail.position.set(0,.028,-.122)
  head.position.set(0,.044,.165)
  function pose(t:number,open:number,peck:number,look:number){
    // A planted bird pivots on its feet. The nape approaches the bark
    // slightly ahead of the bill. Keep the head level during flight.
    const angle=(pecker?-1.069+.245*peck:-.31+peck*.74)*(1-open)-.08*open
    body.position.set(0,pecker?0:.192-.04*peck,pecker?-.242:0)
    body.rotation.x=angle
    const pitch=pecker?-.33+peck*.405:peck*.74
    head.rotation.set(pitch*(1-open)-angle,look,0)
    tail.rotation.x=PI-(pecker?1.07:.08)*(1-open)-.12*open
    for(let i=0;i<2;i++){
      const wing=wings[i],side=i===1?1:-1
      wing.position.set(.069*side,.019,.086)
      wing.rotation.order='ZYX'
      wing.scale.set(1,.49+.51*open,.64+.36*open)
      wing.rotation.set(.037,side*(PI-.061-open*1.423),side*open*sin(t*31)*.95)
      wing.quaternion.multiply(roll.setFromAxisAngle(along,side*open*half))
      const foot=feet[i]
      foot.scale.y=1-.5*open
      foot.scale.z=1-.8*open
      foot.rotation.x=(pecker?2.42:.75)*open
      foot.position.set(.037*side,pecker?0:.16,pecker?-.156:0)
    }
  }
  return {root,pose}
}
