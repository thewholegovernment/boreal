import * as T from 'three'
import {ball,fixed,type Builder} from './models'
import {clamp,ease,keys,lerp,point,put} from './motion'
import type {Clip,Pose,V} from './types'

const {PI,sin,cos}=Math
const wave=(t:number)=>sin(2*PI*t)
const ramp=(t:number,a:number,b:number)=>ease((t-a)/(b-a))
const pulse=(t:number,a:number,b:number,c:number)=>ramp(t,a,b)-ramp(t,b,c)
const span=(t:number,a:number,b:number,c:number,d:number)=>ramp(t,a,b)-ramp(t,c,d)
const zero:V=[0,0,0]
const local=(p:Pose,v:V)=>point(p.pelvis,p.body,v)
const face=(p:Pose,v:V)=>local(p,point([0,.562,.034],p.head,v))

export const props:Record<string,Builder>={
  'coat-snow':fixed(g=>{
    ball(g,0xe0eeff,[0,0,0],[.03,.016,.023])
    ball(g,0xeef8ff,[.022,.005,.009],[.018,.013,.013])
    ball(g,0xc3d8ec,[-.016,-.002,-.017],[.013,.01,.02])
  }),
  'cold-mist':g=>{
    const shape=new T.SphereGeometry(1,9,6)
    const mat=new T.MeshBasicMaterial({color:0xe0f2ff,transparent:true,opacity:.15,depthWrite:false})
    for(let i=0;i<4;i++){
      const puff=new T.Mesh(shape,mat)
      puff.scale.set(.078,.048,.055)
      puff.position.set(.039*cos(i*2),.032*sin(i*2),i*.03)
      g.add(puff)
    }
  }
}

// The loose arms move with the shoulders but still hang toward the floor.
// Keep elbow directions in the actor's frame when turning to the side.
function torso(p:Pose,body:V,head:V,lower=0,shift=0){
  p.body=body
  p.head=head
  p.pelvis[0]+=shift
  p.pelvis[1]-=lower
  for(const side of [-1,1]){
    const shoulder=local(p,[side*.23,.432,-.012])
    const rest=point(shoulder,[0,body[1],0],[side*.101,-.612,.085+.022*side*sin(body[1]*3)])
    const pole=point(zero,body,[side*.73,-.91,-.49])
    if(side<0){p.right=rest;p.elbowR=pole}
    else{p.left=rest;p.elbowL=pole}
  }
  p.target=face(p,[0,.102,.75])
}

// Swing the wrist out around the coat on the way to and from a contact.
function touch(p:Pose,side:-1|1,goal:V,amount:number,arc=.19,pole?:V){
  const right=side<0, hand=lerp(right?p.right:p.left,goal,amount)
  const lift=sin(PI*amount)
  const out=point(zero,p.body,[side*.066*lift,0,lift*arc])
  for(let i=0;i<3;i++)hand[i]+=out[i]
  if(right)p.right=hand
  else p.left=hand
  if(pole){
    const hint=lerp([side*.73,-.91,-.49],pole,amount)
    if(right)p.elbowR=point(zero,p.body,hint)
    else p.elbowL=point(zero,p.body,hint)
  }
  p.target=goal
}

function shiver(p:Pose,t:number,severe:boolean){
  const grip=pulse(t,.016,.21,.46)+.78*pulse(t,.487,.714,.992)
  const tremor=(.14+.86*grip)*(wave(14*t)+.28*wave(19*t+.1))
  const breath=wave(t)
  if(severe){
    torso(p,[.26+.114*grip+.029*tremor,.127*breath,.054*tremor-.052],
      [.245+.19*grip+.047*wave(14*t-.11),-.21*breath,.052*tremor],
      .054+.043*grip+.009*tremor,.028*breath)
    p.right=local(p,[.19,.357+.031*tremor,.148])
    p.left=local(p,[-.171,.219+.022*tremor,.157])
    p.elbowR=point(zero,p.body,[-.27,-1,.51])
    p.elbowL=point(zero,p.body,[.22,-1,.36])
  }else{
    torso(p,[.094+.057*grip+.013*tremor,.052*breath,.021*tremor],
      [.022+.073*grip-.011*tremor,-.16*breath,-.029*tremor],.009+.009*grip+.004*tremor)
    p.right=local(p,[-.289,-.118+.045*grip+.018*tremor,.168+.028*grip])
    p.left=local(p,[.286,-.141+.037*grip-.014*tremor,.139+.028*grip])
  }
  p.target=local(p,[0,.433,.19])
}

function rub(p:Pose,t:number){
  const friction=wave(t*4-.18+.046*wave(t)), returnStroke=wave(t*4-.36+.046*wave(t))
  torso(p,[.18+.039*wave(t*2),.11*wave(t),-.045*friction],[.08-.029*friction,-.16*wave(t),.026*friction],.025)
  p.right=local(p,[.198+.03*friction,.347+.088*friction,.145+.013*friction])
  p.left=local(p,[-.181-.014*returnStroke,.203+.079*returnStroke,.165])
  p.elbowR=point(zero,p.body,[-.32,-1,.49])
  p.elbowL=point(zero,p.body,[.39,-1,.34])
  p.target=p.right
}

function cup(p:Pose,t:number){
  const raise=span(t,.015,.21,.754,.98)
  const exhale=pulse(t,.183,.315,.474)+pulse(t,.49,.623,.77)
  torso(p,[.04+.131*raise+.065*exhale,.066*raise,.021*wave(t)],
    [-.078+.183*raise+.07*exhale,-.093*raise,.01*wave(2*t)],.021*raise+.009*exhale)
  for(const side of [-1,1] as const){
    const hand=face(p,[side*.061,.013-.021*exhale+.008*side,.238+.013*exhale])
    touch(p,side,hand,raise,.142,[side*.29,-1,.08])
  }
  p.target=face(p,[0,.04,.192])
  for(const start of [.212,.536]){
    const age=clamp((t-start)/.288)
    if(age<=0||age>=1)continue
    const at=face(p,[.093*age,.062+.314*age*age,.287+.264*age])
    const mist=put(p,'cold-mist',at,[-.4,age,.49*age],undefined,undefined,'mist'+start)
    const r=sin(age*PI)
    mist.scale=[r,r,.66*r]
  }
}

function brush(p:Pose,t:number){
  const shoulder=pulse(t,.015,.251,.454)
  const breast=pulse(t,.451,.603,.871)
  torso(p,[.048+.108*shoulder+.189*breast,-.283*shoulder+.238*breast,.105*shoulder-.077*breast],
    [-.072+.397*shoulder+.517*breast,.702*shoulder-.418*breast,.05*breast],.027*breast)
  const start=local(p,[.211,.505,.014])
  const sleeve=keys(t,[.126,[.131,.54,.236]],[.206,[.204,.506,.057]],
    [.294,[.347,.318,.09]],[.342,[.253,.406,.189]],[.39,[.227,.414,.102]],[.468,[.346,.225,.139]])
  touch(p,-1,local(p,sleeve),span(t,.01,.162,.439,.622),.23,[-.5,-.4,.56])
  const hem=keys(t,[.525,[-.171,.421,.185]],[.571,[-.142,.37,.136]],
    [.693,[-.157,.116,.158]],[.753,[-.058,.255,.199]],[.826,[-.118,.028,.167]])
  touch(p,1,local(p,hem),span(t,.398,.554,.794,.998),.167,[.48,-.7,.42])
  p.target=t<.492?start:local(p,hem)
  for(let i=0;i<7;i++){
    const upper=i<4
    const hit=(upper?.206:.568)+(i%4)*.011
    const age=clamp((t-hit)/.144)
    if(age===1)continue
    const v=upper?local(p,[.18+.032*i,.519-.01*i,.018+.022*sin(i)]):
      local(p,[-.094-.018*(i-4),.36-.044*(i-4),.155+.021*cos(i)])
    v[0]+=(upper?1:-1)*age*(.089+.181*sin(i*2)**2)
    v[1]+=.18*age-1.163*age*age
    v[2]+=age*(.176+.12*cos(i))
    const flake=put(p,'coat-snow',v,[i*age,age*7,i*.27],undefined,undefined,'snow'+i)
    const size=(1-ramp(age,.6,1))*(.79+.18*cos(i))
    flake.scale=[size,size,size]
  }
}

function hunch(p:Pose,t:number){
  const bite=.67*pulse(t,.05,.231,.52)+pulse(t,.47,.61,.951)
  torso(p,[.298+.179*bite,.334+.172*bite,-.07-.112*bite],
    [.24+.096*bite,.243-.225*bite,-.105],.052+.048*bite,-.043*bite)
  p.right=local(p,[-.067,.456+.051*bite,.205])
  p.left=local(p,[-.112,.176+.045*bite,.183])
  p.elbowR=point(zero,p.body,[-.214,-1,.17])
  p.elbowL=point(zero,p.body,[.39,-1,.03])
  p.target=p.right
}

function wind(p:Pose,t:number){
  const gust=span(t,.036,.207,.571,.97),flinch=pulse(t,.086,.197,.371)+.68*pulse(t,.445,.527,.69)
  const arm=span(t,.04,.183,.712,.976)
  torso(p,[.06+.155*gust-.105*flinch,.281*gust,-.216*gust-.084*flinch],
    [-.06+.067*gust+.209*flinch,.437*gust,.124*gust],.047*gust,.046*flinch)
  touch(p,1,local(p,[.462+.168*flinch,.03+.153*flinch,-.013]),gust,.06)
  touch(p,-1,local(p,[.09-.065*flinch,.667+.051*flinch,.414-.098*flinch]),arm,.165,[-1,-.29,.5])
}

function lean(p:Pose,t:number){
  const gust=pulse(t,.023,.158,.466)+.74*pulse(t,.453,.624,.936)
  p.footL=[.191,.1,.276]
  p.footR=[-.171,.1,-.316]
  torso(p,[.434+.186*gust,.102-.091*gust,.037+.069*wave(t)],
    [-.37+.123*gust,.095*wave(t),-.09*wave(t)],.089+.055*gust,-.028*wave(t))
  p.pelvis[2]=.088-.078*gust
  p.right=local(p,[-.457-.085*gust,.061+.098*gust,.344+.042*gust])
  p.left=local(p,[.359+.084*gust,-.107+.03*gust,-.028-.097*gust])
  p.target=local(p,[0,.41,.811])
}

function rain(p:Pose,t:number){
  const glance=pulse(t,.028,.184,.317), duck=span(t,.189,.344,.676,.969)
  const spatter=.086*wave(6*t)*duck
  torso(p,[.055-.164*glance+.248*duck+spatter*.39,.197*duck,.057*glance+spatter],
    [-.06-.548*glance+.223*duck+spatter,-.279*duck,.093*duck],.064*duck)
  touch(p,-1,local(p,[-.497,.044+.045*duck,.319]),span(t,.028,.201,.47,.88),.05)
  const hood=face(p,[.062,.384,.053+.032*wave(t*2)])
  touch(p,1,hood,span(t,.19,.389,.733,.995),.212,[1,.24,.18])
  if(t<.224)p.target=p.right
}

function wipe(p:Pose,t:number){
  const across=ramp(t,.276,.647), brace=span(t,.046,.201,.706,.982)
  torso(p,[.042+.148*brace,.181*brace-.248*across*brace,.048*brace],
    [-.072+.144*brace,brace*(.196-.377*across),.149*brace*(1-2*across)],.013*brace)
  const arc=sin(PI*across)
  const palm=face(p,[.139-.324*across,.138-.069*across,.192+.067*arc])
  touch(p,-1,palm,span(t,.021,.261,.653,.926),.218,[-1,-.43,.4])
  p.right[0]-=.126*pulse(t,.655,.827,.954)
}

function sun(p:Pose,t:number){
  const gaze=span(t,.018,.291,.747,.968), turn=pulse(t,.252,.632,.884)
  torso(p,[.052-.108*gaze,.211*gaze-.408*turn,.052*gaze],
    [-.089-.186*gaze,.203*gaze-.471*turn,.041*turn],.009*gaze,.044*turn)
  touch(p,1,local(p,[.237,.11,.052]),span(t,.187,.401,.683,.932),.04,[1,-.14,-.24])
  touch(p,-1,face(p,[-.082,.183,.248]),span(t,.062,.241,.744,.998),.162,[-1,-.184,.417])
}

function look(p:Pose,t:number){
  // The gaze flicks ahead of the torso. The second look is held as if
  // something behind the traveller has caught his attention.
  const right=span(t,.024,.127,.239,.373),left=span(t,.346,.498,.706,.919)
  const twist=.473*span(t,.393,.592,.742,.993)-.221*span(t,.064,.185,.28,.396)
  torso(p,[.04+.044*left,twist,.044*twist],
    [-.077-.132*right+.117*left,.972*left-.747*right,-.076*left],.016*left,.122*twist)
  p.right[2]+=.081*left
  p.left[0]+=.039*left
}

function examine(p:Pose,t:number){
  const bend=span(t,.103,.367,.719,.961)
  const peer=span(t,.329,.487,.613,.762)
  const track=span(t,.051,.169,.272,.659)-span(t,.387,.667,.732,.921)
  torso(p,[.047+.501*bend+.159*peer,-.197*track,.089*track],
    [-.071+.478*span(t,.012,.17,.759,.972)-.131*bend,-.427*track,.171*peer],
    .091*bend,.087*track)
  p.pelvis[2]-=.073*bend
  touch(p,-1,[p.footR[0]-.092,.745,.205],bend,.044,[-1,-.34,-.154])
  touch(p,1,[p.footL[0]+.096,.746,.241],bend,.047,[1,-.37,-.106])
  p.right[1]+=.042*sin(PI*bend)
  p.left[1]+=.042*sin(PI*bend)
  p.target=[-.516*track,0,.98-.263*peer]
}

function equipment(p:Pose,t:number){
  const heft=pulse(t,.255,.37,.499)+.72*pulse(t,.498,.611,.716)
  const check=span(t,.042,.217,.701,.921)
  torso(p,[.048+.074*check-.112*heft,.134*check-.077*heft,-.112*heft],
    [-.065+.469*check-.217*heft,.43*check-.569*heft,-.062*check],.015*check-.011*heft)
  const buckle=local(p,[.306,.027+.047*heft,-.095+.016*heft])
  touch(p,1,buckle,span(t,.058,.223,.682,.934),.05,[1,-.36,-.622])
  const strap=local(p,[-.054-.073*heft,.378+.086*heft,.199-.046*heft])
  touch(p,-1,strap,span(t,.015,.186,.733,.99),.17,[-.64,-1,.05])
}

function clothing(p:Pose,t:number){
  const collar=span(t,.02,.236,.364,.535)
  const tug=pulse(t,.574,.706,.824)+.5*pulse(t,.759,.824,.918)
  const down=span(t,.373,.598,.815,.966)
  torso(p,[.044+.13*down+.058*tug,.077*wave(t),.023*wave(t*2)],
    [-.074-.162*collar+.478*down,-.327*collar+.137*down,-.119*collar],.027*down)
  for(const side of [-1,1] as const){
    const phase=t+.026*side
    const pull=wave(phase*3)*collar
    const cloth=keys(phase,[.17,[side*.104,.484,.168]],
      [.319,[side*(.109+.019*pull),.522+.019*pull,.144]],
      [.43,[side*.144,.361,.218]],[.591,[side*.137,.107-.084*tug,.168+.036*tug]])
    touch(p,side,local(p,cloth),span(phase,.031,.177,.827,.969),.148,[side*.69,-1,0])
  }
}

function yawn(p:Pose,t:number){
  const draw=pulse(t,.015,.454,.951)
  const stretch=span(t,.077,.384,.57,.972)
  torso(p,[.052-.171*stretch,.142*stretch,-.051*stretch],
    [-.077-.292*draw+.227*pulse(t,.639,.818,.96),-.176*stretch,.027*wave(t)],.009-.014*draw)
  touch(p,1,local(p,[.713,.654+.081*draw,-.218]),stretch,.123,[1,-.076,-.69])
  touch(p,-1,face(p,[-.033,.029,.25+.014*wave(3*t)]),span(t,.113,.316,.627,.917),.172,[-.291,-1,.09])
}

function cough(p:Pose,t:number){
  const first=pulse(t,.19,.296,.44)
  const second=pulse(t,.452,.537,.71)
  const after=pulse(t,.609,.7,.951)
  const jolt=first+.81*second+.18*after
  const fold=span(t,.121,.253,.569,.966)
  torso(p,[.043+.176*fold+.261*jolt-.094*pulse(t,.025,.125,.24),-.13*fold,.069*jolt],
    [-.069+.155*fold+.167*jolt,-.164*fold,.027*fold],.037*fold+.048*jolt)
  touch(p,1,local(p,[-.011,.246-.027*jolt,.206]),span(t,.064,.281,.676,.973),.129,[.74,-.641,-.154])
  touch(p,-1,face(p,[-.047,.029,.25]),span(t,.015,.21,.645,.94),.175,[-.723,-1,.181])
}

function scratch(p:Pose,t:number){
  const bend=span(t,.039,.278,.695,.934)
  const rake=wave(4*t-.31)*span(t,.264,.354,.626,.712)
  torso(p,[.042+.056*bend,.117*bend,-.029*bend],
    [-.071+.28*bend+.023*rake,.353*bend,.194*bend+.026*rake],.019*bend,.062*bend)
  const hand=face(p,[-.175+.025*rake,.276+.029*rake,-.066+.031*rake])
  const raise=span(t,.031,.255,.735,.997)
  // The hand circles the ear instead of passing through the face.
  touch(p,-1,hand,raise,.119,[-1,.087,.044])
  p.right[0]-=.121*sin(PI*raise)
}

function stretch(p:Pose,t:number){
  const lift=span(t,.026,.32,.724,.978)
  const reach=span(t,.237,.419,.617,.794)
  const side=pulse(t,.303,.442,.534)-pulse(t,.518,.636,.745)
  torso(p,[.048-.151*reach,.039*side,.158*side],
    [-.073-.258*lift,.167*side,-.071*side],.016-.022*reach,.047*side)
  for(const arm of [-1,1] as const){
    const phase=t+arm*.012
    const final:V=[arm*(.226-.156*reach),.954+.083*reach,.109]
    const high=keys(phase,[.026,[arm*.331,-.178,.141]],
      [.176,[arm*.775,.429,.183]],[.321,final],[.723,final],
      [.872,[arm*.753,.293,.12]],[.977,[arm*.331,-.178,.141]])
    const hand=local(p,high)
    const pole=point(zero,p.body,[arm*(1-.65*lift),-.651+.647*lift,-.536])
    if(arm<0){p.right=hand;p.elbowR=pole}
    else{p.left=hand;p.elbowL=pole}
  }
  p.target=lerp(p.right,p.left,.5)
}

function shiftWeight(p:Pose,t:number){
  const shift=span(t,.023,.23,.364,.518)-span(t,.518,.697,.818,.982)
  const heel=pulse(t,.173,.296,.411)
  const settle=shift*shift
  torso(p,[.058+.019*wave(t),.118*shift,.126*shift],
    [-.071+.062*settle,-.29*shift,-.038*shift],.013*settle,.116*shift)
  // Roll through the toe on the unloaded side.
  const pitch=.211*heel
  p.bootR[0]=pitch
  p.footR[1]=.10*cos(pitch)+.233*sin(pitch)
  p.footR[2]+=.233*(1-cos(pitch))+.1*sin(pitch)
  p.kneeR=[-.051-.346*heel,0,1]
  p.left[2]+=.068*shift
  p.right[2]-=.073*shift
  p.target=shift>=0?p.footL:p.footR
}

function hips(p:Pose,t:number){
  const sway=wave(t),breath=wave(t*2-.1)
  torso(p,[.034-.042*breath,.111*sway,.076*sway],
    [-.079-.072*breath,.379*wave(t+.07),-.047*sway],.008+.005*breath,.071*sway)
  for(const side of [-1,1] as const){
    touch(p,side,local(p,[side*.232,.106+.004*breath,.057]),1,0,[side,-.161,-.391])
  }
}

type Gesture=(p:Pose,t:number)=>void
function clip(category:string,id:string,name:string,duration:number,sample:Gesture,cues:[number,string][],loop=false):Clip{
  return {category,id,name,duration,sample,stance:'stand',mode:loop?'loop':'once',
    events:cues.map(([at,name])=>({at,name})),breaks:cues.map(([at])=>at)}
}
const cold='Cold',weather='Weather',expression='Expression'
export const actions:Clip[]=[
  clip(cold,'cold-mild','Shiver slightly',3.58,(p,t)=>shiver(p,t,false),[[.21,'first chill'],[.714,'second chill']],true),
  clip(cold,'cold-severe','Shiver uncontrollably',2.86,(p,t)=>shiver(p,t,true),[[.21,'clench'],[.46,'ease'],[.714,'tremble']],true),
  clip(cold,'cold-rub','Rub arms for warmth',3.44,rub,[[.118,'upper arm'],[.231,'forearm'],[.857,'last stroke']],true),
  clip(cold,'cold-cup','Breathe into cupped hands',4.32,cup,[[.21,'cup palms'],[.315,'exhale'],[.623,'exhale again']]),
  clip(cold,'cold-brush','Brush snow off clothing',3.56,brush,[[.206,'shoulder'],[.39,'sleeve'],[.571,'coat'],[.826,'hem']]),
  clip(cold,'cold-hunch','Hunch against icy wind',4.1,hunch,[[.231,'tuck chin'],[.61,'draw in']],true),
  clip(weather,'weather-wind','Shield face from wind',3.62,wind,[[.197,'deflect gust'],[.527,'second gust']]),
  clip(weather,'weather-lean','Lean into strong wind',3.18,lean,[[.158,'brace'],[.466,'lull'],[.624,'lean in']],true),
  clip(weather,'weather-rain','React to heavy rain',3.54,rain,[[.184,'look up'],[.389,'cover head'],[.729,'uncover']]),
  clip(weather,'weather-wipe','Wipe rain from face',2.09,wipe,[[.276,'brow'],[.647,'cheek'],[.827,'flick']]),
  clip(weather,'weather-sun','Shield eyes from bright sun',4.31,sun,[[.241,'shade eyes'],[.632,'scan horizon']]),
  clip(expression,'gesture-look','Look around',4.98,look,[[.127,'glance right'],[.592,'look back']]),
  clip(expression,'gesture-examine','Examine surroundings',5.43,examine,[[.169,'notice'],[.487,'peer closer'],[.667,'follow trail']]),
  clip(expression,'gesture-equipment','Adjust satchel strap',3.28,equipment,[[.223,'grip strap'],[.37,'heft'],[.611,'settle bag']]),
  clip(expression,'gesture-clothing','Straighten clothing',3.37,clothing,[[.236,'collar'],[.591,'reach hem'],[.706,'tug']]),
  clip(expression,'gesture-yawn','Yawn',4.35,yawn,[[.316,'cover mouth'],[.454,'inhale'],[.818,'sigh']]),
  clip(expression,'gesture-cough','Cough',2.24,cough,[[.296,'cough'],[.537,'cough again'],[.7,'recover']]),
  clip(expression,'gesture-scratch','Scratch head',2.83,scratch,[[.255,'touch hair'],[.516,'scratch'],[.735,'release']]),
  clip(expression,'gesture-stretch','Stretch overhead',5.4,stretch,[[.32,'reach up'],[.442,'bend left'],[.636,'bend right']]),
  clip(expression,'gesture-shift','Shift weight',4.79,shiftWeight,[[.296,'raise heel'],[.697,'settle right']],true),
  clip(expression,'gesture-hips','Rest hands on hips',5.72,hips,[[.212,'look left'],[.734,'look right']],true),
]
