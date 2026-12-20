import {camp} from './warmth'
import {base,rise} from './base'
import {ease,keys,lerp,point,put} from './motion'
import {ball,box,fixed,rod,type Builder} from './models'
import type {Clip,Pose,V} from './types'

// Folded wool between the narrow shoulder blades and the laced mattress.
// Several shallow folds keep the edges soft against the hand-stitched hem.
export const props:Record<string,Builder>={
  'rest-wool':fixed(g=>{
    box(g,0x3f5851,[0,.008,0],[1.04,.022,.86])
    box(g,0x657e70,[0,.029,-.019],[1.034,.025,.805])
    box(g,0x779284,[0,.045,-.067],[1.02,.019,.693])
    for(const side of [-1,1]){
      const x=side*.461
      for(const d of [-.026,0,.019])box(g,d===0?0x673e2b:0xe3c584,[x+d*side,.055,-.067],[d===0?.023:.008,.003,.687])
      for(let i=0;i<18;i++)rod(g,0xcdbd99,[.51*side,.049,i*.037-.39],[.515*side,.032,i*.037-.399],.0021)
    }
  }),
  'rest-pillow':fixed(g=>{
    ball(g,0x657261,[0,.017,0],[.344,.055,.176])
    for(const s of [-1,1]){
      ball(g,0x839581,[s*.263,.021,0],[.097,.05,.169])
      rod(g,0x584737,[s*.205,.044,-.153],[s*.205,.065,.114],.011)
    }
  })
}
const {sin,cos,PI}=Math
const tau=PI*2
const category='Rest'
const seat:V=[0,0,-.26], bedView:V=[0,.74,-1.12]
const palmR:V=[-.78,-.86,-.55],palmL:V=[.78,-.86,-.55]
const ramp=(t:number,start:number,end:number)=>ease((t-start)/(end-start))
const pulse=(t:number,start:number,peak:number,end:number)=>ramp(t,start,peak)-ramp(t,peak,end)
function bed(p:Pose){
  put(p,'bed',seat)
  put(p,'rest-wool',[0,.459,-1.342])
}

function sitDown(p:Pose,from:'bench'|'edge'|'sit',t:number){
  const floor=from==='sit',bedside=from==='edge'
  const settled=floor?.73:.85
  // Reverse the weight transfer, but look for the support before committing.
  rise(p,from,1-ramp(t,.08,settled))
  p.head[1]-=(bedside?.55:.42)*pulse(t,0,.14,.42)
  p.head[0]+=.27*pulse(t,0,.21,.61)
  p.body[1]-=.106*pulse(t,0,.12,.4)
  const exhale=pulse(t,settled-.06,settled+.06,1)
  p.body[0]+=.042*exhale
  p.head[0]+=.093*exhale
  if(floor){
    const fire:V=[.09,0,1.229]
    camp(p,t,fire[0],fire[2])
    p.target=[fire[0],.27,fire[2]]
    const warmth=ramp(t,.73,.97)
    p.body[0]+=.202*warmth
    p.head[0]+=.08*warmth
    p.left=lerp(p.left,[.239,.524,.467],warmth)
    p.elbowL=lerp(p.elbowL??palmL,[1,-.13,-.27],warmth)
  }else{
    if(bedside)bed(p)
    else put(p,'bench',seat)
    p.target=[0,.46,-.24]
  }
}

function relax(p:Pose,t:number){
  // The supporting palm stays planted. Unwind the far shoulder, take in
  // the view, then sink back over the supporting arm.
  const look=pulse(t,.09,.42,.82),breath=sin(tau*t),easeBack=pulse(t,.32,.69,.97)
  p.pelvis[0]=-.022*easeBack
  p.body=[-.19-.156*easeBack+.032*breath,.045+.167*look,.088+.04*easeBack]
  p.head=[.15-.32*look+.12*easeBack,.5*look-.09*breath,-.042-.073*look]
  p.right=[-.407,.068,-.325]
  p.left=[.272+.016*look,.608+.019*easeBack,.198-.055*easeBack]
  p.elbowL=[.8,-.34,-.38]
  p.bootR[1]+=.166*pulse(t,.37,.58,.86)
  p.target=p.right
}

// The bed's foot is at z=-.106, its ticking at .46, and the pillow at .58.
// Use a longer neck angle on the pillow than on the rolled wool blanket.
function inBed(p:Pose,t:number){
  base(p,'sleep',0)
  const breath=sin(tau*t)-.16*sin(2*tau*t),drift=1-cos(tau*t)
  p.pelvis=[0,.642,-1.314]
  p.body=[-1.397+.022*breath,0,0]
  p.head=[.101-.019*breath,-.312-.056*drift,.039+.017*breath]
  p.footR=[-.2,.594,-.451]
  p.footL=[.193,.599,-.477]
  p.bootL[2]+=.045*drift
  p.right=point(p.pelvis,p.body,[-.054,.158,.211+.009*breath])
  p.left=point(p.pelvis,p.body,[.056,.277,.213+.011*breath])
  p.elbowR=[-.76,-1,.19]
  p.elbowL=[.76,-1,.22]
  p.target=[0,.577,-2.03]
  bed(p)
}

// Hands take turns supporting the body as the hips move away from the
// footboard. Each boot must clear the frame before it crosses the mattress.
function recline(p:Pose,t:number){
  inBed(p,0)
  p.pelvis=keys(t,[0,[0,.55,-.24]],[.116,[-.027,.579,-.275]],[.315,[.02,.651,-.571]],
    [.485,[.033,.603,-.81]],[.658,[-.015,.641,-1.062]],[.817,p.pelvis])
  p.body=keys(t,[0,[.235,0,0]],[.11,[-.075,-.045,.033]],[.325,[-.522,.087,.077]],
    [.478,[-.337,-.066,-.039]],[.709,[-.779,-.095,.05]],[.918,[-1.349,.02,.014]],[1,p.body])
  p.head=keys(t,[0,[.071,0,0]],[.12,[.29,-.24,.015]],[.361,[.447,.054,0]],
    [.691,[.399,-.025,0]],[.9,[.235,-.1,.014]],[1,p.head])
  p.footR=keys(t,[0,[-.174,.1,.115]],[.09,[-.174,.1,.115]],[.215,[-.212,.489,.217]],
    [.304,[-.216,.733,.092]],[.485,[-.19,.605,-.308]],[.666,[-.184,.593,-.336]],[.848,p.footR])
  p.footL=keys(t,[0,[.161,.1,.18]],[.142,[.161,.1,.18]],[.261,[.204,.453,.219]],
    [.362,[.25,.713,.135]],[.54,[.211,.606,-.268]],[.758,[.214,.619,-.431]],[.925,p.footL])
  p.bootR=keys(t,[0,[0,-.077,0]],[.114,[0,-.09,0]],[.342,[-.73,-.13,-.15]],[.854,p.bootR])
  p.bootL=keys(t,[0,[0,.072,0]],[.159,[0,.105,0]],[.412,[-.73,.13,.15]],[.935,p.bootL])
  p.kneeR=lerp([-.05,0,1],p.kneeR,ramp(t,.03,.271))
  p.kneeL=lerp([.05,0,1],p.kneeL,ramp(t,.08,.302))
  p.right=keys(t,[0,[-.343,.519,-.18]],[.11,[-.396,.667,-.359]],[.21,[-.409,.52,-.684]],
    [.447,[-.409,.52,-.684]],[.565,[-.466,.685,-.978]],[.67,[-.442,.571,-1.321]],
    [.775,[-.442,.571,-1.321]],[.901,[-.348,.815,-1.426]],[1,p.right])
  p.left=keys(t,[0,[.343,.519,-.18]],[.143,[.343,.519,-.18]],[.264,[.448,.736,-.551]],
    [.373,[.449,.554,-.962]],[.56,[.449,.554,-.962]],[.674,[.48,.699,-1.236]],
    [.768,[.428,.571,-1.386]],[.85,[.398,.795,-1.55]],[1,p.left])
  p.elbowR=keys(t,[0,palmR],[.17,[-1,.12,-.46]],[.69,[-1,.036,-.46]],[1,p.elbowR!])
  p.elbowL=keys(t,[0,palmL],[.212,[1,.12,-.38]],[.69,[1,.036,-.46]],[1,p.elbowL!])
}

function sleepOutside(p:Pose,t:number){
  const breath=sin(tau*t),shift=1-cos(tau*t)
  p.body[0]+=.018*breath
  p.head[1]+=.067*shift
  p.right=[-.048,.418+.016*breath,-.182]
  p.elbowR=[-.69,-1,.17]
  p.left=[.357,.098,-.023]
  p.footL[0]+=.02*shift
  p.bootL[2]+=.061*shift
  p.target=[0,.026,-.744]
  put(p,'bedroll')
  put(p,'rest-pillow',[0,.019,-.754])
}

function restless(p:Pose,t:number){
  inBed(p,0)
  // Bend the far knee to initiate a quarter turn, move the near hand
  // beside the pillow and let the torso follow the shift of weight.
  const turn=ramp(t,.18,.76)
  p.footL=keys(t,[0,p.footL],[.284,[.271,.64,-.763]],[.597,[.123,.643,-.934]],[1,[.103,.627,-.851]])
  p.bootL=keys(t,[0,p.bootL],[.467,[-.523,.123,.061]],[1,[-.735,-.154,.15]])
  p.kneeL=lerp(p.kneeL,[-.606,.99,.2],turn)
  p.pelvis=[-.066*turn,.642+.022*pulse(t,.22,.54,.89),-1.314]
  p.body[1]=-.49*turn
  p.body[0]+=.051*pulse(t,.15,.56,.87)-.045*turn
  p.head=[.098+.084*pulse(t,.083,.4,.83),-.312-.638*ramp(t,.06,.625),.032]
  p.right=keys(t,[0,p.right],[.28,[-.314,.93,-1.736]],[.56,[-.422,.795,-1.924]],[1,[-.393,.689,-1.995]])
  p.left=keys(t,[0,p.left],[.43,[.017,1.02,-1.627]],[1,[-.212,.811,-1.558]])
  p.elbowR=lerp(p.elbowR!,[-1,.09,.66],ramp(t,0,.39))
  p.elbowL=lerp(p.elbowL!,[1,-.04,.12],turn)
}

function awaken(p:Pose,t:number){
  inBed(p,0)
  const lift=pulse(t,.08,.62,1)
  p.body[0]+=.089*lift
  p.head=[.101+.18*lift,-.312+.383*ramp(t,.11,.68),.039-.036*lift]
  const face=point(p.pelvis,p.body,point([0,.562,.034],p.head,
    [-.073+.019*sin(9*tau*t),.133,.204]))
  p.right=keys(t,[0,p.right],[.23,[-.196,.97,-1.722]],[.413,face],[.601,face],
    [.804,[-.313,.885,-1.69]],[1,[-.427,.573,-1.381]])
  p.left=lerp(p.left,[.382,.574,-1.354],ramp(t,.26,.86))
  p.elbowR=lerp(p.elbowR!,[-1,-.098,.116],ramp(t,0,.19))
  p.elbowL=lerp(p.elbowL!,[1,.016,.25],ramp(t,.37,.61))
  p.bootR[2]-=.21*lift
  p.footL[2]+=.026*ramp(t,.21,.877)
}

function stretch(p:Pose,t:number){
  base(p,'edge',0)
  const open=pulse(t,.09,.474,.939), tilt=pulse(t,.389,.583,.81)
  p.body=[.235-.409*open,-.032*tilt,.121*tilt]
  p.head=[.071-.373*open+.081*tilt,.132*tilt,-.06*tilt]
  for(const side of [-1,1]){
    const palm=side<0?p.right:p.left
    const u=side<0?t:t-.034*sin(PI*t)
    const shoulder=point(p.pelvis,p.body,[side*.23,.432,-.012])
    const hand=keys(u,[0,palm],[.153,[.462*side,.918,.082]],[.318,[.39*side,1.282,.108]],
      [.474,[shoulder[0]+side*.097,shoulder[1]+.606,shoulder[2]-.018]],
      [.612,[shoulder[0]+side*.135,shoulder[1]+.602,shoulder[2]-.041]],
      [.779,[side*.662,1.266,-.201]],[.92,[side*.396,.827,-.066]],[1,palm])
    const pole=lerp(side<0?palmR:palmL,[side,-.32,-.57],ramp(u,0,.2)-ramp(u,.8,1))
    if(side<0){p.right=hand;p.elbowR=pole}
    else{p.left=hand;p.elbowL=pole}
  }
  p.target=[0,1.61,-.26]
  bed(p)
}

export const actions:Clip[]=[
  {id:'rest-bench',category,name:'Sit down on a bench',stance:'stand',duration:2.54,mode:'once',
    events:[{at:.45,name:'knees bent'},{at:.62,name:'seat contact'},{at:.85,name:'settled'}],
    breaks:[.08,.85],sample(p,t){sitDown(p,'bench',t)}},
  {id:'rest-fire',category,name:'Sit down by the fire',stance:'stand',duration:3.68,mode:'once',
    focus:[0,.766,.361],events:[{at:.51,name:'brace palm'},{at:.73,name:'settled'},{at:.97,name:'reach for warmth'}],
    breaks:[.08,.73],sample(p,t){sitDown(p,'sit',t)}},
  {id:'rest-ground',category,name:'Rest on the ground',stance:'sit',duration:6.48,mode:'hold',
    focus:[0,.463,.155],events:[{at:.42,name:'look out'},{at:.69,name:'lean back'}],
    breaks:[.23,.69,.91],sample:relax},
  {id:'rest-edge',category,name:'Sit on the edge of the bed',stance:'stand',duration:2.71,mode:'once',
    events:[{at:.53,name:'hands brace'},{at:.62,name:'seat contact'},{at:.85,name:'settled'}],
    breaks:[.08,.85],sample(p,t){sitDown(p,'edge',t)}},
  {id:'rest-lower',category,name:'Lie back on the bed',stance:'edge',duration:4.15,mode:'once',
    focus:[0,.736,-.826],events:[{at:.21,name:'plant hand'},{at:.54,name:'heels on bed'},{at:.945,name:'head on pillow'}],
    breaks:[.485,.96],sample:recline},
  {id:'rest-bed',category,name:'Sleep in bed',stance:'sleep',duration:4.98,mode:'hold',focus:bedView,
    events:[{at:.29,name:'inhale'},{at:.71,name:'exhale'}],breaks:[.29,.71],sample:inBed},
  {id:'rest-bedroll',category,name:'Sleep on a bedroll',stance:'sleep',duration:4.42,mode:'hold',
    focus:[0,.3,.04],events:[{at:.25,name:'inhale'},{at:.75,name:'exhale'}],
    breaks:[.25,.75],sample:sleepOutside},
  {id:'rest-shift',category,name:'Shift in sleep',stance:'sleep',duration:3.87,mode:'once',focus:bedView,
    events:[{at:.284,name:'draw knee'},{at:.56,name:'roll shoulder'},{at:.91,name:'settle'}],
    breaks:[.91],sample:restless},
  {id:'rest-wake',category,name:'Wake and rub eyes',stance:'sleep',duration:3.59,mode:'once',focus:bedView,
    events:[{at:.414,name:'rub eyes'},{at:.601,name:'release'},{at:.97,name:'brace palm'}],
    breaks:[.8],sample:awaken},
  {id:'rest-up',category,name:'Sit up in bed',stance:'sleep',duration:3.75,mode:'once',focus:[0,.736,-.826],
    events:[{at:.223,name:'press down'},{at:.515,name:'sit upright'},{at:.91,name:'feet planted'}],
    breaks:[.515,.91],sample(p,t){
      const up=ramp(t,.04,.957)
      recline(p,1-up)
      const waking=1-ramp(t,0,.26)
      p.head[0]+=.236*pulse(t,.01,.206,.45)
      p.head[1]+=.383*waking
      p.footL[2]+=.026*waking
      p.right=lerp(p.right,[-.427,.573,-1.381],waking)
      p.left=lerp(p.left,[.382,.574,-1.354],waking)
      p.elbowR=lerp(p.elbowR!,[-1,-.098,.116],waking)
      p.elbowL=lerp(p.elbowL!,[1,.016,.25],waking)
    }},
  {id:'rest-stretch',category,name:'Stretch after waking',stance:'edge',duration:4.17,mode:'once',
    events:[{at:.32,name:'shoulders open'},{at:.526,name:'stretch'},{at:.94,name:'release'}],
    breaks:[.94],sample:stretch},
  {id:'rest-stand',category,name:'Stand after resting',stance:'edge',duration:3.18,mode:'once',
    events:[{at:.393,name:'push up'},{at:.794,name:'standing'},{at:.951,name:'look ahead'}],
    breaks:[.179,.794],sample(p,t){
      rise(p,'edge',ramp(t,.141,.794))
      p.body[0]+=.063*pulse(t,.012,.121,.247)-.055*pulse(t,.738,.854,1)
      p.head[0]+=.23*pulse(t,0,.22,.425)-.217*pulse(t,.631,.82,1)
      p.head[1]+=.296*pulse(t,.779,.903,1)
      p.target=[0,.46,-.179]
      bed(p)
    }}
]
