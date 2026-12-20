import * as T from 'three'
import {pose,type Clip,type Pose,type V} from './types'
import {ball,box,fixed,rod,type Builder} from './models'
import {ease,lerp,point,put} from './motion'

const {sin,cos,PI}=Math, tau=2*PI
const category='Flintlock'
const brass=0xc29248,honey=0xe1b368,black=0x292725,iron=0x494849,silver=0x89847b
export const muzzle:V=[0,.087,1.44], trigger:V=[-.018,.017,.317], support:V=[.017,.025,.679], lock:V=[-.038,.076,.42]

// A hand-shaped maple stock. Each section describes lengthwise station,
// toe, comb and half-width. The changing cross section blends the cheek
// piece into the wrist and leaves a narrow bead beneath the iron.
function maple(g:T.Group){
  const shape=[
    [0,-.087,.078,.031],[.046,-.079,.083,.036],[.093,-.065,.085,.036],
    [.169,-.039,.084,.034],[.215,-.023,.081,.032],[.243,-.011,.061,.029],
    [.273,-.006,.058,.027],[.317,-.001,.069,.026],[.364,.001,.081,.031],
    [.478,.005,.084,.033],[.529,.017,.076,.03],[.592,.022,.074,.029],
    [.757,.023,.075,.028],[.85,.024,.074,.027],[1.056,.025,.074,.026],
    [1.211,.026,.072,.025],[1.365,.027,.073,.024]
  ]
  const xyz:number[]=[],rgb:number[]=[],idx:number[]=[]
  const n=12
  for(const [j,[z,lo,hi,w]] of shape.entries()){
    for(let i=0;i<n;i++){
      const a=(i+.5)*tau/n
      const x=Math.sign(cos(a))*Math.abs(cos(a))**.64
      const y=Math.sign(sin(a))*Math.abs(sin(a))**.79
      xyz.push(w*x,(lo+hi+(hi-lo)*y)/2,z)
      const color=new T.Color(y<-.53?0x68331d:y<.45?0x99512b:0xb86c37)
      rgb.push(...color.multiplyScalar(1+.19*cos(j*2.64+.58*y)).toArray())
      const k=j*n+i,l=j*n+(i+1)%n
      if(j)idx.push(k-n,l-n,k,k,l-n,l)
    }
  }
  const end=(shape.length-1)*n
  for(let i=2;i<n;i++)idx.push(0,i,i-1,end,end+i-1,end+i)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(idx);geo.computeVertexNormals()
  g.add(new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true})))
}

const longGun=fixed(g=>{
  maple(g)
  box(g,brass,[0,-.004,.005],[.065,.168,.012])
  box(g,honey,[0,.079,.04],[.025,.009,.084],[-.046,0,0])
  for(const side of [-1,1]){
    const x=side*.035
    // Brass patch box, incised lid and a compass rose on the cheek.
    if(side===-1){
      box(g,brass,[x,-.002,.062],[.004,.052,.102],[-.167,0,0])
      for(const d of [-1,1])box(g,honey,[x-.002,d*.018-.002,.062],[.004,.003,.095],[-.167,0,0])
      ball(g,honey,[x,.008,.125],[.005,.018,.029])
      ball(g,black,[x-.003,.008,.125],[.003,.005,.005])
    }else{
      ball(g,0x884827,[x,.037,.103],[.011,.038,.087])
      for(const tilt of [0,PI/4])box(g,honey,[.046,.042,.124],[.002,.021,.021],[tilt,0,0])
      ball(g,0x783918,[.048,.042,.124],[.002,.004,.004])
    }
    rod(g,0x643519,[x,.057,.048],[side*.033,.06,.202],.003,.002)
    rod(g,0x60331b,[side*.029,.04,.54],[side*.023,.046,1.339],.003,.002)
    for(const z of [.586,.836,1.118,1.317])
      ball(g,honey,[side*(.032-.006*z),.051,z],[.004,.004,.004])
  }
  rod(g,iron,[0,.087,.381],muzzle,.031,.021)
  rod(g,black,[0,.087,1.439],[0,.087,1.441],.015)
  for(const z of [.397,.429,1.416,1.432])rod(g,black,[0,.087,z],[0,.087,z+.004],z<1?.0315:.022)
  box(g,brass,[0,.049,1.348],[.052,.049,.034])
  box(g,honey,[0,.113,1.353],[.006,.016,.02])
  box(g,black,[0,.118,.529],[.036,.011,.02])
  for(const z of [.575,.944,1.293]){
    rod(g,brass,[0,.014,z],[0,.014,z+.049],.015)
    for(const edge of [z,z+.043])rod(g,honey,[0,.014,edge],[0,.014,edge+.006],.016)
  }
  // Curled guard and contrasting engraved side plates.
  const wire=(points:V[],color:number,r:number)=>{
    for(let i=1;i<points.length;i++)rod(g,color,points[i-1],points[i],r)
  }
  wire([[0,-.015,.263],[0,-.003,.321],[0,-.038,.357],[0,-.039,.421],[0,.007,.444],[0,.008,.491]],brass,.007)
  wire([[0,.01,.377],[0,-.018,.385],[0,-.026,.371]],iron,.005)
  ball(g,brass,[.03,.052,.417],[.008,.024,.072])
  ball(g,iron,[-.031,.054,.417],[.011,.028,.079])
  for(const z of [.38,.454])for(const d of [-1,1])ball(g,honey,[d*.04,.056,z],[.004,.007,.007])
  wire([[-.044,.054,.403],[-.046,.092,.383],[-.044,.133,.397]],iron,.012)
  ball(g,black,[-.046,.056,.403],[.006,.012,.012])
  box(g,silver,[-.044,.129,.412],[.024,.012,.053],[-.18,0,0])
  box(g,0x6d6060,[-.043,.119,.428],[.022,.015,.036],[-.18,0,0])
  box(g,iron,[-.044,.107,.409],[.029,.009,.037],[-.18,0,0])
  rod(g,black,[-.044,.129,.397],[-.044,.153,.397],.006,.009)
  ball(g,brass,[-.045,.083,.45],[.023,.011,.022])
  box(g,iron,[-.044,.105,.47],[.026,.062,.012],[-.29,0,0])
})

function flash(g:T.Group){
  for(const [color,r,len] of [[0xff6f1c,.071,.292],[0xffd46a,.061,.33],[0xfff8cf,.045,.213]]){
    const m=new T.MeshBasicMaterial({color})
    const spike=new T.ConeGeometry(r,len,8).rotateX(PI/2).translate(0,0,len*.5)
    const core=new T.Mesh(spike,m)
    core.rotation.x=color===0xffd46a?-.114:.029
    g.add(core)
    for(let i=0;i<4;i++){
      const streak=new T.Mesh(spike,m)
      streak.scale.set(.441,.441,.56)
      streak.rotation.set(sin(i*1.47+len)*.72,cos(i*1.47+len)*.72,0)
      g.add(streak)
    }
  }
  const light=new T.PointLight(0xff8a35,.38,.87,1.23)
  g.add(light)
}

function smoke(g:T.Group){
  // Soft silhouette on a volume rather than a camera-facing sprite.
  const shader=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec3 n; void main(){ n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:[
      'varying vec3 n; void main(){',
      'gl_FragColor=vec4(vec3(.72,.695,.649)*(.87+.22*n.y),.42*pow(max(0.,n.z),1.72));',
      '#include <colorspace_fragment>',
      '}'
    ].join('\n')
  })
  g.add(new T.Mesh(new T.SphereGeometry(1,12,8),shader))
}

export const props:Record<string,Builder>={'long-gun':longGun,'gun-flash':flash,'gun-smoke':smoke}
const low:V=[0,.666,.33],center:V=[0,.937,.343],shotView:V=[0,1.035,.564]
const pocket:V=[-.153,.484,.091]

function grip(p:Pose,butt:V,rot:V){
  put(p,'long-gun',butt,rot,trigger,support)
  put(p,'flint-rod',point(butt,rot,[0,.014,.48]),rot)
  p.target=point(butt,rot,muzzle)
}
function offset(root:V,x:number,y:number,z:number):V{
  return [root[0]+x,root[1]+y,root[2]+z]
}

// Stock movement has two stages. Lift clear of the coat first, then
// pull into the shoulder. Recoil is carried by the torso and knees.
function poseGun(p:Pose,lift:number,mount:number,kick=0,breath=0,drift=0,crouch=false){
  const swing=sin(PI*lift),draw=sin(PI*mount)
  if(crouch){
    p.pelvis=[-.026,.481+.006*breath,-.168]
    p.footL=[.221,.1,.202]
    p.footR=[-.262,.1,-.166]
    p.bootR=[0,-.496,0];p.bootL=[0,.162,0]
    p.kneeL=[.524,.081,.878]
    p.kneeR=[-.712,.111,.793]
  }else{
    p.pelvis=[-.014*lift+.022*mount,.93-.026*lift+.008*mount-.017*kick+.003*breath,
      .014+.038*mount-.062*kick]
    p.footR=[-.173,.1,-.225]
    p.footL=[.151,.1,.228]
    p.bootR=[0,-.416,0];p.bootL=[0,.058,0]
    p.kneeR=[-.323,0,1];p.kneeL=[.082,0,1]
  }
  const braced:V=[(crouch?.448:.238)-.172*kick+.012*breath,-.726+.058*kick+.011*drift,
    .067+.046*kick+.011*drift]
  p.body=lerp([.069+.078*lift+.047*swing+.015*breath,-.209-.226*lift+.023*drift,
    .012-.049*swing+.018*drift],braced,mount)
  p.head=lerp([-.05+.041*lift,.181+.194*lift+.162*drift,-.012-.029*breath],
    [crouch?-.224:-.031,.695-.04*kick,.291-.125*kick],mount)
  p.elbowR=[-.97,-.834+.432*mount,-.536+.381*mount]
  p.elbowL=[.824-.55*mount,-.974,-.29-.22*mount]
  const carry=offset(p.pelvis,-.437+.101*lift,-.137+.351*lift+.014*breath,.176-.122*lift+.043*swing)
  const butt=lerp(carry,point(p.pelvis,p.body,pocket),mount)
  butt[0]-=.029*draw
  butt[2]+=.039*draw
  const rot=lerp([-1.31+1.142*lift+.033*breath,.814-.513*lift+.027*drift,1.057-1.292*lift-.089*swing],
    [.01+.011*breath-.201*kick,.019+.009*drift-.024*kick,-.035-.04*kick],mount)
  rot[0]-=.078*draw
  p.head[0]-=mount*(.072*kick+.01*breath)
  grip(p,butt,rot)
  return {butt,rot}
}

function travel(p:Pose,t:number,sneak:boolean){
  const a=tau*t,shift=sin(a),bob=cos(a*2),lag=sin(a-.49)
  p.body[1]=-.296+.112*shift
  p.head=[sneak?-.283:-.118,.311-.137*shift,-.048*lag]
  p.elbowR=[-1.06,-.987,-.448];p.elbowL=[.741,-1,-.332]
  const butt=offset(p.pelvis,(sneak?-.329:-.438)+.041*lag,(sneak?.165:-.069)+.019*bob,
    (sneak?.134:.201)-.045*shift)
  grip(p,butt,[sneak?-.071+.031*bob:-1.136+.036*bob,(sneak?.626:.913)+.064*lag,(sneak?-.197:.872)+.049*shift])
}

const report=.303, recoilPeak=.408, residual=.382
const sighted=poseGun(pose(),1,1)
const origin=point(sighted.butt,sighted.rot,muzzle)
function discharge(p:Pose,t:number){
  const kick=ease((t-report)/(recoilPeak-report))-(1-residual)*ease((t-recoilPeak)/.533)
  const {butt,rot}=poseGun(p,1,1,kick)
  if(t<.252)return
  if(t<report+.023){
    put(p,'gun-flash',point(butt,rot,lock),[-1.12,-.54,0],undefined,undefined,'pan').scale=[.39,.39,.25]
  }
  if(t<report)return
  const f=(t-report)/.11
  if(f<1){
    const size=.31+.79*sin(PI*(f**.579))
    put(p,'gun-flash',p.target!,rot).scale=[size,size,size]
  }
  // Smoke detaches at the instant of the flash, independent of the kick.
  for(let i=0;i<10;i++){
    const u=(t-report-i*.005)/(.534+.014*i)
    if(u<=0||u>=1)continue
    const s=sin(PI*u),a=i*2.4
    const pos=offset(origin,.18*s*cos(a)-.249*u,.111*s*sin(a)+.282*u,
      .17*(1-(1-u)**6)+.044*i*s)
    const r=(.125+.036*sin(a*2))*s**.656
    put(p,'gun-smoke',pos,[0,0,a],undefined,undefined,'puff'+i).scale=[r,r*1.04,r*1.37]
  }
}

const steps=[{at:0,name:'right-step'},{at:.5,name:'left-step'}]
export const actions:Clip[]=[
  {id:'gun-carry',category,name:'Carry at rest',stance:'stand',duration:4.54,mode:'hold',focus:center,
    sample(p,t){poseGun(p,0,0,0,sin(tau*t),sin(tau*t)+.187*sin(2*tau*t))},breaks:[.28,.744]},
  {id:'gun-walk',category,name:'Walk with long gun',stance:'walk',duration:1.12,mode:'loop',focus:center,
    sample:(p,t)=>travel(p,t,false),events:steps,breaks:[.06,.56]},
  {id:'gun-sneak',category,name:'Crouch walk with long gun',stance:'sneak',duration:1.61,mode:'loop',focus:center,
    sample:(p,t)=>travel(p,t,true),events:steps,breaks:[.075,.575]},
  {id:'gun-raise',category,name:'Raise long gun',stance:'stand',duration:1.328,mode:'once',focus:center,
    entry:'carry',exit:'ready',events:[{at:.21,name:'lift'},{at:.846,name:'ready'}],breaks:[.161,.88],
    sample(p,t){poseGun(p,ease((t-.125)/.725),0,0,-sin(t*PI)*.39,.37*sin(t*tau))}},
  {id:'gun-shoulder',category,name:'Shoulder long gun',stance:'stand',duration:1.042,mode:'once',focus:center,
    entry:'ready',exit:'aim',events:[{at:.767,name:'stock-contact'},{at:.928,name:'settle'}],breaks:[.121,.813],
    sample(p,t){poseGun(p,1,ease((t-.076)/.691),0,-.27*sin(t*PI),-.473*sin(t*tau))}},
  {id:'gun-aim',category,name:'Aim standing',stance:'stand',duration:3.494,mode:'hold',focus:center,
    breaks:[.232,.669],sample(p,t){poseGun(p,1,1,0,.242*sin(tau*t),.481*sin(tau*t)-.037*sin(2*tau*t))}},
  {id:'gun-crouch',category,name:'Aim crouching',stance:'crouch',duration:4.171,mode:'hold',focus:low,
    breaks:[.187,.707],sample(p,t){poseGun(p,1,1,0,.51*sin(tau*t),.622*sin(tau*t+.329),true)}},
  {id:'gun-breathe',category,name:'Aim with slight breathing',stance:'stand',duration:5.015,mode:'loop',focus:center,
    events:[{at:.331,name:'inhale'},{at:.706,name:'exhale'}],breaks:[.408,.798],
    sample(p,t){
      const breath=ease(t/.331)-1.57*ease((t-.396)/.31)+.57*ease((t-.811)/.189)
      poseGun(p,1,1,0,breath,.72*sin(t*tau))
    }},
  {id:'gun-fire',category,name:'Fire and recoil',stance:'stand',duration:1.032,mode:'once',focus:shotView,
    entry:'aim',exit:'recoil',sample:discharge,breaks:[.185,.922],
    events:[{at:.252,name:'pan-flash'},{at:report,name:'muzzle-flash'},{at:recoilPeak,name:'recoil'}]},
  {id:'gun-recover',category,name:'Recover from recoil',stance:'stand',duration:1.267,mode:'once',focus:center,
    entry:'recoil',exit:'aim',events:[{at:.611,name:'realign'},{at:.904,name:'steady'}],breaks:[.187,.921],
    sample(p,t){
      const kick=residual*(1-ease(t/.62))-.086*sin(PI*ease((t-.559)/.441))
      poseGun(p,1,1,kick,.628*sin(t*tau),-.758*sin(PI*t))
    }},
  {id:'gun-lower',category,name:'Lower long gun',stance:'stand',duration:1.769,mode:'once',focus:center,
    entry:'aim',exit:'carry',events:[{at:.133,name:'unshoulder'},{at:.769,name:'lower'}],breaks:[.43,.875],
    sample(p,t){
      poseGun(p,1-ease((t-.34)/.593),1-ease((t-.092)/.343),0,-.72*sin(t*tau),.64*sin(PI*t))
    }}
]
