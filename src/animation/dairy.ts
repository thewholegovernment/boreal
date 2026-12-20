import {Group,Euler} from 'three'
import {ball,box,rod,fixed,type Builder} from './models'
import type {Clip,Pose,V} from './types'
import {clamp,ease,keys,lerp,mix,point,put} from './motion'

const {PI,sin,cos,sqrt,min,max}=Math, tau=2*PI
const iron=0x443f39, walnut=0x784226, straw=0xedbd64, water=0x57b4bb, milk=0xffefcc
const zero:V=[0,0,0], grip:V=[0,.452,0]
const sides=[-1,1]
const pulse=(t:number,a:number,b:number,c:number,d:number)=>ease((t-a)/(b-a))-ease((t-c)/(d-c))

// Open coopered vessels, with hoops above and below each stave.
function tub(base:number,rim:number,h:number,n:number):Builder{
  return g=>{
    rod(g,0x63311d,[0,0,0],[0,.022,0],base)
    for(let i=0;i<n;i++){
      const a=i*tau/n, r=(base+rim)/2
      const radial=(r:number,y:number):V=>[r*sin(a),y,r*cos(a)]
      const wood=[0x9c5c2f,0xaf6f3b,0x8c4822,0xa5693b,0xbd7947][i%5]
      box(g,wood,radial(r,h/2),[rim*6.27/n,h,.021],
        [-Math.atan((rim-base)/h)*cos(a),a,Math.atan((rim-base)/h)*sin(a)])
      for(const f of [.156,.823]){
        const y=f*h,s=mix(base,rim,f)+.014
        box(g,iron,radial(s,y),[tau*(s+.011)/n,.027,.012],[0,a,0])
        if(i%3===0)ball(g,0x8a7e69,radial(s+.006,y),[.006,.006,.006])
      }
    }
  }
}

const pail=tub(.137,.16,.302,18)
const bail:Builder=g=>{
  for(const s of sides){
    let at:V=[s*.177,0,0]
    rod(g,iron,[s*.144,0,0],at,.023)
    for(let j=1;j<=10;j++){
      const b=j*PI/20
      const next:V=[s*(.06+.117*cos(b)),.203*sin(b),0]
      rod(g,iron,at,next,.008)
      at=next
    }
  }
  rod(g,walnut,[-.077,.203,0],[.077,.203,0],.021)
}
const crops=fixed(g=>{
  for(let i=-2;i<=2;i++){
    const x=.27*i,z=.024*sin(i*8)
    ball(g,i%2?0x805537:0x72482b,[x,.006,z],[.243,.054,.209])
    for(let j=0;j<8;j++){
      const a=j*2.4+i,r=.096+.018*sin(j)
      const at:V=[x+r*cos(a),.116+.041*sin(j*7),z+r*sin(a)]
      rod(g,0x8b9f43,[x,.039,z],at,.01,.005)
      ball(g,[0x79a249,0x547930,0x688e39][j%3],at,[.041,.082,.023],[.45*cos(a),-a,-.7*cos(a)])
      ball(g,0x95704d,[x+r*1.5*cos(a),.033,z+.141*sin(a)],[.023,.017,.032])
    }
  }
})

const brown=0x954422, cream=0xf2deb2, hoof=0x443026, pink=0xd58469
const cow=fixed(g=>{
  // A small reddish milk cow. The udder is just ahead of the hocks.
  ball(g,brown,[.257,.937,0],[.768,.4,.356])
  ball(g,0x9e4b25,[-.228,.97,0],[.353,.384,.341])
  ball(g,0x8f3f1f,[.745,.96,0],[.368,.41,.346])
  ball(g,cream,[.374,.712,0],[.484,.198,.275])
  for(const s of sides){
    ball(g,cream,[.466,1.014,s*.313],[.165,.229,.042],[.22*s,.056,-.186])
    ball(g,cream,[.314,1.072,s*.309],[.091,.132,.037],[.276*s,.12,-.18])
    for(const rear of [true,false]){
      const x=rear?-.363:.788, z=.207*s, knee=x+(rear?-.102:.044)
      ball(g,brown,[x,.931,z],[rear?.216:.166,.369,.132])
      rod(g,brown,[x,.841,z],[knee,.394,z],.134,.061)
      ball(g,brown,[knee,.399,z],[.074,.088,.067])
      rod(g,cream,[knee,.367,z],[x,.087,z],.057,.043)
      for(const u of sides)rod(g,hoof,[x+.013,.001,z+.03*u],[x,.093,z+.023*u],.045,.031)
    }
  }
  ball(g,pink,[.006,.647,-.126],[.205,.153,.179])
  for(const s of sides)rod(g,pink,[s*.076,.561,-.124],[s*.076,.452,-.124],.033,.021)

  rod(g,brown,[.783,1.043,0],[1.177,1.272,0],.293,.184)
  rod(g,0x53341e,[.966,1.152,0],[1.014,1.18,0],.245)
  rod(g,0xc28d3e,[1.093,.836,0],[1.086,.943,0],.074,.041)
  ball(g,iron,[1.099,.837,0],[.03,.044,.03])
  ball(g,brown,[1.27,1.282,0],[.193,.23,.167])
  rod(g,brown,[1.312,1.286,0],[1.51,1.075,0],.158,.092)
  ball(g,cream,[1.42,1.286,0],[.065,.203,.048],[0,0,.686])
  ball(g,0xbb7157,[1.52,1.065,0],[.102,.096,.152])
  for(const s of sides){
    ball(g,hoof,[1.6,1.09,.067*s],[.02,.022,.03])
    ball(g,0x362119,[1.358,1.304,.146*s],[.037,.032,.021])
    ball(g,cream,[1.37,1.314,.162*s],[.01,.009,.008])
    ball(g,brown,[1.206,1.403,s*.222],[.072,.048,.147],[s*.16,.32*s,0])
    ball(g,pink,[1.249,1.422,s*.238],[.044,.024,.082],[s*.16,.32*s,0])
    rod(g,cream,[1.243,1.433,s*.089],[1.234,1.53,s*.215],.037,.019)
    rod(g,cream,[1.234,1.53,s*.215],[1.274,1.606,s*.225],.021,.002)
  }
})
const tail=fixed(g=>{
  rod(g,brown,[0,0,0],[-.095,-.361,0],.037,.022)
  rod(g,brown,[-.095,-.361,0],[-.088,-.727,0],.023,.012)
  ball(g,0x562f1b,[-.087,-.761,0],[.039,.119,.035])
})
const hen=fixed(g=>{
  for(const s of sides){
    rod(g,straw,[s*.044,.151,0],[s*.044,.011,0],.011)
    for(const a of sides)rod(g,straw,[s*.044,.011,0],[s*.044+a*.024,.006,.048],.006,.003)
  }
  ball(g,0x9f4824,[0,.174,0],[.106,.11,.149],[.233,0,0])
  for(let j=-2;j<=2;j++){
    ball(g,j%2?0x423222:0x3c4034,[.028*j,.259,-.154],[.028,.094,.033],[-.58,0,-.146*j])
  }
  for(const s of sides)ball(g,0xc76a2c,[s*.082,.196,-.022],[.039,.065,.101],[.321,0,0])
})
const neck=fixed(g=>{
  rod(g,0xc96924,[0,0,0],[0,.137,.061],.07,.043)
  ball(g,0xcb7933,[0,.15,.065],[.055,.055,.053])
  for(const s of sides)ball(g,0x26231e,[s*.047,.166,.083],[.007,.009,.008])
  rod(g,straw,[0,.145,.101],[0,.142,.151],.021,.002)
  for(let i=0;i<4;i++)ball(g,0xb43519,[0,.21+.007*sin(i),.031+.022*i],[.012,.025,.017])
  ball(g,0xba301b,[0,.105,.11],[.014,.031,.012])
})
const drop=(color:number)=>fixed(g=>ball(g,color,zero,[1,1,1]))
export const props:Record<string,Builder>={
  'farm-pail':fixed(g=>{pail(g);const h=new Group();bail(h)
    for(const m of [...h.children]){m.position.y+=.249;g.add(m)}}),
  'open-pail':fixed(pail),'pail-bail':fixed(bail),
  'wash-tub':fixed(tub(.309,.347,.336,32)),
  'pail-water':fixed(g=>{
    rod(g,water,[0,-.012,0],zero,.148)
    ball(g,0xb6eee3,[.027,.001,.093],[.069,.002,.009])
  }),
  'pail-milk':fixed(g=>rod(g,milk,[0,-.011,0],zero,.141)),
  'water-bead':drop(0x89d9de),'milk-draw':drop(milk),'damp-soil':drop(0x523320),
  'kitchen-greens':crops,'milk-cow':cow,'cow-tail':tail,
  'cow-teat':drop(pink),'yard-hen':hen,'hen-head':neck,
  'grain-pouch':fixed(g=>{
    ball(g,0x94623a,[0,-.095,0],[.163,.131,.135])
    rod(g,0xb07d49,[0,-.058,0],zero,.138,.15)
    rod(g,straw,[0,-.015,0],[0,.002,0],.14)
    for(let j=0;j<27;j++){
      const a=2.4*j,r=.024*sqrt(j)
      ball(g,j%2?0xd99839:0xffde84,[r*cos(a),.002,r*sin(a)],[.014,.01,.009])
    }
  }),
  'seed-grain':fixed(g=>ball(g,straw,zero,[.011,.008,.014]))
}

function lift(p:Pose,t:number){
  const bend=pulse(t,.026,.359,.448,.926)
  const ready=ease((t-.045)/.302)
  p.pelvis=lerp(p.pelvis,[-.044,.711,-.084],bend)
  p.body=[.065+.689*bend,-.23*bend,.065+.126*bend]
  p.head=[.023+.183*bend,-.342*bend,.061*bend]
  const at=keys(t,[0,[-.406,0,.367]],[.432,[-.406,0,.367]],
    [.71,[-.49,.293,.273]],[.912,[-.466,.394,.15]],[1,[-.449,.36,.091]])
  const rot:V=[.072*sin(tau*t*2)*sin(PI*t)*ease((t-.432)/.173),1.571,0]
  put(p,'farm-pail',at,rot,t>=.347?grip:undefined)
  p.target=point(at,rot,grip)
  p.right=lerp(p.right,p.target,ready)
  p.left=point(p.pelvis,p.body,[.355,-.112,.119+.179*bend])
  put(p,'pail-water',point(at,rot,[0,.252,0]),[.034*sin(4*tau*t),0,0])
}
function carry(p:Pose,t:number){
  const a=t*tau
  p.body[0]-=.196
  p.body[2]-=.071
  const at:V=[-.472+p.pelvis[0],p.pelvis[1]-.55,.069+.142*sin(a+.35)]
  const rot:V=[.118*sin(a-.48),1.571,.042*cos(a)]
  put(p,'farm-pail',at,rot,grip)
  p.target=at
  p.left=point(p.pelvis,p.body,[.375,-.098,.163+.105*sin(a+PI)])
  put(p,'pail-water',point(at,rot,[0,.255,0]),[.073*cos(a),.03,.02*sin(a)])
}

// Falling beads follow a parabola from the lip. At shutoff the tail of
// the stream continues falling until it reaches the basin.
function pour(p:Pose,t:number,garden:boolean){
  const up=pulse(t,.035,.264,.71,.968)
  const tip=keys(t,[0,zero],[.161,[.047,0,0]],[.288,[.302,0,0]],
    [.605,[.979,0,0]],[.734,[1.699,0,0]],[.795,[1.639,0,0]],[1,zero])[0]
  const flow=clamp((t-.272)/.433)
  const x=garden?.196*sin(PI*(flow-.5)):-.025
  p.body=[.153+.218*up,.79*x,-.1*x]
  p.head=[.218+.072*up,.27*x,0]
  p.pelvis[1]-=.056*up
  const angle:V=[tip,0,0], pivot:V=[x,1.028+.056*up,.376+.171*up]
  const at=point(pivot,angle,[0,-.249,0])
  put(p,'open-pail',at,angle,undefined,[.138,.049,0])
  put(p,'pail-bail',pivot,[-.475-.157*up,0,0],[-.061,.203,0])
  const lip=point(at,angle,[0,.302,.164])
  const depth=clamp((tip-.24)/.942)
  if(t<.679){
    const surface=point(at,angle,[0,.254-.125*depth,.12*depth])
    put(p,'pail-water',surface).scale=[1-.42*depth,1,1-.46*depth]
  }
  const floor=garden?.055:.106+.112*ease((t-.376)/.442)
  p.target=[x,floor,garden?1.01:1.029]
  if(garden){
    put(p,'kitchen-greens',[0,0,1.01])
    for(let j=-1;j<=1;j++){
      const s=ease((t-.382-j*.134)/.312)
      if(s)put(p,'damp-soil',[.171*j,.052,1.006],zero,undefined,undefined,'patch'+j).scale=[.144*s,.013,.159*s]
    }
  }else{
    put(p,'wash-tub',[0,0,1.032])
    put(p,'pail-water',[0,floor,1.032],zero,undefined,undefined,'basin').scale=[2.12,1,2.12]
  }
  for(let i=0;i<30;i++){
    const u=(i/30+t*8)%1
    const started=t-u*.112
    if(started<.288||started>.748)continue
    const r=.033*pulse(started,.284,.333,.64,.751)
    const y=mix(lip[1],floor,.15*u+.85*u*u)
    const z=mix(lip[2],1.018,u)
    const dx=garden?.196*sin(PI*(clamp((started-.272)/.433)-.5)):x
    put(p,'water-bead',[dx+.009*sin(i*7),y,z],[-.217,0,0],undefined,undefined,'jet'+i).scale=[r,2.19*r,r]
  }
  for(let i=0;i<12;i++){
    const u=(i/12+t*15)%1
    if(t<.397||t>.907)continue
    const a=i*2.4
    const s=.013*sin(PI*u)
    const at:V=[x+.146*u*cos(a),floor+.1*sin(PI*u),1.022+.146*u*sin(a)]
    put(p,'water-bead',at,zero,undefined,undefined,'spray'+i).scale=[s,s*1.53,s]
  }
}

function scatter(p:Pose,t:number){
  const pull=pulse(t,0,.194,.265,.465), cast=pulse(t,.328,.555,.63,1)
  p.body=[.068+.136*pull+.121*cast,.357*pull-.292*cast,-.121*pull+.04*cast]
  p.head=[.27+.109*pull,-.155*cast,.07*pull]
  const at:V=[.111+.027*sin(tau*t),1.077+.032*sin(tau*t),.373]
  put(p,'grain-pouch',at,zero,undefined,[.139,-.047,0])
  const toss:V=[-.271,1.067,.556]
  p.right=keys(t,[0,[-.289,.943,.362]],[.138,[.035,1.226,.343]],[.22,[.084,1.104,.385]],
    [.29,[.052,1.221,.369]],[.417,[-.194,.953,.321]],[.501,toss],
    [.591,[-.598,1.192,.478]],[.772,[-.533,.928,.222]],[1,[-.289,.943,.362]])
  p.target=[-.155,.01,1.119]
  for(let i=0;i<29;i++){
    const a=2.4*i,r=.084*sqrt(i+1)
    const u=clamp((t-.501-.024*sin(i*7))/(.22+.027*cos(i)))
    const pos=lerp(toss,[-.155+1.34*r*cos(a),.009,1.119+.813*r*sin(a)],u)
    pos[1]+=1.279*u*(1-u)
    if(u>0)put(p,'seed-grain',pos,[0,a,.149],undefined,undefined,'grain'+i)
  }
  for(let i=0;i<3;i++){
    const at:V=[-.185+.61*(i-1),0,i===1?1.462:1.239],turn:V=[0,[1.904,3.277,-1.824][i],0]
    const peck=(.5+.5*cos(tau*(3*t+i*.386)))**2
    put(p,'yard-hen',at,turn,undefined,undefined,'hen'+i)
    const neck=point(at,turn,[0,.189,.072])
    // Compose the peck in the bird's local sagittal plane.
    const rot=new Euler(1.957*peck,turn[1],0,'YXZ').reorder('XYZ')
    put(p,'hen-head',neck,[rot.x,rot.y,rot.z],undefined,undefined,'neck'+i)
  }
}

function milkCow(p:Pose,t:number){
  const sway=sin(t*tau)
  p.body=[.691+.031*cos(tau*t*2),-.036*sway,.039*sway]
  p.head=[.047+.059*cos(tau*t*2),.211*sway,-.051*sway]
  p.target=[0,.126,.583]
  put(p,'milk-cow',[0,0,.893])
  put(p,'cow-tail',[-.497,1.171,.893],[.274*sway,0,-.078-.044*sway])
  put(p,'open-pail',[0,0,.587])
  put(p,'pail-milk',[0,.125+.002*cos(tau*t*2),.587])
  for(const s of sides){
    const u=(t+(s>0?.5:0))%1
    const tug=pulse(u,.064,.441,.49,.84)
    const x=s*(.074+.009*tug), y=.489-.07*tug
    const pos:V=[x,y,.675-.023*tug]
    put(p,'cow-teat',[x,.528-.048*tug,.675-.015*tug],zero,undefined,undefined,'teat'+s).scale=[.031,.066+.036*tug,.028]
    if(s<0)p.right=pos
    else p.left=pos
    const jet=pulse(u,.161,.336,.51,.694)
    if(jet){
      const h=y-.049-(1-ease((u-.16)/.087))*.02
      const bottom=.12+(h-.12)*(1-ease((u-.161)/.092))
      const top=h-(h-bottom)*ease((u-.562)/.132)
      const radius=.009*jet
      put(p,'milk-draw',[x,(bottom+top)/2,.627],[-.206,0,0],undefined,undefined,'squirt'+s).scale=[radius,(top-bottom)*.55,radius]
      put(p,'milk-draw',[x,.124,.596],zero,undefined,undefined,'froth'+s).scale=[.047*jet,.018*jet,.046*jet]
    }
  }
}

const category='Farm chores'
export const actions:Clip[]=[
  {id:'lift-pail',name:'Lift a bucket',duration:2.35,category,stance:'stand',mode:'once',sample:lift,
    events:[{at:.347,name:'grasp'},{at:.432,name:'lift'}]},
  {id:'carry-pail',name:'Carry a full bucket',duration:1.37,category,stance:'laden',sample:carry,
    events:[{at:0,name:'right-step'},{at:.5,name:'left-step'}],breaks:[.062,.562]},
  {id:'pour-pail',name:'Pour water into a tub',duration:3.76,category,stance:'stand',mode:'once',sample:(p,t)=>pour(p,t,false),
    events:[{at:.288,name:'pour'},{at:.406,name:'splash'},{at:.748,name:'empty'}],focus:[0,.859,.495]},
  {id:'water-crops',name:'Water the kitchen garden',duration:4.35,category,stance:'stand',mode:'once',sample:(p,t)=>pour(p,t,true),
    events:[{at:.288,name:'pour'},{at:.406,name:'water roots'},{at:.748,name:'empty'}],focus:[0,.857,.51]},
  {id:'scatter-feed',name:'Scatter grain for hens',duration:2.73,category,stance:'stand',mode:'once',sample:scatter,
    events:[{at:.22,name:'scoop'},{at:.501,name:'scatter'},{at:.73,name:'peck'}],focus:[0,.853,.569]},
  {id:'milk-cow',name:'Milk a cow',duration:1.79,category,stance:'knees',sample:milkCow,view:113,
    events:[{at:.161,name:'right squeeze'},{at:.661,name:'left squeeze'}],breaks:[.04,.54],focus:[.282,.769,.521]}
]
