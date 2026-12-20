import * as T from 'three'
import type {Clip,Pose,V} from './types'
import {ball,box,fixed,rod,type Builder} from './models'
import {clamp,ease,keys,lerp,point,put} from './motion'

export const actions:Clip[]=[]
export const props:Record<string,Builder>={}
const craft='Needlework & hides',firstAid='Bandaging'
const {sin,cos,PI,hypot}=Math,tau=2*PI
const oak=0x975d34,walnut=0x603820,ash=0xc19159,flax=0xf2d593,linen=0xfff1cf,steel=0x655f57
const blue=0x33656f,navy=0x244451,rust=0xae4e29,leather=0xa96635,suede=0xd69c59
const zero:V=[0,0,0]
const add=(a:V,b:V):V=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
const sub=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const times=(a:V,n:number):V=>[a[0]*n,a[1]*n,a[2]*n]
const unit=(v:V)=>times(v,1/(hypot(...v)||1))
const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const pulse=(t:number,a:number,b:number,c:number,d:number)=>ease((t-a)/(b-a))-ease((t-c)/(d-c))

// Orient the local Z axis of a thread, strip or tool. The optional
// width direction keeps the flat dressing parallel to the limb.
const matrix=new T.Matrix4(),euler=new T.Euler()
function along(v:V,width?:V):V{
  const z=unit(v),y=unit(cross(z,width??[1,0,0])),x=cross(y,z)
  if(hypot(...y)<.01)return [0,z[0]*PI/2,0]
  matrix.set(x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,0,0,0,1)
  euler.setFromRotationMatrix(matrix)
  return [euler.x,euler.y,euler.z]
}
function span(p:Pose,id:string,key:string,a:V,b:V,width?:V){
  const d=sub(b,a),length=hypot(...d)
  if(length<.0001)return
  put(p,id,lerp(a,b,.5),along(d,width),undefined,undefined,key).scale=[1,1,length+.001]
}
props.tailThread=fixed(g=>rod(g,linen,[0,0,-.5],[0,0,.5],.0025))
props.tailCord=fixed(g=>rod(g,flax,[0,0,-.5],[0,0,.5],.008))
function thread(p:Pose,a:V,b:V,sag:number,key:string,cord=false){
  let prev=a
  for(let i=1;i<=6;i++){
    const q=lerp(a,b,i/6)
    q[1]-=sag*sin(i*PI/6)
    span(p,cord?'tailCord':'tailThread',key+i,prev,q)
    prev=q
  }
}
function seated(p:Pose){
  put(p,'bench',[0,0,-.26])
  p.elbowR=[-1,-.69,-.297]
  p.elbowL=[1,-.66,-.288]
}

props.tailKit=fixed(g=>{
  box(g,walnut,[0,.016,0],[.227,.032,.179])
  for(const s of [-1,1]){
    box(g,oak,[s*.108,.047,0],[.015,.044,.169])
    box(g,ash,[0,.047,s*.081],[.22,.044,.012])
    const x=s*.046
    rod(g,oak,[x,.025,.024],[x,.138,.024],.018)
    for(const y of [.037,.126])rod(g,ash,[x,y,.024],[x,y+.009,.024],.039)
    for(let j=0;j<7;j++)rod(g,s<0?linen:rust,[x,.046+j*.011,.024],[x,.058+j*.011,.024],.033+.002*cos(j*3))
  }
  ball(g,rust,[-.038,.049,-.045],[.041,.032,.027])
  for(let i=-1;i<=1;i++){
    const tip:V=[-.038+.02*i,.119,-.041]
    rod(g,steel,[-.038,.066,-.045],tip,.002)
    ball(g,flax,tip,[.005,.005,.005])
  }
})
props.tailNeedle=fixed(g=>{
  rod(g,0xe4e5d8,[-.054,0,0],[.101,0,0],.0036,.001)
  ball(g,0xa3a7a7,[-.047,0,0],[.012,.005,.005])
})
props.tailCloth=fixed(g=>{
  // A double fold along the edge and a loose return below the seam.
  box(g,blue,[.074,-.081,.013],[.234,.171,.025],[-.154,0,0])
  box(g,navy,[.074,-.184,.045],[.234,.077,.029],[-.45,0,0])
  box(g,navy,[.074,-.003,.006],[.243,.036,.034])
  for(let i=0;i<10;i++){
    rod(g,flax,[.009+i*.018,.006,.022],[.019+i*.018,-.001,.024],.0027)
    rod(g,0x79a096,[-.032+i*.021,-.126,.04],[-.018+i*.021,-.124,.04],.004)
  }
})
props.tailCoat=fixed(g=>{
  box(g,rust,[.05,-.077,.022],[.313,.205,.038],[-.193,0,0])
  box(g,0x82391f,[.05,-.209,.074],[.321,.103,.031],[-.654,0,0])
  for(const s of [-1,1]){
    box(g,rust,[.05+s*.18,-.08,.017],[.088,.24,.056],[-.161,0,.193*s])
    box(g,walnut,[.05+s*.2,-.191,.035],[.092,.04,.059],[-.161,0,.193*s])
    box(g,0xd38745,[.05+s*.071,.016,.028],[.139,.044,.04],[0,0,.287*s])
  }
  box(g,navy,[.003,-.039,.049],[.115,.108,.018],[-.193,0,.12])
  for(let i=0;i<7;i++)rod(g,flax,[-.042+.014*i,.009,.052],[-.037+.014*i,.019,.055],.0025)
  for(let j=0;j<3;j++)ball(g,0xefbb67,[.102,-j*.061,.051+j*.011],[.01,.01,.006])
})
function stitch(p:Pose,t:number,mend:boolean){
  seated(p)
  put(p,'tailKit',[-.506,.461,-.245])
  const inspect=mend?pulse(t,.671,.809,.882,.999):0
  const u=mend?clamp(t/.674):t
  const pull=pulse(u,.267,.536,.612,.98)
  const base:V=mend?[.011,.755,.254]:[.018,.839,.233]
  const seam=add(base,[.017*sin(t*tau)-.03*pull,.016*sin(2*t*tau)+.163*inspect,.014*pull+.049*inspect])
  const rot:V=[-.052-.22*inspect,-.15*pull,.065*sin(t*tau)+.081*inspect]
  put(p,mend?'tailCoat':'tailCloth',seam,rot,undefined,[.125,-.016,.007])
  const hole=point(seam,rot,mend?[0,.012,.053]:[0,.006,.017])
  const swing=keys(u,[0,[-.193,.067,.014]],[.173,[-.081,.015,-.008]],[.265,[-.082,-.01,.014]],
    [.539,[-.539,.226,.041]],[.627,[-.558,.239,.042]],[.823,[-.347,.176,-.023]],[1,[-.193,.067,.014]])
  const check=point(seam,rot,[-.16,-.025,.01])
  const needle=lerp(add(hole,swing),check,inspect)
  const turn:V=[0,-.179*sin(u*tau),-.227+.394*pulse(u,.172,.25,.325,.474)-.218*pull]
  put(p,'tailNeedle',needle,turn,zero)
  thread(p,hole,point(needle,turn,[-.047,0,0]),.024+.118*(1-pull),'stitch')
  p.body=[.284+.052*sin(t*tau)-.188*pull-.136*inspect,-.128*pull+.035*sin(t*tau),.039*pull]
  p.head=[.238+.071*sin(t*tau)+.104*pull-.13*inspect,-.134*pull+.057*cos(t*tau),.073*inspect]
  p.target=hole
}
actions.push({
  id:'tail-sew',name:'Sew a running stitch',category:craft,stance:'bench',duration:2.79,mode:'loop',focus:[0,.729,0],
  events:[{at:.173,name:'pierce fold'},{at:.265,name:'pass through'},{at:.612,name:'draw taut'}],breaks:[0,.64],
  sample(p,t){stitch(p,t,false)}
},{
  id:'tail-repair',name:'Patch a torn coat',category:craft,stance:'bench',duration:4.24,mode:'once',focus:[0,.729,0],
  events:[{at:.117,name:'pierce patch'},{at:.179,name:'stitch'},{at:.411,name:'pull thread'},{at:.834,name:'inspect seam'}],
  breaks:[.439,.89],sample(p,t){stitch(p,t,true)}
})

props.tailBlock=fixed(g=>{
  rod(g,walnut,[0,.006,0],[0,.375,0],.264,.238)
  for(let i=0;i<16;i++){
    const a=i*tau/16
    rod(g,[oak,0x6c4326,0x744226][i%3],[.24*sin(a),.003,.24*cos(a)],[.216*sin(a),.375,.216*cos(a)],.052,.046)
  }
  rod(g,ash,[0,.375,0],[0,.393,0],.241)
  for(let i=0;i<5;i++){
    const a=i*1.27
    rod(g,oak,[.17*sin(a),.392,.17*cos(a)],[.234*sin(a),.392,.234*cos(a)],.002,.006)
  }
})
props.tailPouch=fixed(g=>{
  box(g,walnut,[0,.018,0],[.32,.036,.212])
  box(g,leather,[0,.04,0],[.314,.024,.212])
  box(g,suede,[.041,.059,0],[.193,.02,.203])
  box(g,walnut,[.068,.074,0],[.032,.012,.207])
  ball(g,0xeeb56d,[.068,.083,.041],[.013,.007,.012])
  for(let i=0;i<9;i++)for(const s of [-1,1])
    rod(g,flax,[-.141+i*.032,.055,s*.093],[-.117+i*.032,.055,s*.093],.003)
  for(let i=-3;i<=3;i++)ball(g,walnut,[-.084,.053,.025*i],[.005,.003,.005])
})
props.tailAwl=fixed(g=>{
  rod(g,steel,[0,-.16,0],[0,-.054,0],.002,.009)
  rod(g,0xc79449,[0,-.074,0],[0,-.043,0],.014,.018)
  rod(g,walnut,[0,-.043,0],[0,.047,0],.018,.024)
  ball(g,oak,[0,.049,0],[.026,.028,.026])
})
actions.push({
  id:'tail-leather',name:'Work leather with an awl',category:craft,stance:'knees',duration:3.36,mode:'once',
  focus:[0,.557,.253],events:[{at:.223,name:'pierce leather'},{at:.381,name:'withdraw'},{at:.665,name:'next hole'}],
  breaks:[.427,.912],
  sample(p,t){
    const drive=pulse(t,.098,.223,.31,.422)+pulse(t,.532,.665,.751,.893)
    const twist=pulse(t,.223,.287,.311,.398)+pulse(t,.665,.734,.763,.877)
    const touch:V=[-.084,.445,.442+.075*ease((t-.38)/.18)]
    const tilt:V=[-.297*(1-drive),twist*1.75,.339*(1-drive)]
    const hand=add(touch,point([0,.12*(1-drive),0],tilt,[0,.16,0]))
    put(p,'tailBlock',[0,0,.48])
    put(p,'tailPouch',[0,.393,.48],zero,undefined,[.106,.104,-.031])
    put(p,'tailAwl',hand,tilt,zero)
    p.body=[.58+.223*drive+.021*sin(tau*t),.094*drive,.089*drive]
    p.head=[.116-.128*drive,-.16+.049*sin(t*tau),.045*twist]
    p.target=touch
  }
})

const hems:V[]=[[-.342,.413,0],[-.24,.048,0],[-.352,-.405,0],[.352,-.405,0],[.24,.048,0],[.342,.413,0]]
props.tailHide=fixed(g=>{
  const skin=new T.Shape()
  skin.moveTo(-.369,.441)
  skin.bezierCurveTo(-.25,.345,-.121,.334,-.066,.421)
  skin.lineTo(.077,.43)
  skin.bezierCurveTo(.126,.34,.273,.348,.372,.434)
  skin.lineTo(.395,.344)
  skin.bezierCurveTo(.208,.19,.217,-.183,.402,-.35)
  skin.lineTo(.358,-.439)
  skin.bezierCurveTo(.192,-.363,-.163,-.363,-.374,-.437)
  skin.lineTo(-.405,-.345)
  skin.bezierCurveTo(-.226,-.15,-.211,.163,-.398,.35)
  skin.closePath()
  g.add(new T.Mesh(new T.ExtrudeGeometry(skin,{depth:.013,bevelEnabled:false,curveSegments:6}),
    new T.MeshLambertMaterial({color:0xd29452})))
  for(const [x,y] of hems)rod(g,walnut,[x,y,-.003],[x,y,.016],.012)
  for(let i=0;i<23;i++){
    const x=.202*sin(1.7*i),y=.318*cos(i*.61)
    rod(g,i%3?0xc28549:0xe6b476,[x,y,.013],[x+.015,y+.047,.013],.003,.001)
  }
})
props.tailRack=fixed(g=>{
  for(const s of [-1,1]){
    rod(g,walnut,[s*.528,0,0],[s*.528,1.772,0],.042,.029)
    box(g,oak,[s*.528,.031,0],[.114,.062,.783])
    for(const end of [-1,1]){
      rod(g,ash,[s*.528,.046,end*.33],[s*.528,.388,0],.026)
      const y=1.072+.518*end
      rod(g,oak,[-.603,y,0],[.603,y,0],.034)
      for(let i=-1;i<=1;i++)rod(g,flax,[s*.528,y+i*.019-.006,0],[s*.528,y+i*.019+.006,0],.047)
    }
  }
})
props.tailBeam=fixed(g=>{
  box(g,oak,[0,0,-.064],[.43,.683,.107])
  for(const s of [-1,1]){
    rod(g,walnut,[s*.17,.232,-.097],[s*.259,-.475,-.899],.039,.056)
    rod(g,ash,[s*.17,-.262,-.084],[s*.213,-.914,-.426],.039,.05)
  }
})
props.tailFlesher=fixed(g=>{
  box(g,steel,[0,0,.023],[.371,.028,.046])
  box(g,0xbdb99f,[0,-.013,.006],[.37,.012,.013])
  for(const s of [-1,1]){
    rod(g,steel,[s*.173,0,.017],[s*.21,0,.07],.012)
    rod(g,oak,[s*.207,0,.07],[s*.341,0,.07],.022)
    rod(g,walnut,[s*.33,0,.07],[s*.345,0,.07],.025)
  }
})
actions.push({
  id:'tail-scrape',name:'Scrape a hide',category:craft,stance:'stand',duration:2.18,mode:'loop',
  events:[{at:.141,name:'press edge'},{at:.49,name:'draw down'},{at:.63,name:'lift blade'}],breaks:[0,.719],
  sample(p,t){
    const center:V=[0,.953,.525],tilt:V=[-.776,0,0]
    const draw=pulse(t,.141,.546,.626,.97)
    const lift=1-pulse(t,0,.141,.553,.719)
    put(p,'tailBeam',center,tilt)
    put(p,'tailHide',center,tilt).scale=[.79,.73,1]
    const edge=point(center,tilt,[.021*sin(t*tau),.19-.387*draw,.015+.085*lift])
    put(p,'tailFlesher',edge,[tilt[0]-.249*lift,0,0],[-.268,0,.07],[.268,0,.07])
    p.body=[.214+.366*draw,.036*sin(t*tau),-.056*draw]
    p.pelvis[1]-=.067*draw
    p.head=[.319-.136*draw,-.055*sin(t*tau),0]
    p.target=edge
  }
},{
  id:'tail-stretch',name:'Stretch a hide on a frame',category:craft,stance:'stand',duration:4.22,mode:'once',
  events:[{at:.204,name:'grasp edge'},{at:.476,name:'stretch'},{at:.677,name:'hold tension'},{at:.811,name:'let go'}],
  breaks:[.091,.9],
  sample(p,t){
    put(p,'tailRack',[0,0,.602])
    const spread=ease((t-.248)/.281),tension=pulse(t,.318,.479,.67,.789)
    const scale:V=[.699+.301*spread+.081*tension,.783+.217*spread,1]
    const center:V=[0,1.063+.018*spread,.573]
    const hide=put(p,'tailHide',center)
    hide.scale=scale
    for(const [i,[x,y]] of hems.entries()){
      const eye=add(center,[x*scale[0],y*scale[1],0])
      const post:V=[Math.sign(x)*.528,1.072+(Math.abs(y)>.25?.518*Math.sign(y):0),.602]
      thread(p,eye,post,.022+.086*(1-spread),'lace'+i,true)
    }
    const grip=pulse(t,.019,.204,.811,.994)
    for(const s of [-1,1]){
      const corner:V=[s*.342*scale[0],.391*scale[1],-.026]
      const reach=lerp(s<0?p.right:p.left,add(center,corner),grip)
      reach[0]+=.107*s*sin(grip*PI)
      if(s<0)p.right=reach
      else p.left=reach
    }
    p.body=[.071+.103*grip-.091*tension,.034*sin(t*tau),.027*sin(tau*t)]
    p.head=[-.127-.089*grip,.368*sin(t*tau),.042*cos(t*tau)]
    p.target=add(center,[0,.39*scale[1],0])
  }
})

props.tailBundle=fixed(g=>{
  for(let i=0;i<4;i++){
    const r=.158-.034*i
    rod(g,[navy,blue,0x739498,0x345767][i],[-.328-.003*i,0,0],[.328+.003*i,0,0],r)
  }
  box(g,blue,[0,.081,.113],[.667,.141,.036],[-.42,0,0])
  for(const s of [-1,1])box(g,flax,[s*.26,.081,.133],[.017,.139,.006],[-.42,0,0])
  for(let i=0;i<24;i++){
    const ring=(a:number):V=>[0,.168*cos(a),.168*sin(a)]
    rod(g,flax,ring(tau*i/24),ring(tau*(i+1)/24),.011)
  }
})
props.tailKnot=fixed(g=>{
  for(const s of [-1,1]){
    ball(g,ash,[s*.012,0,0],[.024,.015,.027])
    rod(g,flax,[s*.028,.013,-.022],[s*.0001,.019,.015],.01)
  }
})
actions.push({
  id:'tail-rope',name:'Tie a rope around a bedroll',category:craft,stance:'knees',duration:3.66,mode:'once',
  focus:[0,.55,.273],events:[{at:.227,name:'cross ends'},{at:.468,name:'tuck'},{at:.696,name:'cinch'},{at:.825,name:'release'}],
  breaks:[.073,.85],
  sample(p,t){
    const knot:V=[0,.337,.479]
    const tighten=pulse(t,.503,.717,.79,.995)
    const cross=pulse(t,.052,.252,.372,.554)
    put(p,'tailBundle',[0,.169,.479])
    const k=.1+.9*ease((t-.263)/.225)
    put(p,'tailKnot',knot).scale=[k,k,k]
    for(const s of [-1,1]){
      const tip=keys(t,[0,[s*.217,.537,.493]],[.253,[-s*.076,.498+s*.077,.481+s*.064]],
        [.448,[s*.052,.447,.476+s*.077]],[.696,[s*.324,.41,.464]],[.825,[s*.32,.406,.469]],
        [.956,[s*.304,.334,.426]])
      thread(p,knot,tip,.018+.053*cross,'end'+s,true)
      const tail=add(tip,[s*.041,-.042,-.017])
      span(p,'tailCord','tail'+s,tip,tail)
      const palm=lerp(tip,[s*.259,.496,.213],ease((t-.825)/.153))
      if(s<0)p.right=palm
      else p.left=palm
    }
    p.body=[.676+.152*cross-.254*tighten,.072*sin(tau*t),.046*cross]
    p.head=[.103+.133*tighten,-.161*sin(tau*t),.065*cross]
    p.target=knot
  }
})

// Reconstruct the bend from the same end target and pole as the rig.
// The moving bandage is laid directly on the forearm or shin, even
// during the small shifts of weight that accompany each turn.
function bend(start:V,end:V,pole:V,a:number,b:number){
  const line=sub(end,start),d=hypot(...line)
  const projected=(a*a-b*b+d*d)/(2*d)
  const up=unit(cross(cross(line,pole),line))
  return add(lerp(start,end,projected/d),times(up,Math.sqrt(Math.max(0,a*a-projected*projected))))
}
props.tailRest=fixed(g=>{
  box(g,oak,[0,.18,0],[.312,.045,.336])
  for(const s of [-1,1]){
    box(g,walnut,[s*.117,.079,0],[.044,.158,.307])
    box(g,ash,[s*.117,.201,0],[.024,.005,.141])
  }
})
props.tailStrip=fixed(g=>{
  box(g,linen,[0,0,0],[.062,.009,1])
  box(g,0xb9976b,[-.026,0,0],[.005,.011,1])
})
props.tailRoll=fixed(g=>{
  rod(g,linen,[-.033,0,0],[.033,0,0],.043)
  rod(g,0xcda67d,[-.034,0,0],[.034,0,0],.021)
  rod(g,walnut,[-.035,0,0],[.035,0,0],.01)
})
function dress(p:Pose,t:number,leg:boolean){
  const work=pulse(t,.025,.179,.842,.999)
  const progress=ease((t-.184)/.59)
  const press=pulse(t,.741,.812,.847,.963)
  const wobble=sin(tau*t*2)
  let center:V,axis:V
  if(leg){
    seated(p)
    p.footR=[-.228,.303,.476]
    p.bootR=[0,-.031,0]
    put(p,'tailRest',[-.228,0,.531])
    p.body=[.368+.387*work+.034*wobble,-.149*work,.123*work]
    p.head=[.209-.11*work,-.184*work,.039*wobble]
    const knee=bend(add(p.pelvis,[-.108,0,0]),p.footR,p.kneeR,.443,.443)
    axis=unit(sub(p.footR,knee))
    center=add(knee,times(axis,.177))
    p.left=lerp(p.left,add(knee,[.089,.049,.027]),work)
  }else{
    p.body=[.126+.029*wobble,-.059*work,.042*work]
    p.head=[.176+.226*work,-.052+.108*work,.105*work]
    p.elbowL=[.96,-.71,-.342]
    p.left=lerp([.126,1.018,.332],[-.079,1.211+.019*wobble,.416],work)
    const shoulder=point(p.pelvis,p.body,[.23,.432,-.012])
    const elbow=bend(shoulder,p.left,p.elbowL,.313,.336)
    axis=unit(sub(p.left,elbow))
    center=add(elbow,times(axis,.19))
  }
  const u=unit(cross(axis,[0,0,1])),v=cross(u,axis)
  const radius=leg?.113:.065
  const arc=(f:number,offset=0):V=>{
    const a=(leg?.44:1.44)+tau*1.62*f
    const along=times(axis,(f-.5)*(leg?.077:.038))
    const radial=add(times(u,cos(a)),times(v,sin(a)))
    return add(add(center,along),times(radial,radius+.008*f+offset))
  }
  const turns=progress*28
  for(let i=0;i<turns;i++){
    span(p,'tailStrip','wrap'+i,arc(i/28),arc(Math.min(i+1,turns)/28),axis)
  }
  const edge=arc(progress)
  const reach=arc(progress,.077-.028*press)
  const rest:V=leg?[-.342,.717,.213]:[-.253,1.083,.379]
  const palm=lerp(rest,reach,work)
  const rollRot=along(sub(edge,reach),axis)
  const wrap=put(p,'tailRoll',palm,rollRot,zero)
  const size=1-.38*progress
  wrap.scale=[1,size,size]
  if(t<.817)span(p,'tailStrip','feed',palm,edge,axis)
  p.target=center
}
actions.push({
  id:'tail-arm',name:'Bandage a forearm',category:firstAid,stance:'stand',duration:4.64,mode:'once',
  events:[{at:.179,name:'place dressing'},{at:.476,name:'wrap wrist'},{at:.812,name:'press end'}],breaks:[.066,.884],
  sample(p,t){dress(p,t,false)}
},{
  id:'tail-leg',name:'Bandage a lower leg',category:firstAid,stance:'bench',duration:5.14,mode:'once',focus:[0,.684,.114],
  events:[{at:.179,name:'brace knee'},{at:.485,name:'wrap shin'},{at:.812,name:'press end'}],breaks:[.062,.918],
  sample(p,t){dress(p,t,true)}
})
