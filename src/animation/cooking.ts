import * as T from 'three'
import type {Clip,Pose,V} from './types'
import {fixed,ball,box,rod,type Builder} from './models'
import {camp} from './warmth'
import {clamp,ease,keys,lerp,point,put} from './motion'

const {sin,cos,PI}=Math,tau=PI*2
const oak=0x926038,ash=0xc18e53,bark=0x583729,iron=0x302d2a,steel=0x9baca6
const zero:V=[0,0,0]
export const props:Record<string,Builder>={}
export const actions:Clip[]=[]

// Open vessels, with a turned lip and a continuous inside surface.
function turn(g:T.Group,color:number,profile:[number,number][]){
  const geom=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),28)
  const m=new T.MeshLambertMaterial({color})
  g.add(new T.Mesh(geom,m))
  m.dispose()
}
function rim(g:T.Group,color:number,y:number,r:number,thickness:number){
  turn(g,color,[[r-thickness,y-thickness],[r,y-thickness],[r+thickness,y],
    [r,y+thickness],[r-thickness,y+thickness],[r-thickness,y-thickness]])
}
function sprig(g:T.Group,p:V,a:number,s:number,c:number){
  const tip:V=[p[0]+s*sin(a),p[1]+.56*s,p[2]+s*cos(a)]
  rod(g,0x5e6a30,p,tip,s*.046,s*.019)
  for(let i=-1;i<=1;i++){
    const b=a+.8*i,m=lerp(p,tip,i===0?.95:.61)
    const leaf=ball(g,c,point(m,[0,b,0],[0,s*.16,s*.25]),[.21*s,.055*s,.46*s])
    leaf.rotation.set(-.47+.29*sin(a+i),b,.43*i,'YXZ')
  }
}
function rootChunk(g:T.Group,p:V,r:number){
  rod(g,0xd46b22,[p[0],p[1]-.013,p[2]],[p[0],p[1]+.013,p[2]],r,r*.93)
  rod(g,0xf0ac47,[p[0],p[1]+.012,p[2]],[p[0],p[1]+.014,p[2]],r*.58)
}
props.cookPot=fixed(g=>{
  // Three forged legs take the load just outside the fire ring.
  for(let i=0;i<3;i++){
    const a=i*tau/3+.32
    const at=(r:number,h:number):V=>[r*cos(a),h,r*sin(a)]
    rod(g,iron,at(.319,.006),at(.16,.401),.014,.02)
    ball(g,iron,at(.32,.013),[.031,.013,.023])
  }
  turn(g,iron,[[0,.325],[.107,.33],[.172,.364],[.204,.423],[.216,.487],
    [.207,.554],[.217,.588],[.198,.585],[.189,.386],[0,.346]])
  rim(g,0x474341,.59,.208,.012)
  rim(g,0x474441,.548,.207,.004)
  for(const side of [-1,1]){
    for(const z of [-.052,.052]){
      rod(g,iron,[.194*side,.53,z],[.264*side,.58,z],.013)
      ball(g,0x71665b,[.203*side,.526,z],[.012,.018,.018])
    }
    rod(g,iron,[.264*side,.58,-.052],[.264*side,.58,.052],.014)
  }
  rod(g,0x97501e,[0,.511,0],[0,.56,0],.194,.201)
})
props.cookStew=fixed(g=>{
  for(let i=0;i<18;i++){
    const r=.034+(i%6)*.024
    const p:V=[r*cos(i*2.4),.555,r*sin(i*2.4)]
    if(i%3===0)rootChunk(g,p,.021)
    else if(i%3===1)ball(g,0xd7bd76,p,[.028,.017,.023])
    else ball(g,0x657728,p,[.027,.008,.012],[0,i,0])
  }
})
props.cookSpoon=fixed(g=>{
  ball(g,oak,[0,0,0],[.041,.066,.019])
  rod(g,ash,[0,.026,0],[0,.438,0],.016,.012)
  rod(g,oak,[0,.24,0],[0,.407,0],.015,.017)
  ball(g,ash,[0,.444,0],[.019,.024,.014])
})
props.cookBowl=fixed(g=>{
  turn(g,ash,[[0,0],[.069,.001],[.108,.025],[.145,.082],[.145,.111],[.129,.111],[.116,.07],[.08,.032],[0,.021]])
  rim(g,bark,.092,.145,.004)
  rod(g,oak,[-.24,.063,0],[-.102,.063,0],.023,.026)
})
props.cookPiece=fixed(g=>rootChunk(g,zero,.033))

const fire:V=[-.092,0,.775]
function cauldron(p:Pose,t:number,swirl:number){
  camp(p,t,fire[0],fire[2])
  put(p,'cookPot',fire)
  put(p,'cookStew',fire,[0,swirl,0])
  p.target=[fire[0],.56,fire[2]]
  p.pelvis[0]-=.026
  p.left=[.304,.679+.004*sin(t*tau),.313]
  p.head=[.318+.028*cos(t*tau),-.12,.023]
}
actions.push({
  id:'cook-stir',name:'Stir the stew',category:'Cooking',stance:'kneel',duration:3.85,focus:[0,.65,.36],
  events:[{at:.26,name:'draw spoon'},{at:.79,name:'scrape rim'}],breaks:[.49,.98],
  sample(p,t){
    const u=t*tau,a=u*2-.31*sin(u*2)+.22*sin(u)
    cauldron(p,t,-u)
    const depth=.51+.026*cos(a)-.011*sin(u)
    const spoon:V=[fire[0]+.117*cos(a),depth,fire[2]+.105*sin(a)]
    // Keep the paddle submerged while tracing an uneven circle on the base.
    put(p,'cookSpoon',spoon,[-.59-.12*sin(a),.15*sin(a),.22+.14*cos(a)],[0,.348,0])
    p.body=[.451+.109*sin(a-.22),.084+.077*cos(a),.042-.034*cos(a)]
    p.head[1]+=.082*cos(a)
    p.target=spoon
  }
},{
  id:'cook-add',name:'Add sliced roots',category:'Cooking',stance:'kneel',duration:3.3,mode:'once',focus:[0,.65,.36],
  events:[{at:.31,name:'tip bowl'},{at:.52,name:'first splash'},{at:.69,name:'last splash'}],breaks:[.1,.75],
  sample(p,t){
    cauldron(p,t,.08*sin(t*tau))
    const reach=ease((t-.07)/.28)-ease((t-.68)/.31)
    const tilt=ease((t-.28)/.29)-ease((t-.65)/.22)
    p.body=[.338+.215*reach,.079+.16*reach,.039]
    p.head[1]-=.25*(1-reach)
    const bowl:V=[-.32+.148*reach,.734+.083*reach+.02*sin(t*tau*2),.365+.23*reach]
    const rot:V=[.05+tilt*1.37,0,.055*sin(t*tau)]
    put(p,'cookBowl',bowl,rot,[-.188,.063,0])
    for(let i=0;i<7;i++){
      const drop=.52+i*.17/6,progress=(t-drop+.135)/.135
      const seed:V=[.065*cos(2.4*i),.075+.009*(i%3),.061*sin(i*2.4)]
      const lip:V=[seed[0],.119,.134]
      const pos=point(bowl,rot,lerp(seed,lip,ease((progress+.64)/.64)))
      const dest:V=[fire[0]+seed[0],.556,fire[2]+seed[2]*1.9]
      if(progress>0){
        const k=Math.min(1,progress)
        pos[0]+=(dest[0]-pos[0])*k
        pos[1]+=(dest[1]-pos[1])*k*k
        pos[2]+=(dest[2]-pos[2])*k
      }
      if(progress>1)pos[1]-=.023*sin(Math.min(PI,(progress-1)*5))
      put(p,'cookPiece',pos,[.32*sin(i),i,0],undefined,undefined,'root'+i)
    }
  }
})

props.cookForks=fixed(g=>{
  for(const z of [-.292,.292]){
    rod(g,bark,[.04,.004,z],[0,.472,z],.023,.018)
    for(const s of [-1,1])rod(g,oak,[0,.432,z],[.061*s,.559,z],.016,.011)
  }
})
props.cookSpit=fixed(g=>{
  rod(g,iron,[0,0,-.438],[0,0,.38],.011,.008)
  rod(g,iron,[0,0,-.438],[.084,0,-.438],.011)
  rod(g,ash,[.084,0,-.434],[.084,0,-.544],.022)
  for(let i=0;i<3;i++){
    const z=(i-1)*.102
    ball(g,[0x943a1c,0xa5512c,0x73321e][i],[.011*i,0,z],[.09,.097,.087],[0,.16*i,.41*i])
    for(const side of [-1,1]){
      ball(g,0xcf8650,[.066*side,.021,z],[.03,.045,.054])
      for(let n=0;n<2;n++)rod(g,0x502818,[.09*side,.034,z+n*.032],[.09*side,-.03,z+.022+n*.032],.006)
    }
  }
  for(const z of [-.17,.17])rod(g,iron,[0,-.114,z],[0,.114,z],.006)
})
actions.push({
  id:'cook-roast',name:'Turn meat over the fire',category:'Cooking',stance:'kneel',duration:4.1,
  focus:[0,.65,.37],events:[{at:.336,name:'quarter turn'},{at:.64,name:'check roast'}],breaks:[.35,.71,.99],
  sample(p,t){
    const a=t*tau-.62*sin(t*tau)-.185*sin(t*tau*3)
    camp(p,t,-.12,.86)
    p.target=[-.12,.504,.86]
    put(p,'cookForks',[-.12,0,.86])
    put(p,'cookSpit',p.target,[0,0,a],[.084,0,-.486])
    p.body=[.45-.076*sin(a),.04+.093*cos(a),.042+.018*cos(a)]
    p.head=[.3+.086*sin(a),-.167+.04*cos(a),-.044*cos(a)]
    p.left=[.286,.69,.34]
  }
})

// A compact trestle put together with pegged rails. The maple board's top
// defines every slice, so the blade and the cut roots share one surface.
const board=.851
props.cookTable=fixed(g=>{
  for(const side of [-1,1]){
    for(const z of [-.183,.183])rod(g,bark,[side*.437,.005,z*1.25],[side*.365,.795,z],.027,.049)
    box(g,oak,[side*.365,.745,0],[.093,.086,.542])
    rod(g,ash,[side*.365,.743,-.266],[side*.365,.742,-.28],.013)
    box(g,bark,[side*.407,.325,0],[.072,.063,.462])
    rod(g,oak,[side*.42,.328,0],[side*.079,.78,0],.022)
  }
  for(let i=-1;i<=1;i++){
    box(g,i?0x95603e:oak,[0,.785,i*.184],[1.012,.05,.181])
    for(let j=0;j<4;j++){
      const x=sin(i+j)*.35,z=i*.184+.036*(j-1.5)
      rod(g,bark,[x-.09,.811,z],[x+.13,.811,z+.006],.001,.002)
    }
  }
  box(g,ash,[0,board-.021,-.027],[.505,.042,.32])
  box(g,0x9a6f39,[-.247,.837,-.027],[.012,.032,.318])
  for(let j=0;j<5;j++)sprig(g,[.36,.829,(j-3)*.046],.56*j,.09,0x637631)
  ball(g,0xc69449,[-.397,.876,.077],[.065,.067,.069])
  rod(g,0xb88945,[-.397,.928,.077],[-.391,.974,.078],.018,.003)
})
props.cookBlade=fixed(g=>{
  // Broad bladed knife, riveted through the handle.
  box(g,steel,[0,.034,.009],[.012,.065,.18],[-.023,0,0])
  box(g,0xd5dedd,[0,.007,.008],[.008,.012,.17])
  rod(g,iron,[0,.052,-.075],[0,.052,-.124],.019)
  rod(g,oak,[0,.052,-.099],[0,.052,-.242],.019,.024)
  for(const z of [-.114,-.22])rod(g,0xeac086,[-.023,.052,z],[.023,.052,z],.005)
})
props.cookRoot=fixed(g=>{
  rod(g,0xdb7229,[-.021,0,0],[.021,0,0],.04,.041)
  for(const side of [-1,1])rod(g,0xf5a23e,[side*.02,0,0],[side*.022,0,0],.031)
})
props.cookCrown=fixed(g=>{
  rod(g,0xd67229,[0,0,0],[.12,0,0],.041,.046)
  for(let i=-1;i<2;i++)sprig(g,[.115,0,0],1.58+i*.5,.072,0x647539)
})
actions.push({
  id:'cook-cut',name:'Slice a root vegetable',category:'Cooking',stance:'stand',duration:3.57,mode:'once',
  focus:[0,.945,.29],events:[{at:.26,name:'cut'},{at:.51,name:'cut'},{at:.76,name:'cut'}],breaks:[.3,.55,.81],
  sample(p,t){
    const z=.539,cut=.26
    put(p,'cookTable',[0,0,z+.029])
    put(p,'cookCrown',[.01,board+.043,z])
    let force=0,x=-.119
    for(let i=0;i<3;i++){
      const elapsed=t-cut-i*.25
      const impact=ease((elapsed+.128)/.128)-ease((elapsed-.025)/.1)
      const separate=ease((elapsed-.009)/.09)
      const r=separate*(1.05-i*.18)
      put(p,'cookRoot',[-.096+i*.042-.071*r,board+.041+.012*sin(PI*separate),z+.07*r],
        [0,-r*.39,0],undefined,undefined,'slice'+i)
      force+=impact
      x+=.042*ease((elapsed+.19)/.117)
    }
    p.body=[.297+force*.091,.037+.07*t,.027*force]
    p.head=[.42+.029*sin(t*tau*4),x*.6,-.076]
    p.left=[.097,board+.109,z-.01]
    p.target=[x,board,z]
    const lift=1-force
    const settle=ease((t-.79)/.21)
    put(p,'cookBlade',[x-.146*settle,board+.152*lift+.026*settle,z-.045*lift],
      [-.16*lift,-.12*lift,.08*lift],[0,.052,-.168])
  }
})

props.forageBasket=fixed(g=>{
  turn(g,0xac7640,[[0,0],[.107,.004],[.157,.18],[.143,.18],[.098,.019],[0,.017]])
  for(let i=0;i<9;i++)rim(g,i%2?0xb68042:0xc99754,.016+i*.02,.11+i*.0055,.006)
  for(let i=0;i<16;i++){
    const a=i*tau/16
    rod(g,i%2?ash:oak,[.107*cos(a),.003,.107*sin(a)],[.156*cos(a),.18,.156*sin(a)],.006)
  }
  rim(g,0x744c2b,.181,.156,.01)
  for(const side of [-1,1])rod(g,oak,[.151*side,.125,0],[.192*side,.19,0],.015)
})
function berry(g:T.Group,p:V){
  for(let i=0;i<5;i++){
    const m=point(p,[0,i*2.4,0],[.029,.009*i,0])
    ball(g,i%3?0xa32e22:0xc84323,m,[.022,.026,.023])
    ball(g,bark,[m[0],m[1]+.023,m[2]],[.007,.005,.007])
  }
}
props.forageBerries=fixed(g=>berry(g,zero))
props.forageBramble=fixed(g=>{
  for(let i=0;i<8;i++){
    sprig(g,[0,.018,0],i*2.4,.154,0x698440)
    const a=2.4*i,u=.25+.07*cos(i),h=.42+.19*sin(i)
    const q:V=[u*cos(a),h,u*sin(a)]
    rod(g,bark,[0,.003,0],q,.014,.005)
    for(let j=0;j<4;j++)sprig(g,lerp(zero,q,.37+j*.19),a+1.4*(j%2?1:-1),.124,j%2?0x667435:0x6c8537)
    if(i%2)berry(g,q)
  }
  rod(g,bark,zero,[.081,.579,-.138],.017,.006)
  sprig(g,[.081,.562,-.138],2.4,.106,0x748b3c)
})
function mushroom(g:T.Group,x:number,y:number,z:number,r:number){
  rod(g,0xccb886,[x,y,z],[x+.013*r,y+.105*r,z],.026*r,.017*r)
  ball(g,0xe6d49f,[x+.013*r,y+.103*r,z],[.069*r,.018*r,.066*r])
  ball(g,0xab4c1a,[x+.013*r,y+.12*r,z],[.072*r,.048*r,.071*r])
}
props.forageCep=fixed(g=>mushroom(g,0,0,0,1))
function clump(g:T.Group,x:number,z:number,s:number){
  for(let i=0;i<8;i++){
    const a=i*2.4
    rod(g,i%2?0x69813f:0x48672e,[x,0,z],[x+.082*s*cos(a),.14*s,z+.082*s*sin(a)],.008,.003)
    sprig(g,[x+.067*s*cos(a),.101*s,z+.067*s*sin(a)],1.57-a,s*.107,i%2?0x738c42:0x507639)
  }
}
props.forageGreens=fixed(g=>clump(g,0,0,1))
props.forageEarth=fixed(g=>{
  ball(g,0x645034,[0,.004,0],[.28,.023,.249])
  for(let i=0;i<13;i++){
    const x=.225*cos(i*2.4),z=.208*sin(i*2.4)
    ball(g,i%3?0x707138:0x695d49,[x,.012,z],[.066,.023,.05])
    sprig(g,[x,.011,z],i*1.52,.073,0x778340)
  }
})
props.foragePatch=fixed(g=>{
  mushroom(g,-.111,.018,.078,.78);mushroom(g,-.136,.021,-.027,.46)
  mushroom(g,.088,.021,.1,.56)
})
props.forageRows=fixed(g=>{clump(g,-.144,.066,.86);clump(g,.057,.13,.57)})
function apple(g:T.Group,p:V){
  ball(g,0xb73921,p,[.067,.063,.066])
  rod(g,bark,point(p,zero,[0,.043,0]),point(p,zero,[.009,.09,0]),.006,.003)
  sprig(g,point(p,zero,[0,.062,0]),1.53,.044,0x637e37)
}
props.forageApple=fixed(g=>apple(g,zero))
props.forageBough=fixed(g=>{
  const elbow:V=[.066,1.48,.044]
  const bend:V=[-.035,.872,-.061]
  rod(g,bark,zero,bend,.104,.072)
  rod(g,0x613e2c,bend,elbow,.073,.058)
  rod(g,0x674226,elbow,[-.099,2.23,.08],.066,.019)
  for(let i=0;i<6;i++){
    const a=i*2.4
    const foot:V=[.204*cos(a),.012,.186*sin(a)]
    rod(g,bark,foot,[0,.27,0],.017,.044)
    sprig(g,foot,a,.106,0x688343)
    const q:V=[-.098+.318*cos(a),2+.26*sin(a),.282*sin(a)]
    rod(g,oak,[-.024,1.893,.063],q,.025,.009)
    for(let k=0;k<7;k++)sprig(g,lerp(q,[-.024,1.893,.063],k/8),k*2.4,.16,k%2?0x637c32:0x779142)
  }
})
const tip:V=[.525,.432,-.044]
props.forageLimb=fixed(g=>{
  rod(g,bark,zero,tip,.048,.012)
  for(let i=0;i<7;i++){
    const q:V=[.003+i*.069,.456+.139*sin(2.4*i),i%2?.111:-.219]
    const fork=lerp(zero,tip,.096+i*.127)
    rod(g,oak,fork,q,.017,.007)
    for(let k=0;k<5;k++)sprig(g,lerp(q,fork,k*.17),i+2.4*k,.159,k%2?0x64803c:0x799136)
    if(i%3===0)apple(g,[q[0],q[1]-.082,q[2]])
  }
})

// At contact the harvest leaves the plant and follows the picking hand,
// then falls freely into the basket. Stem and cap heights differ by species.
type Harvest={
  id:string, name:string, prop:string, source:V, grip:V, duration:number
}
const harvests:Harvest[]=[
  {id:'berries',name:'Gather berries',prop:'forageBerries',source:[-.217,.571,.531],grip:[0,.041,-.029],duration:2.46},
  {id:'mushroom',name:'Pick a mushroom',prop:'forageCep',source:[-.218,.024,.487],grip:[0,.097,-.03],duration:2.92},
  {id:'herbs',name:'Gather low herbs',prop:'forageGreens',source:[-.214,.021,.491],grip:[0,.098,-.015],duration:3.12},
  {id:'apple',name:'Pick fruit from a branch',prop:'forageApple',source:[-.292,1.828,.44],grip:[-.008,-.028,-.045],duration:3.56}
]
for(const {id,name,prop,source,grip,duration} of harvests){
  const high=id==='apple',low=id==='mushroom'||id==='herbs'
  actions.push({
    id:'pick-'+id,name,category:'Foraging',stance:high?'stand':low?'knees':'kneel',duration,
    mode:'once',focus:high?[-.16,1.05,.19]:[-.047,.565,.26],breaks:[.11,.55,.94],
    events:[{at:.31,name:'grasp'},{at:.43,name:'pluck'},{at:.78,name:'release'},{at:.9,name:'basket'}],
    sample(p,t){
      // Bend under the load, then spring back in a damped arc on release.
      const flex=ease((t-.31)/.12)*Math.exp(-15*Math.max(0,t-.43))*cos(39*Math.max(0,t-.43))
      if(high){
        put(p,'forageBough',[-.883,0,.44])
        put(p,'forageLimb',[-.817,1.48,.484],[0,0,-.082*flex])
      }else if(low){
        put(p,'forageEarth',[source[0],0,source[2]])
        put(p,id==='mushroom'?'foragePatch':'forageRows',[source[0],0,source[2]])
      } else put(p,'forageBramble',[-.298,0,.669],[-.079*flex,0,-.047*flex])
      const load=ease(t/.31)-ease((t-.435)/.212)
      const reach=ease((t-.52)/.238)-ease((t-.833)/.163)
      const twist=ease((t-.31)/.12)-ease((t-.443)/.09)
      const tug=id==='herbs'?.027*sin(5*t*tau)*twist:0
      p.pelvis[0]+=-.045*load+.036*reach
      p.body=[high?.091-.158*load+.084*reach:low?.46+.612*load+.302*reach:.376+.214*load,
        -.21*load+.277*reach,.067*load-.047*reach+tug]
      p.head=[high?.142-.785*load+.186*reach:low?.212-.216*load:.245-.13*load,-.12*load+.128*reach,.059*twist]
      p.elbowR=[-1,-.8,-.56]
      const basket:V=high?[.136,1.012+.018*sin(t*tau),.352]:low?[.237,0,.534]:[.195,.666,.469]
      if(low) {
        put(p,'forageBasket',basket)
        p.left=lerp([.22,.46,.19],[.319,.213,.405],.97*load+reach)
      }else{
        put(p,'forageBasket',basket,zero,undefined,[.176,.177,0])
      }
      const contact=point(source,zero,grip)
      const start:V=high?[-.31,.932,.166]:[-.216,.471,.273]
      const before:V=high?[-.371,1.553,.32]:low?[-.271,.297,.376]:[-.279,.651,.376]
      const after:V=high?[-.316,1.455,.3]:low?[-.183,.357,.356]:[-.266,.751,.361]
      const drop:V=[basket[0]-.047,basket[1]+(low?.313:.262),basket[2]]
      const release=point(drop,zero,grip)
      const flight=clamp((t-.78)/.12)
      const hand=keys(t,[0,start],[.154,before],[.31,contact],[.43,contact],
        [.591,after],[.78,release],[.866,[release[0]-.066,release[1]+.04,release[2]-.052]],[1,start])
      if(high){
        hand[0]+=.036*twist
        hand[1]-=.043*twist
      } else if(low){
        hand[0]+=tug
        hand[1]+=.017*twist
      } else {
        hand[0]+=.028*twist
        hand[2]-=.046*twist
      }
      const rot:V=[.087*twist,.38*twist,.21*twist]
      const off=point(zero,rot,grip)
      const pos:V=t<.31?source:[hand[0]-off[0],hand[1]-off[1],hand[2]-off[2]]
      p.right=hand
      p.target=t<.58?contact:drop
      if(t<.31)put(p,prop,source)
      else if(t<.78)put(p,prop,pos,rot,grip)
      else {
        const end:V=[basket[0],basket[1]+(high?.079:.022),basket[2]]
        put(p,prop,lerp(drop,end,flight*flight),[0,.49*flight,0])
      }
    }
  })
}
