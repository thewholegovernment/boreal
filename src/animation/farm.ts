import * as T from 'three'
import type {Clip,Pose,V} from './types'
import {fixed,rod,box,ball,type Builder} from './models'
import {ease,lerp,keys,mix,point,put} from './motion'

const {sin,cos,PI}=Math
const zero:V=[0,0,0]
const ash=0xbb8041,oak=0x88552c,iron=0x484744,steel=0x95978c,earth=0x583625
const span=(t:number,a:number,b:number)=>ease((t-a)/(b-a))
const pulse=(t:number,a:number,b:number,c:number,d:number)=>span(t,a,b)-span(t,c,d)
const category='Farming'
export const props:Record<string,Builder>={}
export const actions:Clip[]=[]

// Furrows run across the field. All plant and tool contacts are measured
// from the crest of a ridge rather than the studio floor.
const soil=.07
props['farm-bed']=fixed(g=>{
  for(let j=-1;j<=1;j++){
    const z=j*.23
    ball(g,earth,[0,.007,z],[.817,.052,.17])
    for(let i=-7;i<=7;i++){
      const x=i*.099,v=i*3.71+j*4
      ball(g,i%3===0?0x765035:0x68412b,[x,.022,z+.016*sin(v)],[.089,.045+.009*cos(v),.113])
      ball(g,i%2===0?0x98704e:earth,[x+.02,.063,z+.04*cos(v*1.2)],[.019,.009,.013])
      rod(g,0xaf8550,[x,.055,z-.062],[x+.067,.061,z-.074],.003)
    }
  }
})
props['farm-clod']=fixed(g=>{
  ball(g,0x674028,[0,0,0],[.098,.06,.065])
  for(let i=0;i<8;i++)ball(g,i%2?0x704329:earth,[.077*cos(i*2.4),.045*sin(i*2.4),.028],[.035,.031,.041])
})
props['farm-pebble']=fixed(g=>ball(g,0x805233,zero,[.022,.016,.018]))
props['farm-seed']=fixed(g=>ball(g,0xfed591,zero,[.011,.006,.009]))
props['farm-pouch']=fixed(g=>{
  ball(g,0xbb884a,[0,-.061,0],[.117,.106,.094])
  rod(g,0xd69958,[0,-.04,0],[0,.02,0],.114,.091)
  rod(g,0x7e4c23,[0,.012,0],[0,.026,0],.094)
  rod(g,earth,[0,.026,0],[0,.027,0],.085)
  for(let i=0;i<19;i++)ball(g,0xf6c57f,[.06*sin(3*i),.027,.041*cos(i)], [.014,.009,.011])
})

type Implement='spade'|'hoe'|'rake'
const eye:V=[0,0,.184]
const length={spade:1.235,hoe:1.394,rake:1.513}
for(const kind of ['spade','hoe','rake'] as const){
  const dig=kind==='spade',z=dig?0:eye[2],end=length[kind]
  props['farm-'+kind]=fixed(g=>{
    rod(g,ash,[0,dig?.16:0,z],[0,end,z],.023,.019)
    for(const s of [-1,1])rod(g,oak,[.012*s,.279,z+.017],[.01*s,end-.05,z+.016],.003,.001)
    rod(g,iron,[0,dig?.152:-.035,z],[0,dig?.345:.11,z],.031,.024)
    rod(g,steel,[0,dig?.314:.075,z],[0,dig?.325:.086,z],.028)
    if(dig){
      // A forged, cupped blade with a honed bevel and a wooden T grip.
      for(let i=-4;i<=4;i++){
        const f=i/4,base=.068*f*f
        box(g,iron,[.025*i,.112+base*.5,.018*f*f],[.026,.22-base,.014],[0,-.31*f,0])
        box(g,steel,[.025*i,.005+base,.018*f*f],[.026,.019,.015],[0,-.31*f,0])
      }
      rod(g,iron,[-.117,.222,0],[.117,.222,0],.014)
      rod(g,oak,[-.109,end,0],[.109,end,0],.026)
    }else if(kind==='hoe'){
      rod(g,iron,[0,0,.207],[0,0,.099],.034,.023)
      box(g,iron,[0,0,.064],[.193,.015,.128])
      box(g,steel,[0,0,.011],[.195,.016,.022])
    }else{
      box(g,oak,[0,0,z],[.59,.045,.046])
      for(let i=-6;i<=6;i++)rod(g,ash,[i*.045,0,z+.026],[i*.045,0,0],.013,.007)
      for(const s of [-1,1])rod(g,oak,[s*.23,0,z],[0,.285,z],.013)
    }
  })
}

function greens(g:T.Group,h:number,count:number){
  for(let i=0;i<count;i++){
    const a=i*2.4,c=cos(a),s=sin(a),r=h*(.24+.35*i/count)
    const end:V=[c*r,h*(.68+.22*cos(4*i)),s*r]
    const middle:V=[c*r*.45,end[1]*.72,s*r*.45]
    rod(g,0x90a242,zero,middle,.006,.004)
    const tint=[0x5a802f,0x779637,0x9eb448,0x447233][i%4]
    const blade=ball(g,tint,lerp(middle,end,.46),[h*.103,h*.268,h*.047])
    blade.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...end).sub(new T.Vector3(...middle)).normalize())
    rod(g,0xb9c655,middle,end,.002,.0008)
  }
}
props['farm-sprout']=fixed(g=>{
  greens(g,.182,6)
  rod(g,earth,[0,-.072,0],zero,.025,.041)
})
props['farm-weed']=fixed(g=>{
  greens(g,.263,11)
  for(let i=-2;i<=2;i++)rod(g,0xb58a52,zero,[i*.017,-.065-.02*cos(i),.018*sin(i)],.007,.001)
})
props['farm-root']=fixed(g=>{
  greens(g,.223,9)
  ball(g,0xff9227,[0,-.021,0],[.043,.064,.042])
  rod(g,0xe76616,[0,-.036,0],[.019,-.181,.005],.041,.007)
  rod(g,0xf29848,[.019,-.179,.005],[.012,-.207,.013],.007,.001)
})
props['farm-grain']=fixed(g=>{
  for(let i=0;i<12;i++){
    const a=i*2.39,u=cos(a),v=sin(a),h=.595+.109*cos(i*2.75)
    const base:V=[u*.044,0,v*.045],tip:V=[u*.079,h,v*.079]
    rod(g,i%2?0xba9a40:0xd5ac48,base,tip,.006,.004)
    rod(g,0xb19837,lerp(base,tip,.36),[u*.163,h*.66,v*.134],.013,.001)
    const peak:V=[u*.12,h+.134,v*.12]
    rod(g,0xde9826,tip,peak,.012,.005)
    for(let j=0;j<4;j++){
      const k=lerp(tip,peak,j*.21)
      rod(g,j%2?0xfcc15a:0xffda72,k,[k[0]+.025*cos(j*PI),k[1]+.047,k[2]+.015*v],.011,.002)
    }
  }
})
props['farm-stubble']=fixed(g=>{
  for(let i=0;i<12;i++)rod(g,0xb89039,[.044*cos(2.39*i),-.102,.045*sin(2.39*i)],
    [.05*cos(2.39*i),0,.051*sin(2.39*i)],.006,.005)
})
props['farm-sickle']=fixed(g=>{
  rod(g,oak,[0,0,-.103],[0,0,.097],.022)
  rod(g,iron,[0,0,.071],[0,0,.124],.023,.015)
  const hook=(u:number,edge=0):V=>[.15-(.15-edge)*cos(3.78*u),0,.118+(.195-edge)*sin(3.78*u)]
  for(let i=0;i<18;i++){
    const u=i/18,w=(i+1)/18,r=.024*(1-.85*u**4)
    rod(g,iron,hook(u),hook(w),r,r*.95)
    rod(g,steel,hook(u,r*.79),hook(w,r*.79),r*.43,r*.4)
  }
})

// A staggered stance transfers the load between the front and back boot.
// The crop tools share a local origin at the cutting edge or tine tips.
function brace(p:Pose,bend:number,turn:number,shift:number){
  p.pelvis=[shift,.923-.365*bend,-.074*bend]
  p.body=[.136+1.027*bend,turn,-shift*.49]
  p.head=[.227-.321*bend,turn*.35,-turn*.14]
  p.footR=[-.182,.1,-.142];p.footL=[.186,.1,.151]
  p.bootR=[0,-.25,0];p.bootL=[0,.084,0]
  p.kneeR=[-.57,0,1];p.kneeL=[.42,0,1]
}
function tool(p:Pose,kind:Implement,pos:V,rot:V,lower:number){
  const z=kind==='spade'?0:eye[2]
  put(p,'farm-'+kind,pos,rot,[0,length[kind]-(kind==='spade'?0:.112),z],[0,lower,z])
  p.target=pos
}
function scatter(p:Pose,origin:V,t:number,a:number,b:number){
  if(t<=a||t>=b)return
  const k=(t-a)/(b-a)
  for(let i=0;i<7;i++){
    const dir=i*2.41
    const pos:V=[origin[0]+.18*cos(dir)*k,soil+(.084+.15*i/7)*4*k*(1-k),origin[2]+.19*sin(dir)*k]
    put(p,'farm-pebble',pos,zero,undefined,undefined,'soil'+i).scale=[1-k,1-k,1-k]
  }
}
function dig(p:Pose,t:number){
  const thrust=span(t,.15,.32),drive=span(t,.47,.635),pry=span(t,.65,.94)
  const step=pulse(t,.275,.47,.635,.916)
  brace(p,.042+.163*thrust+.244*drive+.303*pry,.052-.15*pry,.048*drive-.109*pry)
  const pos:V=[.116,.22-.15*thrust-.133*drive+.024*pry,.697+.044*thrust]
  const rot:V=[-.186-.105*thrust-.566*pry,0,.228+.179*pry]
  put(p,'farm-bed',[0,0,.741])
  tool(p,'spade',pos,rot,.786)
  const lip=point(pos,rot,[.104,.225,0])
  p.footL=lerp(p.footL,[lip[0],lip[1]+.113,lip[2]-.157],step)
  p.footL[1]+=.069*sin(PI*step)
  scatter(p,pos,t,.56,.794)
}
function shovel(p:Pose,t:number){
  const rise=span(t,.081,.446),swing=span(t,.29,.637),tip=span(t,.539,.712),empty=span(t,.76,.982)
  brace(p,.756-.587*rise+.184*swing-.126*empty,-.105+.57*swing-.361*empty,.094*swing-.077*empty)
  const pos:V=[.116+.39*swing-.256*empty,-.04+.547*rise-.104*swing-.15*empty,
    .741+.296*rise-.012*swing-.197*empty]
  const e=new T.Euler(-.86-.096*rise+.31*empty,0,.407+.16*swing-.31*empty)
  const q=new T.Quaternion().setFromEuler(e).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),1.964*(tip-empty)))
  e.setFromQuaternion(q)
  const rot:V=[e.x,e.y,e.z]
  put(p,'farm-bed',[0,0,.741])
  tool(p,'spade',pos,rot,.729)
  const at=point(pos,rot,[0,.111,.064])
  const drop=span(t,.657,.807)
  put(p,'farm-clod',lerp(at,[.653,.105,.956],drop),lerp(rot,zero,drop))
  scatter(p,[.653,soil,.956],t,.789,.986)
}

function drawTool(p:Pose,t:number,kind:'hoe'|'rake'){
  const hoe=kind==='hoe'
  const up=span(t,0,hoe?.27:.316),strike=span(t,hoe?.28:.286,hoe?.43:.447)
  const drag=span(t,hoe?.43:.447,hoe?.752:.858),reset=span(t,hoe?.76:.87,1)
  const reach=up-drag,ground=strike-reset
  brace(p,.266+.19*strike-.155*up+.174*reach-.035*reset,.056-.14*reach,.028*reach-.021*(drag-reset))
  const pos:V=[.179+.073*reach,soil+.086*(1-ground)+(hoe?.46:.127)*(up-strike),.827+(hoe?.314:.47)*reach]
  const rot:V=[-.586-(hoe?.48:.343)*up+(hoe?.18:.011)*strike+(hoe?.3:.332)*drag,0,
    .288-.092*reach+(hoe?.218:0)*(up-strike)]
  put(p,'farm-bed',[0,0,1.056])
  tool(p,kind,pos,rot,hoe?.76:.869)
  if(hoe)scatter(p,[.219,soil,1.128],t,.43,.65)
  if(t>.43&&t<.976){
    const lump=put(p,'farm-clod',[pos[0],.066,pos[2]-.086],zero)
    const k=pulse(t,.43,.54,.821,.976)
    lump.scale=[k*(hoe?.98:2.17),k*.51,k*.58]
  }
}

function clip(id:string,name:string,duration:number,mode:'once'|'loop',sample:(p:Pose,t:number)=>void,
    cues:[number,string][],low=false){
  actions.push({id,name,category,duration,mode,stance:low?'knees':'stand',sample,
    breaks:[.036,.955],events:cues.map(([at,name])=>({at,name})),
    focus:low?[0,.51,.226]:[0,.84,.364]})
}
clip('dig-spade','Dig with a spade',2.73,'once',dig,[[.32,'Set blade'],[.47,'Boot on tread'],[.635,'Drive'],[.94,'Pry loose']])
clip('move-soil','Lift and deposit soil',2.52,'once',shovel,[[.081,'Lift'],[.446,'Turn'],[.657,'Tip'],[.807,'Land']])
clip('hoe','Hoe a furrow',1.97,'loop',(p,t)=>drawTool(p,t,'hoe'),[[.27,'Raise'],[.43,'Strike earth'],[.752,'Pull through']])
clip('rake','Rake the bed',2.37,'loop',(p,t)=>drawTool(p,t,'rake'),[[.316,'Reach'],[.447,'Set tines'],[.858,'Level soil']])

const crown:V=[-.039,soil,.537]
function row(p:Pose,plant:string,lean:number,turn:number,empty=false){
  put(p,'farm-bed',[0,0,crown[2]+.067])
  for(const i of [-2,-1,1,2])put(p,plant,[.308*i,soil,crown[2]+.04*sin(i)+(empty?.256:0)],[.051*i,i,0],undefined,undefined,'border'+i)
  p.body=[.46+.651*lean,turn,-.024*lean]
  p.head=[.224-.347*lean,-turn*.36,-.073*turn]
  p.pelvis=[turn*.091,.49-.018*lean,-.145+.033*lean]
  p.target=crown
}
function sow(p:Pose,t:number){
  const dip=pulse(t,0,.205,.259,.44)
  const sweep=span(t,.341,.819),reset=span(t,.816,1)
  row(p,'farm-sprout',.049+.492*(sweep-reset),.217*dip-.086*sin(PI*t),true)
  const bag:V=[.152,.443-.041*dip,.354]
  put(p,'farm-pouch',bag,[.097,0,-.057],undefined,[.082,-.035,0])
  const hand=p.right=keys(t,[0,[-.209,.509,.338]],[.21,[.114,.437,.354]],[.314,[.013,.547,.419]],
    [.463,[-.341,.398,.503]],[.791,[.065,.312,.537]],[1,[-.209,.509,.338]])
  p.target=[hand[0],soil,hand[2]]
  for(let i=0;i<12;i++){
    const release=.465+i*.027
    if(t<release)continue
    const origin=keys(release,[.463,[-.341,.398,.503]],[.791,[.065,.312,.537]])
    const fall=Math.min(1,(t-release)/.079)
    put(p,'farm-seed',[origin[0]+fall*(.054+.031*cos(i)),mix(origin[1],soil+.009,fall*fall),
      origin[2]+fall*(.051+.057*sin(i))],zero,undefined,undefined,'seed'+i)
  }
}
function transplant(p:Pose,t:number){
  const reach=span(t,.079,.447),settle=pulse(t,.49,.625,.66,.787),rise=span(t,.743,.947)
  row(p,'farm-sprout',reach-.944*rise,-.12*(1-reach)+.06*settle)
  const pos=keys(t,[.079,[-.278,.439,.341]],[.259,[-.153,.375,.551]],[.447,crown])
  const grip:V=[-.028,.036,0],rot:V=[0,0,.371*(1-reach)]
  put(p,'farm-sprout',pos,rot,t<.493?grip:undefined)
  p.right=keys(t,[.493,point(pos,rot,grip)],[.563,[-.176,.151,.531]],[.661,[-.112,.099,.536]],[.973,[-.265,.421,.281]])
  p.left=keys(t,[0,[.223,.451,.259]],[.414,[.156,.122,.536]],[.641,[.048,.101,.543]],[1,[.282,.438,.295]])
  put(p,'farm-clod',[.003,.042,.513-.028*(1-settle)],zero).scale=[1.14,.641,.94]
}
function uproot(p:Pose,t:number,weed:boolean){
  const seize=weed?.33:.303,lift=weed?.419:.556
  const pull=span(t,lift,weed?.584:.783),tilt=span(t,.747,.964)
  const tug=pulse(t,.309,.405,.426,.532)
  row(p,weed?'farm-weed':'farm-root',span(t,.042,seize)-.883*pull,-.102+.045*pull+.076*tug)
  const pos:V=[crown[0]-.147*pull,soil+pull*(weed?.329:.398)+.046*sin(PI*pull)+.017*tug,
    crown[2]-.115*pull-.11*tilt]
  const rot:V=[0,.165*tug,.118*tug+.603*tilt+.137*sin(PI*pull)]
  const r:V=[-.011,.074,0],l:V=[.032,.037,0]
  p.right=keys(t,[0,[-.249,.463,.311]],[seize,point(pos,rot,r)])
  p.left=weed?keys(t,[0,[.254,.467,.293]],[.345,[.172,.111,.488]],[.423,[.176,.141,.475]],[.586,[.256,.443,.343]]):
    keys(t,[0,[.263,.427,.32]],[.353,point(pos,rot,l)])
  put(p,weed?'farm-weed':'farm-root',pos,rot,t>=seize?r:undefined,!weed&&t>=.353?l:undefined)
  scatter(p,crown,t,lift,lift+.213)
}
clip('sow-seeds','Sow seeds by hand',2.7,'once',sow,[[.21,'Pinch seeds'],[.465,'Scatter'],[.544,'Seed deposit'],[.841,'Last seed lands']],true)
clip('transplant','Plant a seedling',3.05,'once',transplant,[[.447,'Plant'],[.493,'Release'],[.65,'Press soil']],true)
clip('weed','Pull weeds',1.93,'once',(p,t)=>uproot(p,t,true),[[.33,'Grasp'],[.419,'Uproot'],[.584,'Clear soil']],true)
clip('harvest-roots','Harvest root crops',2.89,'once',(p,t)=>uproot(p,t,false),[[.303,'Grasp leaves'],[.405,'Loosen'],[.556,'Pull'],[.783,'Lift clear']],true)

function grain(p:Pose,t:number,cut:boolean){
  const gather=span(t,.04,.318),release=cut?.562:.47,lift=span(t,release,.828)
  const sweep=span(t,.418,.64),recover=span(t,.678,.936)
  brace(p,(cut?.763:.564)*gather-.489*lift,.13*gather-(cut?.259:.186)*sweep,.042*gather-.077*lift)
  put(p,'farm-bed',[0,0,.733])
  for(const i of [-2,-1,1,2])put(p,'farm-grain',[.177*i+Math.sign(i)*.31,soil,.858],zero,undefined,undefined,'wheat'+i)
  const root:V=[.079,soil,.622]
  const pos:V=[root[0]+lift*(cut?.169:-.082),soil+.107+.449*lift,root[2]-.219*lift]
  const rot:V=[-.134*gather,.092*lift,cut?-.603*lift:.43*lift]
  const left:V=[.023,.322,0],right:V=[-.041,.289,-.016]
  p.target=[root[0],soil+.107,root[2]]
  put(p,'farm-stubble',p.target)
  put(p,'farm-grain',pos,rot,!cut&&t>.336?right:undefined,t>=.318?left:undefined)
  p.left=keys(t,[0,p.left],[.318,point(pos,rot,left)])
  if(cut){
    const hand=keys(t,[0,[-.363,.815,.434]],[.42,[-.091,.242,.523]],[.562,[-.146,.239,.343]],[.686,[-.414,.484,.263]],[.905,[-.392,.724,.257]])
    put(p,'farm-sickle',hand,[.22+.303*recover,.15-.373*sweep-.554*recover,-.13*recover],zero)
  }else p.right=keys(t,[0,p.right],[.336,point(pos,rot,right)])
}
clip('harvest-grain','Gather ripe grain',2.72,'once',(p,t)=>grain(p,t,false),[[.318,'Gather stalks'],[.47,'Snap stems'],[.828,'Cradle sheaf']])
clip('sickle','Cut grain with a sickle',2.39,'once',(p,t)=>grain(p,t,true),[[.318,'Hold stalks'],[.418,'Hook'],[.562,'Cut'],[.828,'Lift sheaf']])
