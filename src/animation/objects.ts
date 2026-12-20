import type {Clip,Pose,Prop,V} from './types'
import {fixed,box,rod,ball,type Builder} from './models'
import {ease,keys,lerp,point,put} from './motion'

const {sin,cos,PI}=Math, tau=2*PI
const oak=0x9e6136, ash=0xc58b53, walnut=0x714022, dark=0x492719, iron=0x373b3a, brass=0xd29e53
const paper=0xe1c897,ink=0x60503a,red=0x9a3b23
const zero:V=[0,0,0], sides=[-1,1], category='Objects'

// The leaf rotates around the hinge pins. Both faces carry wrought straps
// and a thumb latch, so the door can be inspected from either side.
const door=fixed(g=>{
  for(let i=0;i<6;i++){
    const x=.064+.128*i
    box(g,[oak,0xb77340,0x965d33][i%3],[x,.954,0],[.126,1.88,.043])
    for(let j=0;j<9;j++){
      const y=.12+j*.194+.067*sin(i*3+j),u=x+.039*cos(i*7+j*4)
      rod(g,walnut,[u,y,-.022],[u+.002,y+.09,-.022],.002,.001)
    }
  }
  for(const s of sides){
    const z=s*.028
    for(const y of [.326,1.588]){
      box(g,walnut,[.38,y,z],[.757,.13,.028])
      box(g,iron,[.196,y,s*.048],[.448,.061,.012])
      for(let i=0;i<4;i++)ball(g,brass,[.038+i*.111,y,s*.055],[.012,.012,.006])
    }
    box(g,iron,[.659,1.05,z],[.071,.227,.014])
    rod(g,iron,[.659,1.06,z],[.659,1.06,s*.1],.019)
    ball(g,brass,[.659,1.06,s*.098],[.037,.039,.027])
  }
  box(g,walnut,[.384,.957,.038],[.105,1.28,.025],[0,0,-.49])
})
const jamb=fixed(g=>{
  box(g,walnut,[-.082,.986,0],[.15,1.972,.181])
  box(g,ash,[-.082,1.94,0],[.184,.084,.2])
  for(const y of [.326,1.588]){
    rod(g,iron,[0,y-.105,0],[0,y+.105,0],.03)
    for(const s of sides)box(g,iron,[-.084,y,s*.093],[.138,.072,.016])
  }
})

const chest=fixed(g=>{
  box(g,walnut,[0,.059,-.205],[.83,.056,.407])
  for(const s of sides){
    for(const d of [-.386,-.024]){
      box(g,walnut,[.36*s,.041,d],[.086,.082,.089])
      box(g,iron,[.362*s,.24,d],[.062,.32,.055])
    }
    for(let i=0;i<4;i++){
      box(g,i%2?oak:0x995128,[0,.117+.081*i,-.205+.186*s],[.817,.079,.029])
      box(g,oak,[.393*s,.117+.081*i,-.205],[.031,.079,.36])
    }
    for(const y of [.102,.363]){
      box(g,walnut,[0,y,-.205+.205*s],[.842,.068,.019])
      box(g,walnut,[.414*s,y,-.205],[.021,.068,.414])
      for(const x of [-.362,.362])ball(g,brass,[x,y,-.205+.218*s],[.012,.012,.009])
    }
    box(g,iron,[.422*s,.246,-.205],[.023,.116,.12])
    rod(g,brass,[.451*s,.23,-.28],[.451*s,.23,-.13],.014)
    for(const z of [-.28,-.13])rod(g,iron,[.406*s,.243,z],[.451*s,.23,z],.013)
  }
  // Two folded blankets and a rolled bed tick inside the chest.
  box(g,0x51675b,[0,.231,-.195],[.694,.172,.31])
  box(g,0x8e4430,[-.122,.328,-.184],[.37,.058,.241])
  for(const x of [-.236,-.204])box(g,paper,[x,.357,-.184],[.014,.005,.236])
  rod(g,0xc29c6d,[.112,.322,-.206],[.33,.322,-.206],.065)
  for(const x of [.151,.265])rod(g,walnut,[x,.322,-.206],[x+.02,.322,-.206],.069)
  box(g,brass,[0,.34,-.423],[.088,.105,.015])
  ball(g,dark,[0,.334,-.432],[.01,.018,.004])
})
const lid=fixed(g=>{
  for(let i=0;i<4;i++)box(g,i%2?oak:0xb27245,[0,.026,-.053-.104*i],[.845,.052,.102])
  for(const s of sides){
    const x=.279*s
    box(g,iron,[x,.054,-.211],[.053,.016,.417])
    rod(g,iron,[x-.046,0,0],[x+.046,0,0],.021)
    for(const z of [-.055,-.36])ball(g,brass,[x,.065,z],[.011,.006,.011])
    for(const dx of [-.061,.061])rod(g,iron,[s*.188+dx,.03,-.404],[s*.188+dx,.03,-.463],.01)
    rod(g,brass,[s*.188-.065,.03,-.463],[s*.188+.065,.03,-.463],.013)
  }
  box(g,iron,[0,.027,-.426],[.075,.064,.015])
})

function stand(high:boolean){
  return fixed(g=>{
    const h=high?1.616:.868,w=high?.84:1.174,d=high?.31:.492
    for(const s of sides){
      const x=s*(w/2-.067)
      for(const z of [-d*.36,d*.36]){
        box(g,walnut,[x,h/2-.022,z],[.073,h-.044,.073])
        if(high)box(g,oak,[x,h+.072,z],[.07,.144,.07])
      }
      box(g,oak,[x,h-.1,0],[.088,.104,d])
      box(g,oak,[x,.171,0],[.08,.072,d*.91])
      if(high)for(const y of [.39,.89,1.27])box(g,oak,[0,y,0],[w,.041,d])
    }
    box(g,walnut,[0,.17,0],[w-.09,.08,.063])
    for(let i=0;i<3;i++)box(g,i===1?ash:0xb27543,[0,h-.024,d*(i-1)/3],[w,.048,d/3-.003])
    for(const s of sides)for(const t of sides)ball(g,iron,[s*(w*.5-.06),h,t*.34*d],[.011,.002,.011])
  })
}
const jug=fixed(g=>{
  const glaze=0x3c6972,clay=0xce9061
  rod(g,clay,[0,0,0],[0,.035,0],.061,.082)
  ball(g,glaze,[0,.093,0],[.094,.094,.094])
  rod(g,0xe4c38e,[0,.078,0],[0,.11,0],.096)
  for(let i=0;i<12;i++)ball(g,glaze,[sin(i*PI/6)*.095,.094,cos(i*PI/6)*.095],[.007,.011,.007])
  rod(g,glaze,[0,.125,0],[0,.194,0],.076,.033)
  rod(g,clay,[0,.19,0],[0,.249,0],.033,.032)
  rod(g,glaze,[0,.238,0],[0,.258,0],.043)
  rod(g,walnut,[0,.253,0],[0,.288,0],.024,.026)
  for(let i=0;i<8;i++){
    const rim=(a:number):V=>[.04+.089*sin(a),.142+.069*cos(a),0]
    rod(g,glaze,rim(i*PI/8),rim((i+1)*PI/8),.013)
  }
})

// Leave the mouth of the pack open to the bottom. The hand can search
// between the lining and the two leather carrying loops.
const pack=fixed(g=>{
  box(g,0x302118,[0,.038,0],[.345,.076,.252])
  for(const s of sides){
    box(g,0xb58050,[0,.164,.121*s],[.365,.312,.03])
    box(g,oak,[.172*s,.164,0],[.028,.312,.223])
    box(g,dark,[0,.311,.122*s],[.377,.035,.033])
    box(g,dark,[.172*s,.311,0],[.034,.036,.26])
    for(const x of [-.102,.102]){
      box(g,walnut,[x,.17,.141*s],[.038,.304,.018])
      ball(g,brass,[x,.273,.151*s],[.011,.011,.005])
      rod(g,walnut,[x,.311,.142*s],[x*.77,.382,.196*s],.015)
    }
    rod(g,walnut,[-.08,.382,.196*s],[.08,.382,.196*s],.016)
  }
})
const sheath=fixed(g=>{
  box(g,walnut,[.041,-.005,0],[.091,.079,.045])
  rod(g,dark,zero,[0,-.227,0],.039,.014)
  rod(g,brass,[0,.002,0],[0,-.02,0],.042)
  rod(g,brass,[0,-.216,0],[0,-.236,0],.017,.011)
  for(let i=0;i<10;i++)ball(g,ash,[0,-.034-.018*i,.036-.002*i],[.004,.005,.004])
})
const knife=fixed(g=>{
  rod(g,0xe3c292,[0,.008,0],[0,.157,0],.023,.027)
  for(const y of [.02,.069,.128])rod(g,walnut,[0,y,0],[0,y+.011,0],.027)
  rod(g,brass,[0,.009,-.049],[0,.009,.049],.012)
  box(g,0xc5ced0,[0,-.067,0],[.008,.143,.039])
  rod(g,0xe4edec,[0,-.134,0],[0,-.211,.013],.018,.001)
  rod(g,0x727b7b,[0,0,-.019],[0,-.138,-.019],.004)
})

const journal=fixed(g=>{
  box(g,dark,zero,[.38,.018,.253])
  rod(g,walnut,[0,-.003,-.126],[0,-.003,.126],.024)
  for(const s of sides){
    box(g,paper,[.093*s,.022,0],[.175,.033,.237])
    for(const z of [-.101,.101])box(g,brass,[.17*s,-.01,z],[.033,.006,.044])
    for(let i=0;i<9;i++)box(g,ink,[.093*s,.039,-.089+.022*i],[.112+.023*sin(i),.002,.005])
  }
  rod(g,red,[.008,.041,.119],[.011,.04,-.18],.005)
})
const page=fixed(g=>{
  box(g,0xf3dbac,[-.089,0,0],[.174,.003,.232])
  for(const s of sides)for(let i=0;i<9;i++){
    const z=-.087+.022*i
    rod(g,i===8?red:ink,[-.149,.002*s,z],[-.043+.018*cos(i),.002*s,z],.003)
  }
})

const width=.186
function chart(panel:number){
  return fixed(g=>{
    box(g,panel%2?0xe0c28e:0xf0d6a3,[width/2,0,0],[width,.004,.423])
    const river=(x:number):V=>[x,.003,.078*sin((x+panel*width)*13)+.022*cos((x+panel*width)*41)]
    for(let i=0;i<15;i++)rod(g,0x387b82,river(width*i/15),river(width*(i+1)/15),.007)
    for(const z of [-.19,.19])rod(g,ink,[0,.004,z],[width,.004,z],.002)
    for(let i=0;i<6;i++){
      const x=.024+i*.026
      const z=-.123+.028*cos(i+panel)
      rod(g,ink,[x-.011,.003,z],[x,.003,z+.028],.003,.001)
      rod(g,ink,[x,.003,z+.028],[x+.013,.003,z],.002)
      ball(g,red,[x,.004,.103+.025*sin(i+panel*6)],[.005,.003,.005])
    }
    if(panel===0)for(let i=0;i<8;i++){
      const a=i*PI/4,r=i%2?.025:.042
      rod(g,i%2?ink:red,[.082,.004,.137],[.082+r*sin(a),.004,.137+r*cos(a)],.007,.001)
    }
  })
}

export const props:Record<string,Builder>={
  'obj-door':door,'obj-post':jamb,'obj-chest':chest,'obj-lid':lid,'obj-table':stand(false),
  'obj-shelf':stand(true),'obj-jug':jug,'obj-pack':pack,'obj-sheath':sheath,'obj-knife':knife,
  'obj-journal':journal,'obj-page':page,'obj-chart-a':chart(0),'obj-chart-b':chart(1),
  'obj-chart-c':chart(2),'obj-chart-d':chart(3)
}
export const actions:Clip[]=[]

// Approach an attachment in world space, then let the moving object carry
// the hand for the duration of contact. Releasing reverses the approach.
function touch(p:Pose,item:Prop,side:'r'|'l',local:V,amount:number){
  const h=point(item.pos,item.rot,local)
  const hand=side==='r'?'right':'left'
  p[hand]=lerp(p[hand],h,amount)
  if(amount===1)item[side]=local
  return h
}
function hinged(isDoor:boolean,open:boolean):Clip{
  const what=isDoor?'door':'chest',end=open?'open':'close'
  return {id:what+'-'+end,name:(open?'Open':'Close')+' the '+what,category,mode:'once',
    stance:isDoor?'stand':'knees',duration:(isDoor?2.29:2.55)-(open?0:.22),
    focus:isDoor?[-.24,1,.27]:[0,.66,.269],
    events:[{at:.18,name:'grasp'},{at:.77,name:open?'open':'shut'},{at:.84,name:'release'}],breaks:[.87],
    sample(p,t){
      const u=open?t:1-t,grip=ease(t/.18)*(1-ease((t-.84)/.16))
      const swing=ease((t-.23)/.54),travel=open?swing:1-swing
      const weight=ease((u-.26)/.5)
      if(isDoor){
        const step=ease((u-.37)/.31)
        p.footR=[-.213,.1+.099*sin(PI*step),-.059+.526*step]
        p.footL=[.124,.1,.096]
        p.pelvis=[-.037-.064*weight,.944-.05*sin(PI*weight),.032+.291*weight]
        p.body[0]+=.148*grip+.09*weight
        p.body[1]+=.123-.32*weight
        p.head[0]=.24-.21*weight
        p.head[1]=-.14*weight
        p.left=[.304,.791+.174*grip,.115+.117*weight-.14*sin(PI*weight)]
        p.right=[-.339,.796,.122+.462*weight]
        const at:V=[-.698,0,.392]
        put(p,'obj-post',at)
        const leaf=put(p,'obj-door',at,[0,-1.272*travel,0])
        p.target=touch(p,leaf,'r',[.659,1.06,-.098],grip)
      }else{
        p.body[0]+=.278*(1-weight)+.083*grip
        p.body[1]+=.085*sin(PI*weight)
        p.head[0]=.245-.135*weight
        put(p,'obj-chest',[0,0,.741])
        const lid=put(p,'obj-lid',[0,.401,.741],[1.467*travel,0,0])
        p.target=touch(p,lid,'r',[-.188,.03,-.463],grip)
        touch(p,lid,'l',[.188,.03,-.463],grip)
      }
    }}
}

const neck:V=[0,.206,0]
function squat(p:Pose,depth:number){
  p.footR=[-.2,.1,-.086]
  p.footL=[.197,.1,.127]
  p.kneeR=[-.54*depth,0,1]
  p.kneeL=[.54*depth,0,1]
  p.pelvis=[.018*depth,.936-.459*depth,-.178*depth]
  p.body[0]+=.966*depth
  p.head[0]=.253-.516*depth
  p.left=[.32,.796-.329*depth,.13+.142*depth]
  p.right=[-.327,.79-.322*depth,.102+.211*depth]
}
function pick(level:'ground'|'waist'|'high'):Clip{
  const low=level==='ground',high=level==='high'
  const rest:V=[-.206,low?0:high?1.616:.868,low?.479:high?.511:.529]
  return {id:high?'reach-high':'pick-'+level,category,stance:'stand',mode:'once',
    name:low?'Pick up a jug from the ground':high?'Reach for a jug on a high shelf':'Pick up a jug at waist height',
    duration:low?2.54:high?2.25:1.81,events:[{at:.4,name:'grasp'},{at:.59,name:'lift-clear'}],breaks:[.81],
    sample(p,t){
      const effort=ease(t/.4)*(1-ease((t-.51)/.43))
      if(low)squat(p,effort)
      else{
        put(p,high?'obj-shelf':'obj-table',[0,0,high?.592:.609])
        p.body[0]+=(high?.012:.19)*effort
        p.body[1]-=.12*effort
        p.pelvis[2]+=.061*effort
        p.head[0]=.084+(high?-.43:.17)*effort
        p.left=lerp(p.left,[.307,high?1.23:.911,.345],effort)
      }
      p.head[1]=-.228+.13*ease((t-.49)/.42)
      const carry=ease((t-.59)/.41),take=high?ease((t-.26)/.14):ease((t-.101)/.299)
      // Raise the hand before reaching over the shelf lip. Bring the jug
      // clear of the same edge before lowering it toward the chest.
      if(high)p.right=lerp(p.right,[-.254,1.721,.222],ease(t/.26))
      const pos=keys(t,[0,rest],[.45,rest],
        [.59,[-.206,rest[1]+(high?.081:.147),rest[2]-.044]],
        [.68,high?[-.252,1.67,.273]:[-.214,low?.392:1.045,.409]],
        [.765,[-.217,high?1.454:low?.615:1.037,.313]],[1,[-.12,.997,.331]])
      const jug=put(p,'obj-jug',pos,[.063*carry,.168*carry,.142*sin(PI*carry)])
      p.target=touch(p,jug,'r',neck,take)
      touch(p,jug,'l',[.081,.072,0],ease((t-.722)/.278))
    }}
}
function setDown(low:boolean):Clip{
  const rest:V=[0,low?.1685:1.0365,low?.571:.568]
  return {id:low?'set-ground':'set-table',category,name:'Set a crate on the '+(low?'ground':'table'),
    stance:'stand',duration:low?2.85:2.18,mode:'once',events:[{at:.51,name:'set-down'},{at:.63,name:'release'}],
    breaks:[.81],sample(p,t){
      const lean=ease((t-.1)/.41)*(1-ease((t-.69)/.31))
      if(low)squat(p,lean)
      else{
        put(p,'obj-table',[0,0,.629])
        p.body[0]+=.232*lean
        p.pelvis[2]+=.05*lean
        p.head[0]=.227-.042*lean
      }
      const pos=keys(t,[0,[0,1.046,.383]],[.12,[0,1.137,.409]],
        [.405,[0,low?.299:1.136,low?.552:.539]],[.51,rest],[1,rest])
      const crate=put(p,'crate',pos,[.05*sin(tau*t)*ease((.49-t)/.17),0,0])
      const release=ease((t-.63)/.207)
      p.right[0]-=.123*sin(PI*release)
      p.left[0]+=.123*sin(PI*release)
      touch(p,crate,'r',[-.264,0,0],1-release)
      touch(p,crate,'l',[.264,0,0],1-release)
      p.target=rest
    }}
}

function gear(draw:boolean):Clip{
  return {id:draw?'gear-draw':'gear-stow',name:draw?'Retrieve a belt knife':'Sheathe the belt knife',category,
    duration:draw?1.92:2.21,stance:'stand',mode:'once',
    events:draw?[{at:.24,name:'grasp'},{at:.53,name:'clear'}]:[{at:.47,name:'align'},{at:.76,name:'sheathe'}],
    breaks:[.87],sample(p,t){
      const u=draw?t:1-t,raise=ease((u-.28)/.25),show=ease((u-.54)/.46)
      p.body[1]-=.174*sin(PI*u)
      p.body[0]+=.109*sin(PI*u)
      p.head[0]=.195+.176*sin(PI*u)
      p.head[1]=-.264-.325*sin(PI*u)
      p.left=[.296,.81+.291*sin(PI*u),.189+.173*show]
      const belt=point(p.pelvis,p.body,[-.278,-.013,.092])
      put(p,'obj-sheath',belt)
      const free:V=[belt[0],belt[1]+.243*raise,belt[2]]
      const rot:V=[-show*.47,.21*show,1.13*show]
      const pos=lerp(free,[-.129,1.126,.475],show)
      pos[0]-=.105*sin(PI*show)
      p.elbowR=[-.52,.23,-1]
      const blade=put(p,'obj-knife',pos,rot)
      blade.gripWeight=ease((u-.05)/.19)
      p.target=touch(p,blade,'r',[0,.08,0],ease(u/.24))
    }}
}

actions.push(hinged(true,true),hinged(true,false),hinged(false,true),hinged(false,false),
  pick('ground'),pick('waist'),pick('high'),setDown(false),setDown(true),
  {id:'bag-reach',name:'Reach into a travel bag',category,stance:'kneel',duration:2.92,mode:'once',
    focus:[0,.62,.202],events:[{at:.218,name:'brace'},{at:.421,name:'reach-in'},{at:.76,name:'withdraw'}],
    breaks:[.865],sample(p,t){
      const bend=ease(t/.43)*(1-ease((t-.74)/.26)),search=sin(PI*7*t)*bend
      p.body[0]+=.563*bend
      p.body[1]-=.177*bend
      p.head[0]+=.114*bend
      p.head[1]=-.212+.092*search
      const bag=put(p,'obj-pack',[-.143,0,.479])
      p.target=touch(p,bag,'l',[.174,.312,0],ease(t/.218)*(1-ease((t-.81)/.19)))
      p.right=keys(t,[0,p.right],[.232,[-.12,.512,.447]],[.421,[-.15,.225,.493]],
        [.57,[-.105,.195,.506]],[.69,[-.199,.186,.458]],[.76,[-.164,.31,.476]],
        [.865,[-.164,.518,.496]],[1,[-.328,.521,.297]])
      p.right[0]+=.015*search
    }},
  gear(true),gear(false),
  {id:'journal-read',name:'Read a journal',category,stance:'bench',duration:6.36,mode:'once',
    focus:[0,.787,.043],events:[{at:.432,name:'grasp-page'},{at:.674,name:'turn-page'}],breaks:[.31,.804],
    sample(p,t){
      put(p,'bench',[0,0,-.26])
      const breath=sin(tau*t),turn=ease((t-.432)/.242)
      p.body[0]+=.112+.046*sin(tau*t*2)
      p.head[0]=.205+.034*breath
      p.head[1]=.138*sin(tau*3*t)-.055
      const pos:V=[0,.855+.017*breath,.196],rot:V=[-.658+.085*breath,0,0]
      put(p,'obj-journal',pos,rot,undefined,[.174,.018,-.071])
      const leaf=put(p,'obj-page',point(pos,rot,[0,.045,0]),[rot[0],0,-PI*turn])
      const release=ease((t-.674)/.213)
      p.right=point(pos,rot,[-.177,.017+.128*sin(PI*release),-.038])
      p.target=touch(p,leaf,'r',[-.125,0,.042],ease((t-.328)/.104)*(1-release))
    }},
  {id:'map-unfold',name:'Unfold and examine a map',category,stance:'stand',duration:4.81,mode:'once',
    events:[{at:.175,name:'grasp-fold'},{at:.517,name:'unfold'},{at:.813,name:'trace-route'}],breaks:[.575,.897],
    sample(p,t){
      // Four equal concertina panels share their edge points at every angle.
      const open=ease((t-.175)/.342),study=ease((t-.51)/.23)
      const fold=1.284-1.219*open+.057*sin(PI*3*t)*study, pitch=-.397-.368*study
      const center:V=[0,1.046+.122*study+.071*sin(PI*t),.387+.037*sin(tau*t)]
      p.body[0]+=.105-.093*study
      p.head[0]=.201+.049*sin(PI*5*t)
      p.head[1]=-.217*sin(tau*(t-.49)*1.72)*open
      const trace=ease((t-.61)/.112)*(1-ease((t-.879)/.113))
      let start=point(center,[pitch,0,0],[-2*width*cos(fold),0,0])
      p.target=center
      for(const [i,id] of ['obj-chart-a','obj-chart-b','obj-chart-c','obj-chart-d'].entries()){
        const tile=put(p,id,start,[pitch,0,i%2?-fold:fold])
        if(i===0){
          touch(p,tile,'r',zero,ease(t/.175))
          if(trace>0)tile.r=undefined
        }
        if(i===1&&trace>0){
          const marker=5*ease((t-.722)/.157)
          p.target=touch(p,tile,'r',[.024+marker*.026,.033,.103+.025*sin(marker+6)],trace)
        }
        if(i===3)tile.l=[width,0,0]
        start=point(start,tile.rot,[width,0,0])
      }
    }})
