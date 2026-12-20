import type {Clip,Pose,V} from './types'
import {ball,box,rod,fixed,type Builder} from './models'
import {clamp,ease,lerp,mix,point,put} from './motion'

const {sin,cos,PI}=Math,tau=PI*2
const category='Workshop'
const oak=0x90572f,cedar=0xb36c32,ash=0xd49349,birch=0xe8b768,end=0xc18a51
const dark=0x58331d,walnut=0x764024,iron=0x424042,pewter=0x8c8b80,brass=0xd0a156
const zero:V=[0,0,0], seated:V=[0,.714,.014], knife:V=[0,.205,0]
const sides=[-1,1]
const top=.84,bench:V=[0,0,.666]

// The bench is built from three boards over pegged aprons. The near edge
// stays clear, leaving the same surface available for several operations.
const workbench=fixed(g=>{
  for(const i of [-1,0,1]){
    const z=i*.239
    box(g,i?oak:0x9d5f32,[0,top-.042,z],[1.744,.084,.236])
    for(const side of sides){
      box(g,end,[side*.872,top-.042,z],[.007,.076,.23])
      rod(g,dark,[side*.684,top-.019,z],[side*.684,top+.001,z],.014)
    }
    for(let k=0;k<4;k++){
      const x=.512*cos(i*2+k*7),d=z-.079+k*.051
      rod(g,k%2?0x813f21:0xb7743e,[x-.18,top,d],[x+.233,top,d+.01],.002,.001)
    }
  }
  for(const side of sides){
    const x=side*.684
    for(const d of sides){
      box(g,walnut,[x,.38,d*.241],[.116,.76,.117])
      box(g,0x55341e,[x,.041,d*.241],[.123,.081,.122])
      for(const h of [.174,.671])rod(g,ash,[x,h,d*.258],[x,h,d*.305],.013)
    }
    box(g,oak,[x,.178,0],[.087,.092,.62])
    box(g,oak,[0,.678,side*.244],[1.507,.145,.091])
    box(g,walnut,[0,.167,side*.21],[1.386,.078,.09])
    rod(g,dark,[side*.82,.678,-.29],[side*.82,.678,-.306],.012)
  }
  // Mortised wooden square, dividers and a few offcuts on the far corner.
  box(g,ash,[.637,top+.013,.147],[.048,.026,.343])
  box(g,dark,[.504,top+.011,.291],[.224,.022,.04])
  for(const x of [.42,.533])rod(g,iron,[x,top+.008,-.073],[.481,top+.008,.174],.003,.011)
  rod(g,brass,[.481,top,.174],[.481,top+.021,.174],.016)
  for(let i=0;i<3;i++)box(g,i===1?end:cedar,[-.642,top+.016+i*.032,.178],[.25,.032,.099],[0,.19*i,0])
})

const trestles=fixed(g=>{
  for(const x of [-.52,.575]){
    box(g,oak,[x,.529,0],[.113,.103,.697])
    for(const side of sides){
      const angle=side*.34
      box(g,walnut,[x,.251,side*.236],[.078,.515,.081],[angle*-1,0,0])
      rod(g,ash,[x-.062,.53,side*.157],[x+.062,.53,side*.157],.013)
    }
    box(g,oak,[x,.212,0],[.095,.061,.56])
  }
  box(g,walnut,[.026,.248,0],[1.21,.083,.084])
  // A slim open kerf allows the saw to pass between the two faces.
  for(const [a,b] of [[-.871,-.243],[-.231,.948]]){
    const x=(a+b)/2
    box(g,ash,[x,.657,0],[b-a,.153,.161])
    for(const side of sides){
      box(g,end,[side<0?a:b,.657,0],[.002,.143,.151])
      for(const h of [.604,.657,.685])rod(g,oak,[a+.035,h,side*.08],[b-.054,h+.009,side*.08],.002,.001)
    }
  }
  box(g,oak,[-.237,.605,0],[.018,.049,.148])
})

const frameSaw=fixed(g=>{
  box(g,pewter,[0,.015,.421],[.006,.029,.842])
  for(let j=0;j<49;j++)box(g,iron,[0,0,.02+j*.0165],[.007,.011,.011],[.64,0,0])
  for(const z of [0,.842]){
    rod(g,walnut,[0,-.024,z],[0,.431,z],.024,.021)
    for(const y of [.014,.142,.324,.389])rod(g,end,[0,y,z],[0,y+.012,z],.028)
    rod(g,brass,[-.028,.017,z],[.028,.017,z],.008)
  }
  box(g,cedar,[0,.236,.421],[.048,.063,.863])
  for(const d of sides)rod(g,0xc9a669,[d*.013,.419,0],[-d*.013,.419,.842],.005)
  box(g,walnut,[0,.363,.426],[.021,.206,.032],[.212,0,0])
})

export const props:Record<string,Builder>={
  'shop-bench':workbench,'shop-trestles':trestles,'shop-saw':frameSaw,
  'shop-twig':fixed(g=>{
    rod(g,walnut,[-.282,0,0],[.066,0,0],.024,.028)
    rod(g,birch,[-.339,.002,0],[-.19,.005,0],.003,.022)
    rod(g,ash,[-.227,.012,0],[-.105,.022,0],.012,.007)
    rod(g,dark,[-.107,-.004,.012],[-.116,.011,.043],.011,.008)
    rod(g,end,[.063,0,0],[.069,0,0],.026)
  }),
  'shop-spoon':fixed(g=>{
    rod(g,end,[-.185,0,0],[.069,0,0],.021,.026)
    ball(g,birch,[-.213,.013,0],[.087,.045,.061])
    ball(g,end,[-.225,.037,0],[.067,.024,.049])
    for(const x of [-.115,-.097,.053])rod(g,cedar,[x,0,0],[x+.006,0,0],.024)
    ball(g,ash,[.059,0,0],[.033,.026,.036])
  }),
  'shop-stone':fixed(g=>{
    box(g,0x4d504c,[0,0,0],[.091,.044,.223])
    box(g,0x7e8884,[0,.019,0],[.089,.012,.22])
    for(const d of sides)box(g,0x9a9a88,[d*.046,.006,0],[.002,.004,.2])
    box(g,0x646e6c,[0,.025,0],[.06,.002,.179])
  }),
  'shop-board':fixed(g=>{
    box(g,ash,[0,.034,0],[.212,.068,.737])
    box(g,birch,[0,.067,0],[.144,.002,.727])
    for(const s of sides){
      box(g,end,[0,.032,s*.367],[.207,.063,.005])
      box(g,dark,[s*.122,.022,.297],[.04,.044,.088])
    }
    box(g,walnut,[0,-.029,.39],[.281,.161,.044])
    box(g,dark,[0,-.099,.332],[.201,.028,.126])
    for(const x of [-.078,.078])rod(g,brass,[x,-.089,.409],[x,-.089,.416],.009)
  }),
  'shop-plane':fixed(g=>{
    box(g,walnut,[0,.046,0],[.092,.092,.322])
    box(g,oak,[0,.073,0],[.096,.038,.311])
    box(g,iron,[0,.085,-.008],[.078,.14,.016],[-.526,0,0])
    box(g,ash,[0,.098,.012],[.064,.095,.032],[-.443,0,0])
    rod(g,dark,[0,.088,.101],[0,.126,.101],.02,.029)
    ball(g,oak,[0,.132,.101],[.036,.026,.036])
    rod(g,dark,[0,.089,-.082],[0,.163,-.127],.021,.019)
    rod(g,dark,[0,.155,-.124],[0,.168,-.088],.022,.018)
    rod(g,brass,[-.05,.063,0],[.05,.063,0],.009)
  }),
  'shop-joint':fixed(g=>{
    box(g,cedar,[0,.041,0],[.791,.082,.153])
    box(g,end,[-.146,.109,0],[.143,.054,.397])
    for(const z of [-.114,.104])box(g,dark,[-.146,.041,z],[.097,.082,.061])
    for(const s of sides)box(g,birch,[s*.396,.041,0],[.006,.076,.14])
    for(const x of [.09,.283])rod(g,walnut,[x,.078,0],[x,.084,0],.013)
  }),
  'shop-hammer':fixed(g=>{
    rod(g,oak,[0,.068,-.329],[0,.068,.027],.024,.018)
    rod(g,walnut,[0,.068,-.328],[0,.068,-.31],.027)
    box(g,iron,[0,.079,0],[.058,.114,.058])
    box(g,pewter,[0,.011,0],[.046,.021,.047])
    box(g,0x353338,[0,.137,0],[.032,.015,.061])
    ball(g,ash,[0,.068,.027],[.016,.015,.005])
  }),
  'shop-nail':fixed(g=>{
    rod(g,iron,[0,-.103,0],[0,-.004,0],.004,.007)
    rod(g,pewter,[0,-.008,0],zero,.015)
  }),
  'shop-shaving':fixed(g=>{
    for(let i=0;i<9;i++){
      const a=i*.574
      box(g,i%2?end:birch,[.015*cos(a),.015*sin(a),i*.002],[.01,.003,.02],[0,0,a+PI/2])
    }
  }),
  'shop-dust':fixed(g=>box(g,birch,zero,[.012,.005,.007]))
}
function pin(contact:V,rot:V,local:V){
  return point(contact,rot,[-local[0],-local[1],-local[2]])
}

function stool(p:Pose){
  put(p,'bench',[0,0,-.26])
  p.elbowR=[-.843,-.823,-.324]
  p.elbowL=[.921,-.767,-.219]
}
function benchWork(p:Pose,t:number,pitch:number,yaw:number){
  put(p,'shop-bench',bench)
  p.pelvis=[.012*sin(t*tau),.911+.005*sin(t*tau),-.025]
  p.body=[pitch,yaw,-.047*sin(t*tau)]
  p.head=[.54-.696*pitch,-yaw*.623,.014*cos(t*tau)]
  p.footL=[.163,.1,.033]
  p.footR=[-.167,.1,-.149]
}

function curl(p:Pose,origin:V,t:number,amount:number,drop=.31){
  if(t<=0||t>=1)return
  const s=sin(t*PI)**.43*amount
  const [x,y,z]=origin
  put(p,'shop-shaving',[x-.136*t,y+.058*sin(PI*t)-drop*t*t,z+.127*t],
    [t*7,t*4,t*2]).scale=[s,s,s]
}

function whittle(p:Pose,t:number){
  stool(p)
  const a=t*tau,cut=ease((t-.167)/.319),lift=sin(PI*ease((t-.486)/.487))
  const reach=cut-ease((t-.61)/.351)
  p.body=[.282+.121*reach,-.091+.076*sin(a),.058*reach]
  p.head=[.427-.089*reach,.026+.095*reach,-.073*cos(a)]
  const wood:V=[.173,.723+.023*cos(a),.272-.039*reach]
  const tilt:V=[.224*sin(a),.391,-.094+.073*reach]
  put(p,'shop-twig',wood,tilt,undefined,zero)
  const target=point(wood,tilt,[-.149-.153*reach,.027-.014*reach,0])
  target[1]+=.101*lift
  const rot:V=[-1.17+.35*lift,.231*reach,.756+.239*reach]
  put(p,'hunting-knife',pin(target,rot,[-.021,.051,0]),rot,knife).hold='whittle'
  p.target=target
  curl(p,point(wood,tilt,[-.269,.022,0]),(t-.393)/.503,.868)
}

function carve(p:Pose,t:number){
  stool(p)
  const a=t*tau,turn=ease((t-.312)/.19)-ease((t-.74)/.26)
  const draw=ease((t-.085)/.176)-ease((t-.26)/.143)+ease((t-.461)/.178)-ease((t-.679)/.248)
  const lift=sin(PI*ease((t-.261)/.198))+.72*sin(PI*ease((t-.639)/.361))
  p.body=[.271+.045*draw,.143-.138*turn,-.032*cos(a)]
  p.head=[.31+.052*draw,-.131+.152*turn,.139*sin(a)]
  const center:V=[.183,.761+.034*turn,.254+.012*cos(a)]
  const tilt:V=[.268-.455*turn,.158+.184*turn,-.264+.144*draw]
  put(p,'shop-spoon',center,tilt,undefined,zero)
  const target=point(center,tilt,[-.265+.079*draw,.056+.074*lift,-.019+.028*turn])
  const rot:V=[-.44-.412*turn,.247*draw,.957-.477*draw]
  put(p,'hunting-knife',target,rot,knife).hold='carve'
  p.target=target
  const elapsed=t<.598?t-.237:t-.598
  curl(p,point(center,tilt,[-.182,.059,0]),elapsed/.356,.624)
}

function honeKnife(p:Pose,t:number){
  stool(p)
  const a=t*tau,wipe=ease((t-.119)/.529)-ease((t-.72)/.28)
  const lift=sin(PI*ease((t-.666)/.334))
  p.body=[.286+.082*wipe,-.079+.123*wipe,.039*sin(a)]
  p.head=[.379-.099*wipe,.077-.117*wipe,.044*sin(a)]
  const stone:V=[.062,.723+.026*cos(a),.303-.035*wipe]
  const angle:V=[-.068,0,0]
  put(p,'shop-stone',stone,angle,undefined,[.032,-.062,-.027])
  const target=point(stone,angle,[0,.026+.089*lift,-.083+.167*wipe])
  const rot:V=[1.332-.166*lift,-.18,1.519+.146*lift]
  put(p,'hunting-knife',pin(target,rot,[-.019,.124-.089*wipe,.003]),rot,knife).hold='hone'
  p.target=target
}

function honeAxe(p:Pose,t:number){
  const a=t*tau,pass=.5-.5*cos(a),s=sin(3*a)
  benchWork(p,t,.468+.052*s,-.149+.117*pass)
  const edge:V=[-.127,top+.046,.609]
  put(p,'axe',edge,[0,0,PI/2],undefined,[0,-.371,-.164])
  const target:V=[edge[0]-.063+.128*pass+.014*cos(3*a),edge[1]+.014+.005*s,edge[2]-.021-.017*s]
  const angle:V=[.31,.106+.145*cos(a),-.038]
  put(p,'shop-stone',pin(target,angle,[0,-.022,.049]),angle,[0,.012,-.031])
  p.target=target
}

function plane(p:Pose,t:number){
  const push=ease((t-.106)/.452),back=ease((t-.637)/.363)
  const effort=push-back,returnLift=sin(PI*back)
  benchWork(p,t,.299+.362*effort,.075-.272*effort)
  p.pelvis[2]+=.098*effort
  p.pelvis[1]-=.038*effort
  const board:V=[-.021,top,.659]
  put(p,'shop-board',board)
  const tool:V=[board[0],top+.068+.071*returnLift,.465+.334*effort]
  put(p,'shop-plane',tool,[.083*returnLift,0,0],[0,.127,-.101],[0,.131,.102])
  p.target=tool
  curl(p,[-.021,top+.2,.696],(t-.395)/.436,1.237,.181)
}

// Three impacts progressively sink one nail. Both the hammer's face and
// the nail head share a contact point through the short driving interval.
const starts=[0,.282,.622,1],depth=[.077,.054,.024,.006]
const upswing=.369,hit=.607
const impacts=['tap','drive','seat'].flatMap((name,i)=>[
  {name:'backswing',at:mix(starts[i],starts[i+1],upswing)},
  {name,at:mix(starts[i],starts[i+1],hit)}
])
function hammer(p:Pose,t:number){
  const stage=t<starts[1]?0:t<starts[2]?1:2
  const u=(t-starts[stage])/(starts[stage+1]-starts[stage])
  const wind=ease(u/upswing),drop=clamp((u-upswing)/(hit-upswing))**1.82
  const drive=ease((u-hit)/.048),back=ease((u-.655)/.345)
  const nail:V=[-.146,top+.136+mix(depth[stage],depth[stage+1],drive),.562]
  const impact=drop-back
  benchWork(p,t,.277-.094*wind*(1-drop)+.176*impact,.113*wind*(1-drop)-.128*impact)
  put(p,'shop-joint',[0,top,.562])
  put(p,'shop-nail',nail)
  const lift=.261+.128*stage
  const start:V=[-.167,1.184,.533]
  const pos=lerp(lerp(lerp(start,[-.248,1.14+lift,.395],wind),nail,drop),start,back)
  pos[2]+=.097*sin(PI*drop)
  pos[1]+=.041*sin(PI*back)
  const pitch=mix(mix(mix(-.19,-.883,wind),0,drop),-.19,back)
  put(p,'shop-hammer',pos,[pitch,0,.087*sin(PI*wind)],[0,.068,-.253])
  p.left=[.169,top+.123,.562]
  p.target=nail
}

function saw(p:Pose,t:number){
  const a=t*tau,stroke=.5-.5*cos(a)
  const power=sin(a)
  p.footL=[.187,.1,.225];p.footR=[-.221,.1,-.209]
  p.pelvis=[.009+.028*power,.851-.054*stroke,.03+.087*stroke]
  p.body=[.573+.284*stroke,-.212+.379*stroke,.077*power]
  p.head=[.029-.149*stroke,-.124-.256*stroke,-.042*power]
  put(p,'shop-trestles',[0,0,.604])
  const heel:V=[-.237,.69-.009*power,.098+.343*stroke]
  put(p,'shop-saw',heel,[0,0,0],[0,.111,0])
  p.elbowR=[-.722,.03,-.931]
  p.left=[.192,.775,.592]
  p.target=[-.237,.69,.604]
  for(let i=0;i<7;i++){
    const u=(t+.061*i)%1,r=sin(PI*u)
    put(p,'shop-dust',[-.237+.084*sin(7*i)*u,.69+.029*r-.617*u*u,.691+.173*u],
      [u*6,i*2,2*u],undefined,undefined,'sawdust'+i).scale=[r,r,r]
  }
}

export const actions:Clip[]=[
  {id:'shop-whittle',name:'Whittle wood with a knife',category,stance:'bench',focus:seated,mode:'loop',duration:1.662,
    sample:whittle,events:[{at:.167,name:'bite'},{at:.486,name:'peel'}],breaks:[.082,.771]},
  {id:'shop-carve',name:'Carve a wooden spoon',category,stance:'bench',focus:seated,mode:'loop',duration:3.659,
    sample:carve,events:[{at:.261,name:'cut'},{at:.4,name:'turn'},{at:.639,name:'scoop'}],breaks:[.357,.881]},
  {id:'shop-knife',name:'Sharpen a blade with a whetstone',category,stance:'bench',focus:seated,mode:'loop',duration:2.157,
    sample:honeKnife,events:[{at:.119,name:'heel'},{at:.648,name:'tip'}],breaks:[.05,.859]},
  {id:'shop-axe',name:'Sharpen an axe',category,stance:'stand',mode:'loop',duration:2.57,
    sample:honeAxe,events:[{at:0,name:'heel'},{at:.5,name:'toe'}],breaks:[.013,.512]},
  {id:'shop-plane',name:'Work at the crafting bench',category,stance:'stand',mode:'loop',duration:1.98,
    sample:plane,events:[{at:.106,name:'plane-bites'},{at:.558,name:'stroke-end'},{at:.637,name:'lift'}],breaks:[.07,.634]},
  {id:'shop-hammer',name:'Hammer a nail',category,stance:'stand',mode:'once',duration:2.406,
    sample:hammer,events:impacts,breaks:[.28,.617,.949]},
  {id:'shop-saw',name:'Saw timber',category,stance:'stand',mode:'loop',duration:1.337,
    sample:saw,events:[{at:0,name:'push'},{at:.5,name:'draw'}],breaks:[.068,.549]}
]
