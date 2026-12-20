import * as T from 'three'
import {base,rise} from './base'
import {pose,type Clip,type Pose,type V} from './types'
import {ball,box,rod,fixed,type Builder} from './models'
import {ease,keys,lerp,mouth,point,put} from './motion'

const {sin,cos,PI}=Math, tau=2*PI
const bark=0x64432b, cut=0xd39855, char=0x38251f, flax=0xd1a254
const zero:V=[0,0,0]
const low:V=[0,.642,.19]
const fire='Fire tending',warmth='Keeping warm'

const hearth=fixed(g=>{
  ball(g,0x342820,[0,.014,0],[.226,.013,.221])
  for(let i=0;i<13;i++){
    const a=i*tau/13, r=.219+.008*cos(i*5)
    ball(g,[0x746457,0x776b62,0x595555][i%3],[r*cos(a),.034,r*sin(a)],
      [.051,.044+.011*sin(i*7),.062],[.14*sin(i),-a,.12*cos(i)])
  }
  for(let i=0;i<7;i++){
    const a=i*2.4+.62
    const foot:V=[.172*cos(a),.052,.172*sin(a)]
    rod(g,i%2?char:bark,foot,[.019*sin(a),.134+.017*sin(i),.034*cos(a)],.036,.021)
    rod(g,cut,foot,[.174*cos(a),.05,.174*sin(a)],.029)
  }
})

// Each flame is a bent ribbon with a hot yellow center and a ragged red tip.
function tongues(g:T.Group,n:number){
  const xyz:number[]=[],tint:number[]=[],ix:number[]=[]
  for(let i=0;i<n;i++){
    const a=2.4*i,r=.105*Math.sqrt(i/n)
    const h=.248-.93*r+.03*sin(i*8.13)
    const start=xyz.length/3
    for(let j=0;j<6;j++){
      const t=j/5,w=(1-t*t)*(.034+.012*sin(i*15))
      for(const d of [-1,0,1]){
        xyz.push(r*cos(a)*(1-t)+.021*sin(a+6*t)+d*w*sin(a),
          .117+h*t, r*sin(a)*(1-t)+.013*cos(t*8+a)-d*w*cos(a))
        tint.push(1, (.25+.65*(1-t*t))*(d===0?1:.39), d===0?.13*(1-t):.009)
      }
      if(j>0)for(const u of [0,1]){
        const k=start+3*j+u
        ix.push(k-3,k-2,k,k,k-2,k+1)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  geo.setIndex(ix)
  g.add(new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
}

const sparkMat=new T.MeshBasicMaterial({color:0xffcb50})
export const props:Record<string,Builder>={
  camp(g){
    hearth(g);tongues(g,14)
    const light=new T.PointLight(0xff8a2b,.48,1.59,1.48)
    light.position.set(0,.31,0)
    g.add(light)
  },
  'fire-lick':g=>tongues(g,6),
  'fire-spark'(g){g.add(new T.Mesh(new T.IcosahedronGeometry(.005,0),sparkMat))},
  'fire-nest':fixed(g=>{
    ball(g,0xb37a39,[0,0,0],[.098,.034,.074])
    for(let i=0;i<29;i++){
      const a=i*2.4,r=.053+.03*sin(i)
      rod(g,i%2?flax:0x986535,[r*cos(a),.012,r*sin(a)],
        [.111*cos(a+.76),.024+.023*sin(i*7),.083*sin(a+.76)],.006,.002)
    }
    ball(g,char,[0,.024,0],[.039,.017,.04])
  }),
  'fire-shaving':fixed(g=>{
    for(let i=0;i<4;i++){
      const y=i*.007
      box(g,i%2?0xe9ca8c:0xca954d,[0,y,.008],[.125,.008,.076],[0,i*.12,0])
      rod(g,flax,[-.066,y,.01],[-.078,.048+y,.026],.008,.006)
    }
  }),
  'fire-flint':fixed(g=>{
    ball(g,0x495057,[0,.001,0],[.058,.045,.048],[-.28,.15,-.12])
    box(g,0x9a9685,[-.037,.025,.016],[.064,.026,.052],[.1,.14,-.21])
    box(g,char,[-.006,.052,.012],[.062,.011,.057],[0,.118,0])
  }),
  'fire-steel':fixed(g=>{
    box(g,0x434242,[.008,0,0],[.102,.024,.046])
    for(const d of [-1,1]){
      rod(g,0x58585b,[d*.049,0,0],[d*.052,.054,0],.009)
      rod(g,0x726a5f,[d*.052,.054,0],[d*.016,.047,0],.009,.006)
    }
    box(g,0xaaa69a,[.058,0,0],[.011,.024,.045])
  }),
  'fire-twigs':fixed(g=>{
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.019
      rod(g,i%2?bark:0xa86e38,[x,.009*sin(i),-.133],[x*1.6,0,.159+.034*cos(i)],.012,.009)
      rod(g,bark,[x*1.4,0,.073],[x*2.8,.016,.116],.008,.003)
    }
  }),
  'fire-billet':fixed(g=>{
    rod(g,bark,[-.234,0,0],[.234,0,0],.056,.061)
    box(g,cut,[0,.039,0],[.461,.025,.075],[.12,0,0])
    for(const side of [-1,1])rod(g,cut,[.232*side,0,0],[.236*side,0,0],.047)
    rod(g,0x996134,[-.203,.053,.024],[.112,.054,.03],.004,.002)
  }),
  'fire-poker':fixed(g=>{
    rod(g,bark,[0,0,-.084],[0,0,.408],.02,.016)
    rod(g,char,[0,0,.407],[0,0,.528],.016,.011)
    rod(g,bark,[0,0,.26],[.014,.035,.306],.011,.006)
  }),
  'fire-brand':fixed(g=>{
    rod(g,char,[-.116,0,0],[.116,0,0],.035,.033)
    rod(g,0xb3531d,[-.05,.023,-.019],[.075,.021,-.022],.005,.002)
  })
}

function embers(p:Pose,t:number,source:V,count:number,power:number) {
  for(let i=0;i<count;i++){
    const a=i*2.4
    const pos:V=[source[0]+t*power*cos(a),source[1]+t*power*(.6+sin(a)*.43),
      source[2]+t*power*(.76+.42*cos(a+2))]
    pos[1]-=t*t*power*1.4
    const scale=.2+1.77*sin(t*PI)
    put(p,'fire-spark',pos,[0,a,-.91*cos(a)],undefined,undefined,'shower'+i).scale=[scale,scale*2.13,scale]
  }
}

export function camp(p:Pose,t:number,x:number,z:number) {
  const pos:V=[x,0,z],a=t*tau
  put(p,'camp',pos)
  const lick=put(p,'fire-lick',pos,[.075*sin(7*a),a*2,.126*cos(a*6)])
  lick.scale=[.89,1+.084*sin(9*a)+.064*sin(5*a),.82]
  for(let i=0;i<5;i++){
    const u=(t*2+i*.2)%1,s=sin(PI*u)
    const spark=put(p,'fire-spark',[x+.11*sin(5*u+i),.17+.35*u,z+.063*cos(i+u*8)],
      zero,undefined,undefined,'camp-spark'+i)
    spark.scale=[s,1.47*s,s]
  }
  p.target=[x,.178,z]
}

function kneel(p:Pose,t:number){
  const from=pose(),to=pose()
  base(from,'stand',t);base(to,'kneel',t)
  const down=ease((t-.18)/.64),step=ease(t/.32),back=ease((t-.24)/.35)
  p.footL=lerp(from.footL,to.footL,step)
  p.footL[1]+=.079*sin(PI*step)
  p.bootL=lerp(from.bootL,to.bootL,step)
  p.footR=lerp(from.footR,to.footR,back)
  p.bootR=lerp(from.bootR,to.bootR,back)
  const pitch=p.bootR[0]
  p.footR[1]=.1*cos(pitch)+.233*sin(pitch)+.041*sin(PI*back)
  p.kneeR=lerp(from.kneeR,to.kneeR,down)
  p.kneeL=lerp(from.kneeL,to.kneeL,down)
  p.pelvis=keys(t,[0,from.pelvis],[.18,[-.039,.916,.033]],[.38,[.062,.792,.081]],
    [.79,[.004,.52,-.067]],[1,to.pelvis])
  p.body=keys(t,[0,from.body],[.37,[.48,-.124,.082]],[.74,[.569,-.132,.017]],[1,[.362,-.056,-.01]])
  p.head=[.19+.218*down-p.body[0]*.38,-.11*down,0]
  p.left=keys(t,[0,from.left],[.37,[.349,.84,.411]],[.75,[.316,.666,.288]],[1,[.31,.665,.295]])
  p.right=keys(t,[0,from.right],[.39,[-.418,.623,.183]],[.76,[-.302,.425,.43]],[1,[-.236,.441,.33]])
  camp(p,t,-.106,.854)
}

// Only the last few centimetres of a placement are ballistic. Open the
// grip on the release cue, letting the hands carry on past the resting stick.
function feed(p:Pose,t:number,heavy:boolean) {
  const reach=ease((t-.22)/.41),back=ease((t-.673)/.327),lift=sin(PI*reach)
  const effort=reach-back
  const release:V=heavy?[0,.221,.568]:[-.104,.224,.559]
  const resting:V=heavy?[0,.169,.634]:[-.065,.147,.629]
  p.body=[.411+.581*effort-.091*lift+.051*sin(t*tau),heavy?.038:-.097,.029*lift]
  p.head=[.301-.244*effort,-.01,.037*sin(t*tau)]
  p.pelvis[2]+=.036*effort
  const motion=heavy?
    keys(t,[0,[0,.478,.284]],[.19,[0,.413,.235]],[.39,[0,.569,.41]],[.5,[0,.439,.51]],[.63,release]):
    keys(t,[0,[.064,.513,.348]],[.19,[.064,.516,.353]],[.36,[-.212,.529,.406]],[.63,release])
  const fall=Math.min(1,Math.max(0,(t-.63)/.108))
  const pos=lerp(motion,resting,fall*fall)
  const rotation:V=[.148*lift,heavy?.058*effort:.28-.175*reach,heavy?.037*lift:-.092]
  const right:V=heavy?[-.188,-.012,-.016]:[0,0,-.093]
  const left:V=[.188,-.012,-.016]
  const rot:V=t<.63?rotation:[0,heavy?.058:.105,heavy?0:-.092]
  put(p,heavy?'fire-billet':'fire-twigs',pos,rot,t<=.63&&(heavy||t>=.19)?right:undefined,t<=.63&&heavy?left:undefined)
  if(t>.63){
    p.right=keys(t,[.63,point(release,rot,right)],[.704,[-.233,.27,.495]],[.842,[-.329,.444,.32]],[1,[-.195,.451,.216]])
    if(heavy)p.left=keys(t,[.63,point(release,rot,left)],[.704,[.226,.279,.508]],[.831,[.303,.418,.321]],[1,[.2,.464,.22]])
  }
  if(!heavy){
    const separate=ease((t-.19)/.165)
    if(t<.19)p.right=lerp([-.27,.429,.246],point(pos,rot,right),ease(t/.19))
    put(p,'fire-twigs',[.118+.109*separate,.498+.041*lift,.348-.061*separate],
      [-.371*separate,.28+.23*separate,.191],undefined,zero,'reserve')
  }
  camp(p,t,0,.716)
  p.target=resting
}

export const actions:Clip[]=[
  {id:'fire-kneel',name:'Kneel beside fire',category:warmth,duration:2.67,stance:'stand',mode:'once',
    sample:kneel,entry:'stand',exit:'kneel',events:[{at:.32,name:'step'},{at:.79,name:'knee-down'}],breaks:[.18,.84]},
  {id:'fire-tinder',name:'Prepare tinder',category:fire,duration:3.36,stance:'knees',focus:low,mode:'loop',
    events:[{at:.24,name:'pinch'},{at:.43,name:'strip'},{at:.67,name:'lay-tinder'}],breaks:[.1,.79],
    sample(p,t){
      const a=t*tau,reach=ease((t-.37)/.292)-ease((t-.71)/.28)
      p.body=[.376+.721*reach+.036*sin(a),-.046+.103*sin(a),-.015*cos(a)]
      p.head=[.335-.295*reach,-.056-.1*sin(a),.041*sin(a)]
      p.pelvis[2]+=.048*reach
      const palm:V=[.137,.525-.28*reach,.38+.045*sin(a)]
      put(p,'fire-shaving',palm,[-.23,.087,-.19],undefined,zero)
      const touch=point(palm,[-.23,.087,-.19],[-.082,.026,.018])
      p.right=keys(t,[0,[-.21,.461,.324]],[.24,touch],[.301,touch],[.43,[-.273,.51,.422]],
        [.67,[-.039,.102,.445]],[.736,[-.048,.142,.423]],[1,[-.21,.461,.324]])
      p.target=[0,.034,.453]
      put(p,'fire-nest',p.target)
      const held=t>=.24&&t<=.67,fall=ease((t-.67)/.09)
      const flake=t<.24?touch:held?p.right:lerp([-.039,.102,.445],[-.071,.064,.449],fall)
      const s=ease((t-.162)/.078)*(1-.31*fall)*(1-ease((t-.83)/.17))
      if(s>.001)put(p,'fire-shaving',flake,[0,-.48,-.33],held?zero:undefined,undefined,'strip').scale=[s,s,s]
    }},
  {id:'fire-flint',name:'Strike flint and steel',category:fire,duration:2.31,stance:'knees',focus:low,mode:'once',
    events:[{at:.22,name:'set-flint'},{at:.458,name:'steel-contact'},{at:.735,name:'catch'}],breaks:[.19,.707],
    sample(p,t){
      const strike=ease((t-.339)/.238)
      p.body=keys(t,[0,[.43,.123,0]],[.337,[.373,.195,0]],[.54,[.726,-.166,.045]],[1,[.564,.052,0]])
      p.head=[.358-.177*strike,-.143+.212*strike,.056*sin(t*tau)]
      p.elbowR=[-.91,-.3,-.49]
      const drift=.057*ease((t-.63)/.37)
      const stone:V=[.061,.442+drift,.45-.05*strike]
      put(p,'fire-flint',stone,[.061,0,-.089],undefined,[.018,-.023,-.039])
      const steel=keys(t,[0,[-.24,.519,.34]],[.337,[-.172,.711,.402]],
        [.579,[-.089,.249,.42]],[.709,[-.24,.288,.371]],[1,[-.197,.46,.312]])
      steel[0]+=.078*sin(PI*strike)
      put(p,'fire-steel',steel,[.18-.45*strike,-.19,.36-.593*strike],[-.028,.032,-.034])
      p.target=point(stone,[.061,0,-.089],[-.055,.034,0])
      put(p,'fire-nest',[.067,.034,.449])
      if(t>=.458&&t<.626)embers(p,(t-.458)/.168,p.target,9,.26)
      if(t>=.458){
        const u=Math.min(1,(t-.458)/.277)
        const s=1.4+.64*u
        put(p,'fire-spark',[.003+.064*u,.474-.397*u*u,.426+.023*u]).scale=[s,s,s]
      }
    }},
  {id:'fire-blow',name:'Blow gently on tinder',category:fire,duration:3.91,stance:'knees',focus:low,mode:'loop',
    events:[{at:.216,name:'inhale'},{at:.491,name:'exhale'},{at:.723,name:'ember-brightens'}],breaks:[.072,.88],
    sample(p,t){
      const a=t*tau,near=ease((t-.208)/.254)-ease((t-.758)/.242)
      const breath=sin(PI*ease((t-.42)/.36))
      p.body=[.32+.223*near-.058*sin(a),.039*sin(a),.011*cos(a)]
      p.head=[.34-.155*near+.064*breath,.018*sin(a),-.033*cos(a)]
      const lips=mouth(p)
      const pos=lerp([0,.579+.024*sin(a),.34],[lips[0],lips[1]-.095,lips[2]+.126],near)
      put(p,'fire-nest',pos,[.079,0,.028*sin(a)],[-.091,-.009,0],[.091,-.009,0])
      p.target=point(pos,[.079,0,0],[0,.048,0])
      const glow=.15+.23*breath
      put(p,'fire-lick',[pos[0],pos[1]+.017,pos[2]],[.132,0,0]).scale=[glow,glow*.48,glow]
      if(t>=.591&&t<.752)embers(p,(t-.591)/.161,p.target,4,.143)
    }},
  {id:'fire-kindling',name:'Add small sticks',category:fire,duration:2.08,stance:'knees',focus:low,mode:'once',
    events:[{at:.19,name:'grip'},{at:.63,name:'release'},{at:.738,name:'sticks-land'}],breaks:[.18,.81],
    sample:(p,t)=>feed(p,t,false)},
  {id:'fire-log',name:'Add larger firewood',category:fire,duration:3.25,stance:'knees',focus:low,mode:'once',
    events:[{at:.19,name:'grip'},{at:.39,name:'lift'},{at:.63,name:'release'},{at:.738,name:'log-lands'}],breaks:[.18,.879],
    sample:(p,t)=>feed(p,t,true)},
  {id:'fire-stir',name:'Adjust burning wood with stick',category:fire,duration:3.43,stance:'kneel',focus:low,mode:'once',
    events:[{at:.339,name:'touch-wood'},{at:.561,name:'roll-brand'},{at:.781,name:'withdraw'}],breaks:[.12,.832],
    sample(p,t){
      const push=ease((t-.339)/.222),reach=ease(t/.339)-ease((t-.72)/.28)
      p.body=[.323+.254*reach-.073*push,-.06+.095*sin(t*tau),.092*reach]
      p.head=[.346-.142*reach,.019-.191*push,-.034]
      const pos:V=[-.115,.162,.854+.115*push]
      put(p,'fire-brand',pos,[-push*2.41,.056,.018])
      const target:V=[pos[0]-.019,pos[1]+.018,pos[2]-.018]
      const angle:V=[.46+.081*push,.165+.046*reach,-.05]
      const touch=point(target,angle,[0,0,-.528])
      const hand=keys(t,[0,[-.382,.613,.255]],[.339,touch],[.62,touch],[.781,[-.291,.49,.42]],[1,[-.39,.556,.242]])
      put(p,'fire-poker',hand,angle,zero)
      camp(p,t,-.115,.908)
      p.target=target
      if(t>.51&&t<.704)embers(p,(t-.51)/.194,pos,8,.343)
    }},
  {id:'fire-sit',name:'Sit beside fire',category:warmth,duration:4.93,stance:'stand',mode:'once',entry:'stand',exit:'sit',
    events:[{at:.419,name:'brace'},{at:.663,name:'seated'},{at:.85,name:'settle'}],breaks:[.08,.73],
    sample(p,t){
      rise(p,'sit',1-ease(t/.736))
      const settle=ease((t-.632)/.368)
      p.head[0]+=.229*settle+.035*sin(t*tau)
      p.head[1]-=.119*settle
      p.body[0]+=.062*settle
      camp(p,t,.177,1.09)
    }},
  {id:'fire-palms',name:'Hold hands toward fire',category:warmth,duration:4.13,stance:'stand',mode:'hold',
    events:[{at:.374,name:'palms-in'},{at:.81,name:'ease-back'}],breaks:[.215,.851],
    sample(p,t){
      const a=t*tau,w=.5-.5*cos(a)
      p.pelvis[2]=-.054-.038*w;p.pelvis[1]=.94-.047*w
      p.body=[.78+.224*w,.095*sin(a),-.031*sin(a)]
      p.head=[.037-.17*w,-.065*sin(a),0]
      p.right=[-.198-.053*sin(a),.754-.112*w,.609+.088*w]
      p.left=[.211-.024*cos(a),.717-.084*w,.588+.074*w]
      camp(p,t,0,.816)
    }},
  {id:'fire-rub',name:'Rub hands together',category:warmth,duration:2.68,stance:'stand',mode:'loop',
    events:[{at:.1875,name:'rub'},{at:.5625,name:'rub'}],breaks:[.115,.843],
    sample(p,t){
      const a=t*tau,rub=sin(a*4),s=sin(a),z=.377+.023*s
      p.body=[.119+.035*s,.022*rub,-.013*s]
      p.head=[.133+.042*s,-.052*cos(a),-.043*sin(a)]
      const y=1.259+.051*s
      const gap=.05-.019*rub*rub
      p.right=[-gap,y+.021*rub,z+.034*rub]
      p.left=[gap,y-.021*rub,z-.034*rub]
      p.elbowR=[-.84,-1,-.72];p.elbowL=[.84,-1,-.72]
      camp(p,t,.193,1.076)
      p.target=[0,y,z]
    }},
  {id:'fire-crouch',name:'Warm hands crouching',category:warmth,duration:5.26,stance:'crouch',focus:low,mode:'hold',
    events:[{at:.282,name:'warm-left'},{at:.736,name:'warm-right'}],breaks:[.446,.897],
    sample(p,t){
      const a=t*tau,s=sin(a),c=cos(2*a)
      p.pelvis[0]=.046*s;p.pelvis[1]+=.021*c
      p.body=[.76-.113*c,.184*s,-.044*s]
      p.head=[.019+.085*c,-.168*s,.049*cos(a)]
      p.right=[-.123-.044*cos(a),.524+.063*s,.557-.044*s]
      p.left=[.128+.044*cos(a),.52-.065*s,.557+.044*s]
      camp(p,t,0,.725)
    }}
]
