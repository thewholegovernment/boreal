// The field signs, hinged box and cord are scenery for motion study.
// Every contact is sampled from the pose, with no wildlife simulation.
import type {Clip,Pose,V} from './types'
import {ball,box,fixed,rod,type Builder} from './models'
import {ease,keys,lerp,point,put} from './motion'

const {sin,cos,PI}=Math,tau=2*PI
const zero:V=[0,0,0], low:V=[0,.55,.29]
const ash=0xc0945e, oak=0x99633b, dark=0x5a3422, iron=0x453d33, line=0xe1b973
const tracking='Tracking',trapping='Trapping'
export const actions:Clip[]=[]
export const props:Record<string,Builder>={}
const pulse=(t:number,a:number,b:number,c:number,d:number)=>ease((t-a)/(b-a))-ease((t-c)/(d-c))

// Overlapping edges break the outline of the patch. A raised clay rim
// and a dark centre keep each pad readable at the normal camera distance.
function soil(g:Parameters<Builder>[0],size:number){
  ball(g,0x735037,[0,.004,0],[size,.026,.302])
  for(let i=0;i<23;i++){
    const a=i*2.4,r=.88+.12*sin(5*a)
    const p:V=[r*size*cos(a),.013,r*.306*sin(a)]
    ball(g,[0x705037,0x80603c,0x79563c][i%3],p,[.112,.019,.084],[0,a,0])
    if(i%4===1)ball(g,0x847964,p,[.039,.029,.052],[0,a,0])
    if(i%3===1)for(let j=0;j<6;j++){
      const dir=j*2.4
      rod(g,j%3?0x797433:0x9b8f43,p,[p[0]+.079*cos(dir),.067+.052*sin(j+1),p[2]+.064*sin(dir)],.009,.001)
    }
  }
}
props.trailSign=fixed(g=>{
  soil(g,.69)
  for(let i=0;i<4;i++){
    const foot:V=[-.492+i*.326,.031,i%2?.093:-.088]
    const angle:V=[0,1.47+.26*sin(i*5),0]
    const pad=(x:number,z:number,w:number,d:number)=>{
      const c=point(foot,angle,[x,0,z])
      ball(g,0xb18358,c,[w*1.17,.009,d*1.22],angle)
      ball(g,0x331f18,[c[0],.039,c[2]],[w,.006,d],angle)
    }
    pad(0,-.032,.063,.049)
    for(let j=0;j<4;j++)pad((j-1.5)*.046,j===0||j===3?.019:.053,.018,.026)
  }
})
props.trailScrape=fixed(g=>{
  soil(g,.334)
  for(let i=0;i<9;i++){
    const a=i*2.4
    ball(g,i%2?0x4e3822:0x62452d,[.116*cos(a),.038,.126*sin(a)],[.059,.032,.081],[.22,a,0])
  }
  for(let i=0;i<3;i++)rod(g,0x432a19,[i*.039-.06,.036,-.14],[i*.039-.088,.04,.09],.009,.004)
  rod(g,dark,[-.264,.027,.17],[-.017,.055,.128],.018,.009)
  rod(g,dark,[-.029,.055,.132],[.16,.034,.193],.008,.016)
})
props.trailTuft=fixed(g=>{
  for(let i=0;i<14;i++){
    const a=2.4*i
    ball(g,i%2?0x70643a:0xa18c51,[.042*sin(a),.006+i*.002,.046*cos(a)],[.027,.011,.061],[.25,a,.18])
  }
})

actions.push({
  id:'track-prints',name:'Inspect animal tracks',category:tracking,stance:'crouch',duration:3.92,mode:'once',
  focus:[-.106,.56,.336],events:[{at:.34,name:'touch print'},{at:.55,name:'trace edge'},{at:.81,name:'look ahead'}],
  breaks:[.06,.71,.99],
  sample(p,t){
    put(p,'trailSign',[.078,0,.565],[0,-.16,0])
    const footprint=point([.078,0,.565],[0,-.16,0],[-.492,.039,-.088])
    p.target=footprint
    const lean=pulse(t,.05,.322,.558,.79),look=ease((t-.61)/.29)
    p.pelvis[0]-=.057*lean
    p.body=[.627+.591*lean-.21*look,-.197*lean+.37*look,.093*lean]
    p.head=[.178-.24*lean-.5*look,-.18+.23*ease((t-.32)/.28)+.61*look,.053*lean]
    p.left=[.303,.506-.019*lean,.29]
    const hand:V=[footprint[0],.095,footprint[2]]
    p.right=keys(t,[0,[-.312,.49,.219]],[.22,[-.487,.23,.345]],[.34,hand],
      [.55,[hand[0]+.078,.091,hand[2]+.061]],[.72,[-.423,.334,.32]],[1,[-.29,.492,.281]])
  }
},{
  id:'track-scrape',name:'Kneel over disturbed ground',category:tracking,stance:'kneel',duration:4.82,
  mode:'once',focus:[-.05,.82,.19],events:[{at:.17,name:'foot planted'},{at:.386,name:'knee down'},{at:.65,name:'brush aside'}],
  breaks:[.38,.87],
  sample(p,t){
    const patch:V=[-.245,0,.508]
    put(p,'trailScrape',patch)
    const advance=ease(t/.17),sink=ease((t-.07)/.31),trail=ease((t-.126)/.209)
    const lean=pulse(t,.361,.598,.76,.966)
    p.footL=lerp([.125,.1,.056],p.footL,advance)
    p.footL[1]+=.061*sin(advance*PI)
    p.bootL[1]=.072+.178*advance
    p.footR=lerp([-.135,.1,-.061],p.footR,trail)
    p.bootR=lerp([0,-.077,0],p.bootR,trail)
    p.footR[1]=.1*cos(p.bootR[0])+.233*sin(p.bootR[0])+.042*sin(trail*PI)
    p.kneeR=lerp([-.06,0,1],p.kneeR,sink)
    p.kneeL=lerp([.052,0,1],p.kneeL,sink)
    p.pelvis=keys(t,[0,[0,.967,0]],[.104,[-.031,.903,.027]],[.22,[.042,.74,.032]],[.38,[0,.525,-.07]])
    p.pelvis[0]-=.047*lean
    p.body=[.117+sink*.339+.684*lean+.167*sin(PI*sink),-.123*lean-.077,.064*lean]
    p.head=[.185+.15*sink-.387*lean,-.123+.09*sin(3*PI*t),.04*lean]
    p.left=keys(t,[0,[.319,.795,.118]],[.2,[.36,.82,.403]],[.36,[.321,.69,.311]])
    const draw=ease((t-.603)/.135)
    const tuft:V=[patch[0]+.037-.179*draw,.061+.048*sin(PI*draw),patch[2]-.046+.063*draw]
    put(p,'trailTuft',tuft,[0,.56*draw,0])
    p.target=tuft
    const brush:V=[tuft[0],tuft[1]+.072,tuft[2]]
    p.right=keys(t,[0,[-.329,.801,.104]],[.191,[-.391,.702,.275]],[.39,[-.31,.457,.341]],
      [.603,brush],[.739,brush],[1,[-.302,.411,.277]])
  }
})

// Hold the hand in head space during the search. Wrist and brow travel
// together as the shoulders follow the gaze a little later.
function atHead(p:Pose,offset:V){
  return point(p.pelvis,p.body,point([0,.562,.034],p.head,offset))
}
actions.push({
  id:'track-horizon',name:'Scan the distance',category:tracking,stance:'stand',duration:5.89,mode:'once',
  events:[{at:.206,name:'shade eyes'},{at:.61,name:'focus'},{at:.84,name:'lower hand'}],breaks:[.07,.82],
  sample(p,t){
    const shade=pulse(t,.078,.221,.827,.993)
    const scan=-.51*ease(t/.27)+.94*ease((t-.341)/.27)-.47*ease((t-.768)/.21)
    const shift=-.047*pulse(t,.08,.3,.41,.59)+.059*pulse(t,.46,.66,.827,1)
    p.pelvis[0]+=shift
    p.body=[.02+.059*shade,.499*scan,-.061*scan]
    p.head=[-.087-.117*shade+.037*sin(t*tau*2),scan,.041*scan]
    p.left=lerp(p.left,point(p.pelvis,p.body,[.263,.081,.024]),shade)
    const palm=atHead(p,[-.058,.139,.206])
    p.right=lerp(p.right,palm,shade);p.right[0]-=.213*sin(PI*shade)
    p.right[2]+=.117*sin(PI*shade)
    p.elbowR=[-1,-.473,.64]
    p.target=palm
  }
},{
  id:'track-listen',name:'Listen cautiously',category:tracking,stance:'stand',duration:4.43,mode:'once',
  events:[{at:.11,name:'pause'},{at:.418,name:'listen'},{at:.74,name:'turn'}],breaks:[.25,.885],
  sample(p,t){
    const focus=pulse(t,.114,.38,.757,.981)
    const startle=pulse(t,.025,.122,.19,.435)
    p.pelvis[1]-=.073*focus+.024*startle
    p.pelvis[0]+=.06*focus
    p.body=[.08+.12*focus,-.25*focus+.09*startle,-.109*focus]
    p.head=[-.091+.039*focus,-.466*focus+.298*ease((t-.54)/.137),-.168*focus]
    const ear=atHead(p,[.156,.047,-.022])
    p.left=lerp(p.left,ear,focus);p.left[0]+=.24*sin(focus*PI)
    p.elbowL=[1,-.56,.31]
    p.right=lerp(p.right,[-.439,1.126,.336],.73*focus+.218*startle)
    p.target=ear
  }
})

// A slatted ash travelling box. The front sill is low enough to lift a
// small animal clear with both hands, without reaching through the rails.
props.trapBox=fixed(g=>{
  for(let i=0;i<6;i++)box(g,[oak,0xb97e48,0xae7444][i%3],[0,.02,-.19+.076*i],[.676,.04,.074])
  for(const side of [-1,1]){
    const x=.338*side
    for(const end of [-1,1]){
      const z=.209*end
      box(g,oak,[x,.115,z],[.043,.23,.04])
      for(const y of [.044,.198]){
        box(g,iron,[x,y,z],[.048,.028,.045])
        ball(g,0xc19a6d,[x+.024*side,y,z],[.006,.008,.008])
      }
    }
    for(let i=-2;i<=2;i++)rod(g,ash,[x,.031,.07*i],[x,.22,.07*i],.013)
    for(const y of [.055,.213])box(g,oak,[x,y,0],[.042,.034,.429])
    for(const z of [-.16,.015])rod(g,dark,[x,.16,z],[.38*side,.206,z],.014)
    rod(g,0x75432b,[.38*side,.206,-.16],[.38*side,.206,.015],.016)
    box(g,oak,[.254*side,.145,-.206],[.033,.17,.032])
    box(g,ash,[.294*side,.211,-.207],[.088,.025,.036])
  }
  for(let i=-4;i<=4;i++)rod(g,ash,[i*.07,.042,.208],[i*.07,.215,.208],.013)
  for(const y of [.048,.211])box(g,oak,[0,y,.21],[.651,.037,.034])
  box(g,ash,[0,.062,-.207],[.651,.063,.038])
})
props.trapCover=fixed(g=>{
  for(let j=-4;j<=4;j++)box(g,j%2?ash:0xb8804a,[.077*j,0,-.218],[.048,.025,.438])
  for(const z of [-.411,-.022]){
    box(g,oak,[0,.019,z],[.716,.027,.053])
    for(let j=-4;j<=4;j+=2)rod(g,iron,[.077*j,.031,z],[.077*j,.035,z],.007)
  }
  for(const x of [-.231,.231]){
    box(g,iron,[x,.036,-.064],[.041,.009,.133])
    rod(g,iron,[x-.028,.02,0],[x+.028,.02,0],.018)
    box(g,dark,[x,.032,-.361],[.036,.013,.179])
    rod(g,iron,[x,.03,-.435],[x,.073,-.435],.012)
  }
  rod(g,dark,[-.235,.073,-.435],[.235,.073,-.435],.017)
  for(let i=-2;i<=2;i++)rod(g,line,[i*.011,.073,-.435],[i*.011+.006,.073,-.435],.018)
})
props.trapBait=fixed(g=>{
  for(let i=-1;i<=1;i++){
    ball(g,i===0?0xecad4d:0xd68434,[.024*i,.001,-.013*i],[.026,.026,.066],[0,-.553,.1*i])
    rod(g,0x7b8034,[.024*i+.023,0,-.013*i-.034],[.024*i+.067,.023,-.013*i-.069],.005,.011)
  }
})
const site:V=[0,0,.645], handleR:V=[-.38,.206,-.095],handleL:V=[.38,.206,-.095]
const railR:V=[-.142,.073,-.435],railL:V=[.142,.073,-.435]
function crate(p:Pose,angle:number,pos:V=site,rot:V=zero){
  const tray=put(p,'trapBox',pos,rot)
  const lid=put(p,'trapCover',point(pos,rot,[0,.244,.215]),[rot[0]+angle,rot[1],rot[2]])
  p.target=point(lid.pos,lid.rot,railR)
  return {tray,lid}
}
function leanOver(p:Pose,t:number,lean:number,turn=0){
  p.body=[.405+.751*lean+.014*sin(t*tau),turn,-.14*turn]
  p.head=[.251-.299*lean+.033*sin(2*t*tau),-.48*turn+.061*cos(t*tau),-.19*turn]
  p.elbowR=[-1,-.38,-.235]
  p.elbowL=[1,-.38,-.235]
}
actions.push({
  id:'trap-set',name:'Set down a box trap',category:trapping,stance:'knees',duration:3.17,mode:'once',
  focus:low,events:[{at:.126,name:'take weight'},{at:.546,name:'set down'},{at:.731,name:'release handles'}],breaks:[.58,.93],
  sample(p,t){
    const lower=ease((t-.136)/.41)
    leanOver(p,t,.855*lower-.68*ease((t-.707)/.285))
    const pos=keys(t,[0,[0,.311,.396]],[.126,[0,.345,.42]],[.546,site])
    pos[2]+=.07*sin(lower*PI)
    const {tray}=crate(p,0,pos,[.031*(1-lower),0,0])
    if(t<=.731){tray.r=handleR;tray.l=handleL}
    for(const side of [-1,1]){
      const grip=point(pos,tray.rot,side<0?handleR:handleL)
      const palm=keys(t,[.731,grip],[.812,[.453*side,.336,.459]],[.989,[.265*side,.407,.173]])
      if(side<0)p.right=palm
      else p.left=palm
    }
    p.target=pos
  }
},{
  id:'trap-check',name:'Check the box trap',category:trapping,stance:'knees',duration:4.59,mode:'once',
  focus:low,events:[{at:.214,name:'grasp rail'},{at:.43,name:'lift'},{at:.614,name:'look inside'},{at:.814,name:'lower lid'}],
  breaks:[.122,.832],
  sample(p,t){
    const lift=pulse(t,.214,.43,.643,.814)
    const peek=pulse(t,.35,.531,.633,.753)
    leanOver(p,t,.769*pulse(t,.03,.211,.84,.978)+.181*peek,.124*lift)
    p.pelvis[0]-=.073*peek
    p.head[1]+=.464*peek
    const {lid}=crate(p,.982*lift)
    const grip=point(lid.pos,lid.rot,railR)
    if(t>=.214&&t<=.814)lid.r=railR
    p.right=keys(t,[0,[-.284,.448,.172]],[.214,grip],[.814,grip],[1,[-.296,.421,.24]])
    p.left=lerp(p.left,[.31,.266,.443],pulse(t,.019,.181,.855,.999))
  }
},{
  id:'trap-reset',name:'Reset the box trap',category:trapping,stance:'knees',duration:3.92,mode:'once',
  focus:low,events:[{at:.166,name:'take rail'},{at:.511,name:'seat cover'},{at:.686,name:'press'},{at:.812,name:'release'}],
  breaks:[.06,.81],
  sample(p,t){
    const press=pulse(t,.582,.686,.718,.816)
    leanOver(p,t,.731*pulse(t,.012,.15,.811,.995)+.169*press)
    const angle=.979*(1-ease((t-.227)/.284))+.113*pulse(t,.514,.563,.584,.686)
    const {lid}=crate(p,angle)
    if(t>=.166&&t<=.812){lid.r=railR;lid.l=railL}
    for(const side of [-1,1]){
      const handle=point(lid.pos,lid.rot,side<0?railR:railL)
      const palm=lerp(side<0?p.right:p.left,handle,pulse(t,0,.166,.812,.996))
      palm[0]+=.099*side*sin(PI*pulse(t,0,.166,.812,.996))
      if(side<0)p.right=palm
      else p.left=palm
    }
  }
},{
  id:'trap-bait',name:'Place bait',category:trapping,stance:'knees',duration:2.98,mode:'once',focus:low,
  events:[{at:.237,name:'reach over'},{at:.535,name:'release'},{at:.619,name:'land'}],breaks:[.077,.69],
  sample(p,t){
    const bend=pulse(t,.055,.446,.609,.915)
    leanOver(p,t,.139+.804*bend,.099*bend)
    crate(p,1.977)
    p.left=lerp(p.left,[.33,.253,.439],pulse(t,0,.237,.721,.969))
    const grip:V=[-.024,.051,-.014]
    const release:V=[-.056,.152,.62]
    const food=keys(t,[0,[-.314,.577,.147]],[.237,[-.226,.483,.491]],[.535,release])
    const drop=Math.min(1,Math.max(0,(t-.535)/.084))
    food[1]-=.085*drop*drop
    food[0]+=.026*drop
    put(p,'trapBait',food,zero,t<=.535?grip:undefined)
    p.right=keys(t,[.535,point(release,zero,grip)],[.714,[-.161,.475,.498]],[.982,[-.273,.429,.192]])
    p.target=food
  }
})

// A loose oval of cord on a pair of brushwood supports. It remains
// open throughout the study. No catch, tension or trigger is simulated.
props.trapBrush=fixed(g=>{
  for(const s of [-1,1]){
    const foot:V=[s*.213,0,0]
    rod(g,dark,foot,[s*.184,.31,.038],.019,.013)
    rod(g,oak,[s*.184,.304,.038],[s*.158,.519,.016],.014,.009)
    rod(g,oak,[s*.184,.304,.038],[s*.227,.399,.054],.012,.006)
    rod(g,ash,[s*.158,.519,.016],[s*.156,.531,.014],.009,.004)
    for(let i=0;i<6;i++){
      const a=i*2.37
      rod(g,i%2?0x827732:0x78823e,foot,[foot[0]+.099*cos(a),.089+.051*cos(3*a),.073*sin(a)],.014,.001)
    }
  }
  for(let j=0;j<5;j++){
    const coil=(a:number):V=>[.317+.079*sin(a),.006+.012*j,.021+.088*cos(a)]
    for(let i=0;i<18;i++)rod(g,j%2?ash:line,coil(i*tau/18),coil((i+1)*tau/18),.006)
  }
})
props.trapCord=fixed(g=>{
  const cord=(a:number):V=>[.17*cos(a),.176*sin(a),.017*sin(3*a)]
  for(let i=0;i<32;i++)rod(g,line,cord(i*tau/32),cord((i+1)*tau/32),.008)
  for(const s of [-1,1]){
    rod(g,ash,[.123*s,.129,0],[.217*s,.117,0],.009)
    rod(g,line,[.214*s,.117,0],[.233*s,.068,-.009],.005)
    rod(g,0x7b502d,[.158*s,.122,0],[.19*s,.12,0],.012)
  }
})
const supportR:V=[-.172,.122,0],supportL:V=[.172,.122,0]
const cradleR:V=[-.13,.046,-.016],cradleL:V=[.13,.046,-.016]
actions.push({
  id:'trap-snare',name:'Set a cord snare',category:trapping,stance:'knees',duration:4.22,mode:'once',focus:low,
  events:[{at:.224,name:'spread cord'},{at:.495,name:'rest on brush'},{at:.709,name:'release'}],breaks:[.081,.836],
  sample(p,t){
    put(p,'trapBrush',[0,0,.584])
    const reach=pulse(t,.089,.49,.719,.974)
    const inspect=pulse(t,.493,.599,.704,.808)
    leanOver(p,t,.633*reach+.129*inspect,.143*inspect)
    p.head[1]-=.265*inspect
    const loop=keys(t,[0,[-.074,.315,.231]],[.224,[.022,.446,.39]],[.495,[0,.237,.616]])
    const rot:V=[-.776*(1-ease(t/.28))+.115*sin(PI*reach),-.167*(1-reach)*Math.max(0,1-2*t),.11*sin(t*tau)*inspect]
    if(t>.495)rot[0]=0
    const cord=put(p,'trapCord',loop,rot)
    if(t<=.709)cord.r=supportR
    if(t<=.744)cord.l=supportL
    p.right=keys(t,[.709,point(loop,rot,supportR)],[.825,[-.31,.376,.453]],[.982,[-.271,.432,.17]])
    p.left=keys(t,[.744,point(loop,rot,supportL)],[.865,[.311,.365,.483]],[1,[.256,.411,.184]])
    p.target=loop
  }
},{
  id:'trap-retrieve',name:'Lift a hare from the trap',category:trapping,stance:'knees',duration:4.34,mode:'once',focus:low,
  events:[{at:.184,name:'reach'},{at:.337,name:'support'},{at:.565,name:'lift clear'},{at:.872,name:'settle'}],breaks:[.057,.91],
  sample(p,t){
    crate(p,1.977)
    const bend=pulse(t,.009,.31,.447,.833)
    leanOver(p,t,.059+1.162*bend)
    p.head[0]+=.136*ease((t-.599)/.363)
    p.pelvis[2]+=.038*bend
    const pos=keys(t,[.399,[0,.041,.617]],[.565,[0,.316,.586]],[.812,[.019,.673,.344]],[.916,[.023,.644,.338]])
    const settle=ease((t-.393)/.479)
    const rot:V=[-.161*settle,.108*settle,.047*settle]
    const hare=put(p,'hare',pos,rot)
    if(t>=.337){hare.r=cradleR;hare.l=cradleL}
    p.right=keys(t,[0,p.right],[.184,[-.182,.423,.492]],[.337,point(pos,rot,cradleR)])
    p.left=keys(t,[0,p.left],[.167,[.199,.446,.498]],[.337,point(pos,rot,cradleL)])
    p.target=pos
  }
},{
  id:'trap-carry',name:'Carry a hare',category:trapping,stance:'walk',duration:1.28,mode:'loop',
  events:[{at:0,name:'right step'},{at:.5,name:'left step'}],breaks:[0,.5],
  sample(p,t){
    const stride=sin(t*tau),swing=sin(t*tau-.37)
    p.body[0]+=.062
    p.body[1]*=.68
    p.head[0]+=.102
    p.elbowR=[-1,-.894,-.26]
    p.elbowL=[1,-.894,-.26]
    const pos=point(p.pelvis,p.body,[.014,.212+.014*sin(2*t*tau-.72),.309+.009*stride])
    put(p,'hare',pos,[-.147+.031*stride,.089-.08*swing,.107+.045*swing],cradleR,cradleL)
    p.target=pos
  }
})
