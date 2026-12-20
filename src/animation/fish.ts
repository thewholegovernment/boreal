import * as T from 'three'
import type {Clip,Pose,V} from './types'
import {fixed,box,rod,ball,type Builder} from './models'
import {keys,lerp,ease,put,point} from './motion'

const {sin,cos,atan2,hypot,PI}=Math
const tau=2*PI, ash=0xbd844b, oak=0x814e2a, flax=0xe2c08d, dark=0x523420, iron=0x43484b
const zero:V=[0,0,0]

function hoop(g:T.Group, x:number,y:number,z:number,r:number,color:number,width:number){
  const at=(t:number):V=>[x+sin(t)*r,y,z+cos(t)*r*.82]
  for(let i=0;i<20;i++)rod(g,color,at(i*tau/20),at((i+1)*tau/20),width)
}

// A small reach of the stream. Broken bands of moving water are represented
// by painted facets. Separate rings signal each disturbance at the cork.
const reach=fixed(g=>{
  const n=36, xyz:number[]=[],rgb:number[]=[],indices:number[]=[]
  for(let j=0;j<=13;j++)for(let i=0;i<=n;i++){
    const a=tau*i/n, r=j/13, w=r*(1+.042*sin(a*5)+.033*cos(a*12))
    xyz.push(-.14+1.38*sin(a)*w,.014+.004*sin(i*4+j*12),1.78+1.15*cos(a)*w)
    const c=new T.Color(0x255e62).lerp(new T.Color(0x88a589),r*r)
      .multiplyScalar(.89+.12*cos(a*7+j*18))
    rgb.push(c.r,c.g,c.b)
    if(j&&i){const k=j*(n+1)+i; indices.push(k-n-2,k-1,k,k-n-2,k,k-n-1)}
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geom.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geom.setIndex(indices);geom.computeVertexNormals()
  g.add(new T.Mesh(geom,new T.MeshLambertMaterial({vertexColors:true})))
  for(let i=0;i<20;i++){
    const a=i*2.4, x=-.14+sin(a)*1.36, z=1.78+cos(a)*1.14
    if(Math.abs(x)>.51){
      ball(g,i%3?0x625e52:0x857964,[x,.018,z],[.12,.063,.094],[.18,a,.1])
      if(i%3===1)for(let j=0;j<8;j++){
        rod(g,j%2?0xa59c52:0x737f42,[x+.07,.02,z],[x+.17*sin(j*2.4),.17+.105*cos(j*4),z+.13*cos(j*2.4)],.016,.001)
      }
    }
    const u=x*.71,v=1.75+.66*cos(a)
    rod(g,0x90bab0,[u,.022,v],[u+.08,.022,v+.029],.008,.002)
  }
})

// Brook trout facing local +Y. Profile stations encode distance from nose,
// depth and thickness. Paint the olive back, copper flank and pale belly.
const trout=fixed(g=>{
  const rings=[[0,.014,.012],[.04,.044,.031],[.104,.075,.053],[.18,.084,.061],
    [.255,.078,.051],[.35,.055,.035],[.423,.027,.014],[.462,.029,.012]]
  const xyz:number[]=[],rgb:number[]=[],ix:number[]=[],n=20
  for(const [j,[d,h,w]] of rings.entries())for(let i=0;i<n;i++){
    const a=tau*i/n,x=cos(a)
    xyz.push(h*x,-d,w*sin(a))
    const col=new T.Color(0x254745).lerp(new T.Color(0x99a378),ease(x+1))
      .lerp(new T.Color(0xe58a43),ease(x/.52)).lerp(new T.Color(0xffe4b5),ease((x-.48)/.42))
    rgb.push(col.r,col.g,col.b)
    if(j){const k=j*n+i,l=j*n+(i+1)%n;ix.push(k-n,l,k,l,k-n,l-n)}
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(ix);geo.computeVertexNormals()
  g.add(new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true})))
  ball(g,0x707858,[0,-.013,0],[.022,.015,.017])
  for(const s of [-1,1]){
    ball(g,0xffc461,[-.01,-.056,s*.036],[.014,.014,.005])
    ball(g,0x172123,[-.01,-.056,s*.041],[.009,.01,.003])
    for(let i=0;i<17;i++){
      const d=.111+i*.014, f=(i*7%11)/11-.66
      const w=.059-.021*((d-.196)*7)**2
      ball(g,i%3?0xf5cf6a:0xcf542a,[f*w*1.37,-d,s*w*Math.sqrt(1-f*f)],[.006,.006,.003])
    }
    ball(g,0x995332,[.053,-.162,s*.054],[.02,.049,.009],[s*-.21,0,.53])
    ball(g,0x8a533d,[s*.032,-.484,0],[.031,.072,.011],[0,0,s*.59])
  }
  ball(g,0x5f6850,[-.083,-.245,0],[.032,.066,.01],[0,0,-.76])
  ball(g,0xae6435,[.063,-.326,0],[.025,.048,.008],[0,0,.66])
})
export const props:Record<string,Builder>={
  'fish-pool':reach, 'fish-trout':trout,
  'fish-ring': fixed(g=>hoop(g,0,0,0,1,0xc1ddd3,.027)),
  'fish-cord': fixed(g=>rod(g,0xe9ce97,zero,[0,0,1],.008)),
  'fish-tip': fixed(g=>rod(g,ash,zero,[0,0,1],.013,.011)),
  'fish-shaft': fixed(g=>{
    rod(g,ash,[0,0,-.23],[0,0,.31],.026,.017)
    for(let i=0;i<11;i++)rod(g,i%3?oak:dark,[0,0,-.172+.02*i],[0,0,-.152+.02*i],.03)
    for(const z of [-.218,.103,.273])rod(g,flax,[0,0,z],[0,0,z+.026],.024)
  }),
  'fish-cork': fixed(g=>{
    rod(g,oak,[0,-.046,0],[0,.107,0],.01)
    ball(g,0xe5c78b,[0,.015,0],[.046,.069,.046])
    ball(g,0xba4425,[0,.052,0],[.043,.045,.043])
  }),
  'fish-winder':fixed(g=>{
    box(g,ash,zero,[.115,.19,.023])
    for(const y of [-.101,.101])box(g,oak,[0,y,0],[.167,.03,.044])
    for(let i=0;i<14;i++){
      const y=-.073+.011*i
      rod(g,i%3?flax:0xb79862,[-.063,y,.016],[.063,y,.016],.008)
    }
  }),
  'fish-fly':fixed(g=>{
    const hook=(a:number):V=>[.021*cos(a)-.021,-.072-.022*sin(a),0]
    rod(g,iron,zero,[0,-.072,0],.004)
    for(let i=0;i<7;i++)rod(g,iron,hook(PI*i/7),hook(PI*(i+1)/7),.004)
    rod(g,iron,hook(PI),[-.038,-.055,0],.004,.001)
    ball(g,0xb34d2a,[0,-.042,0],[.015,.026,.015])
    for(let i=0;i<5;i++)rod(g,i%2?flax:oak,[0,-.032,0],[.068+.013*sin(i),-.02+.027*cos(i),i*.016-.026],.01,.001)
  }),
  'fish-board': fixed(g=>{
    for(const x of [-.32,.32])box(g,oak,[x,.093,0],[.13,.186,.336])
    box(g,ash,[0,.211,0],[.89,.05,.39])
    for(let i=0;i<8;i++)rod(g,oak,[-.34,.237,.13*sin(i)],[-.21+i*.056,.237,.127*sin(i)],.002,.001)
  }),
  'fish-knife':fixed(g=>{
    rod(g,dark,[0,0,-.083],[0,0,.083],.024)
    for(const z of [-.067,.057])rod(g,0xc89950,[0,0,z],[0,0,z+.016],.026)
    box(g,0xbec6ca,[0,0,.167],[.012,.05,.18])
    rod(g,0x727477,[0,.021,.082],[0,.021,.26],.006,.003)
    rod(g,0xdce1e1,[0,-.021,.079],[0,-.021,.26],.004)
  })
}

// Local +Z points along each tensioned segment. The shaft bends under load
// and the leader hangs in a shallow parabola until the float goes under.
function span(p:Pose,a:V,b:V,key:string,id='fish-cord',radius=1){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2]
  const piece=put(p,id,a,[atan2(-y,z),atan2(x,hypot(y,z)),0],undefined,undefined,key)
  piece.scale=[radius,radius,hypot(x,y,z)]
  return piece
}
function line(p:Pose,a:V,b:V,slack:number,key='line',hand?:'r'|'l'){
  let prior=a
  for(let i=1;i<=6;i++){
    const f=i/6,next=lerp(a,b,f)
    next[1]=Math.max(.024,next[1]-slack*4*f*(1-f))
    const section=span(p,prior,next,key+i)
    if(i===1&&hand)section[hand]=zero
    prior=next
  }
}
function rings(p:Pose,q:V,phase:number){
  for(let i=0;i<2;i++){
    const f=(phase+.5*i)%1
    const circle=put(p,'fish-ring',[q[0],.028-.04*(1-sin(f*PI)**.18),q[2]],zero,undefined,undefined,'wake'+i)
    const r=.06+.32*f
    circle.scale=[r,r,r]
  }
}
function pole(p:Pose,h:V,lift:number,bend:number,cork:V,slack:number,support=true){
  const rotation:V=[-lift,-.084,0]
  const shaft=put(p,'fish-shaft',h,rotation,zero)
  if(support)shaft.l=[0,0,.171]
  let last=point(h,rotation,[0,0,.31])
  for(let i=0;i<5;i++){
    const next=point(last,[-lift+bend*(i+1)**1.56/12,-.084,0],[0,0,.178])
    span(p,last,next,'willow'+i,'fish-tip',1.22-i*.14)
    last=next
  }
  line(p,last,cork,slack)
  put(p,'fish-cork',cork)
  p.target=cork
}
function stance(p:Pose,weight:number){
  p.footR=[-.19,.10,-.18]
  p.footL=[.201,.10,.18]
  p.pelvis[1]=.906-.031*Math.abs(weight)
  p.pelvis[2]=.094*weight
  p.body[0]+=.18*weight
  p.head[0]=.22-p.body[0]*.61
}
const category='Fishing',shore:V=[0,1.04,.67]
const start:V=[-.102,1.048,.339]
function wait(p:Pose,t:number,seat:boolean){
  const sway=sin(t*tau)
  put(p,'fish-pool')
  const q:V=[-.196+.075*sway,.053+.011*sin(t*tau*3),1.95+.058*cos(t*tau)]
  if(seat){
    put(p,'bench',[0,0,-.26])
    p.body[0]+=.096+.065*sway
    p.head[0]=.15+.032*sway
  }else stance(p,.19+.155*sway)
  p.head[1]=.06*sin(t*tau*2)-.06
  const grip:V=seat?[-.094,.721,.119+.032*sway]:[-.102,1.048+.019*sway,.339]
  pole(p,grip,.286+.02*sway+.053*cos(t*tau*2),.176+.04*sway,q,.094)
  rings(p,q,t*3)
}

export const actions:Clip[]=[
  {id:'fish-tie',name:'Prepare the tackle',category,duration:3.4,mode:'once',stance:'bench',
    focus:[0,.76,.04],events:[{at:.34,name:'loop'},{at:.79,name:'tighten'}],breaks:[.86],
    sample(p,t){
      put(p,'bench',[0,0,-.26])
      const pull=ease((t-.47)/.32), twist=sin(tau*t*5)*(1-pull)
      p.body[0]+=.25-.18*pull
      p.head[0]=.27+.075*twist
      const left:V=[.124+.19*pull,.847-.053*pull,.205]
      const right:V=[-.035-.326*pull+.019*twist,.916+.056*twist-.067*pull,.221+.062*sin(t*5*tau+.6)*(1-pull)]
      put(p,'fish-winder',left,[.13,-.32,.22],undefined,zero)
      put(p,'fish-fly',right,[0,0,.34*twist],zero)
      const knot=point(left,[.13,-.32,.22],[-.061,.06,0])
      line(p,knot,right,.111*(1-pull)+.007)
      p.target=knot
    }},
  {id:'fish-cast',name:'Cast the line',category,duration:2.37,mode:'once',stance:'stand',
    focus:[-.169,1.295,.436],events:[{at:.29,name:'backswing'},{at:.53,name:'release'},{at:.795,name:'splash'}],breaks:[.87],
    sample(p,t){
      put(p,'fish-pool')
      const [lift,bend,weight]=keys(t,[0,[.35,.03,.15]],[.29,[1.93,-.16,-.7]],[.39,[1.84,.28,-.46]],
        [.53,[.76,-.43,.7]],[.61,[.17,.48,.94]],[.72,[.278,-.1,.74]],[1,[.339,.176,.19]])
      stance(p,weight)
      p.body[1]+=.21*weight
      p.head[0]-=.25*sin(t*PI)
      const h=keys(t,[0,start],[.29,[-.369,1.405,-.077]],[.42,[-.356,1.439,.065]],
        [.53,[-.282,1.39,.55]],[.61,[-.219,1.162,.639]],[.81,[-.16,1.09,.415]],[1,start])
      p.left=keys(t,[0,[.075,1.05,.406]],[.32,[.366,1.014,.34]],[.55,[.41,.89,.151]],[1,[.076,1.106,.49]])
      const q=keys(t,[0,[-.21,.297,1.54]],[.22,[-.43,.98,.65]],[.43,[-.53,2.001,-.91]],
        [.55,[-.48,2.377,.063]],[.64,[-.34,1.934,1.506]],[.795,[-.204,.031,2.07]],[1,[-.196,.053,2.008]])
      pole(p,h,lift,bend,q,.11,false)
      p.left=lerp(p.left,point(h,[-lift,-.084,0],[0,0,.171]),ease((t-.67)/.33))
      if(t>=.795)rings(p,q,(t-.795)*2)
    }},
  {id:'fish-watch',name:'Watch the float standing',category,duration:5.62,stance:'stand',focus:shore,
    mode:'hold',breaks:[.25,.5,.75],sample(p,t){wait(p,t,false)}},
  {id:'fish-seat',name:'Watch the float seated',category,duration:6.15,stance:'bench',focus:[0,.79,.61],
    mode:'hold',breaks:[.25,.5,.75],sample(p,t){wait(p,t,true)}},
  {id:'fish-bite',name:'Strike at a bite',category,duration:1.94,stance:'stand',mode:'once',focus:shore,
    events:[{at:.21,name:'tug'},{at:.39,name:'set-hook'},{at:.64,name:'brace'}],breaks:[.78],
    sample(p,t){
      put(p,'fish-pool')
      const [lift,bend,weight]=keys(t,[0,[.339,.176,.19]],[.21,[.036,.69,.69]],[.3,[.054,.84,.92]],
        [.39,[.784,.68,-.73]],[.52,[1.136,.75,-.95]],[.64,[.883,.96,-.59]],[1,[.766,.7,-.27]])
      stance(p,weight)
      p.head[0]-=.19*ease((t-.29)/.2)
      const tug=ease((t-.105)/.115), h=keys(t,[0,start],[.28,[-.131,.993,.447]],[.47,[-.162,1.388,.205]],[1,[-.128,1.213,.288]])
      const q:V=[-.196+tug*.21*sin(t*24),.053-.041*tug,2.008+tug*.21]
      rings(p,q,t*3)
      pole(p,h,lift,bend,q,.094*(1-tug))
    }},
  {id:'fish-haul',name:'Pull the line hand over hand',category,duration:2.15,stance:'stand',focus:shore,
    breaks:[.5],events:[{at:.0,name:'right-grip'},{at:.5,name:'left-grip'}],
    sample(p,t){
      put(p,'fish-pool')
      const sway=sin(tau*t)
      stance(p,.43+.34*cos(2*tau*t))
      p.body[1]+=.28*sway
      const low:V=[-.019,.94,.557], high:V=[.012,1.237,.269]
      const hand=(u:number,s:number):V=>{
        const a=sin(PI*u),q=lerp(low,high,ease(u))
        return [q[0]+s*.081,q[1]-.02*a,q[2]+.051*a]
      }
      const right=t%1<.5, u=t*2%1
      const active=hand(u,right?-1:1),free=hand(1-u,right?1:-1)
      free[0]+=(right?1:-1)*sin(u*PI)*.25
      p.right=right?active:free
      p.left=right?free:active
      const q:V=[-.09+.087*sway,.049+.007*sway,1.76+.12*sin(t*tau*2)]
      // Catch the line below the hauling hand before it lets go.
      const lower=lerp(active,free,ease((u-.75)/.25))
      const upper=lerp(free,active,ease(u/.25))
      const grip=right?'r':'l'
      line(p,lower,q,.009,'line',u<.5?grip:undefined)
      if(u<.25||u>.75)span(p,lower,upper,'handoff')
      line(p,upper,[.38,.035,.49],.36,'fall',u>=.5?grip:undefined)
      rings(p,q,t*3)
      put(p,'fish-cork',q)
      put(p,'fish-winder',[.38,.032,.49],[PI/2,0,0])
      p.target=q
    }},
  {id:'fish-land',name:'Land a brook trout',category,duration:3.14,stance:'stand',mode:'once',focus:[0,.92,.38],
    events:[{at:.27,name:'break-surface'},{at:.53,name:'lift'},{at:.77,name:'support'}],breaks:[.91],
    sample(p,t){
      put(p,'fish-pool')
      const rise=ease((t-.12)/.49), catchFish=ease((t-.57)/.2)
      const struggle=(1-catchFish)*sin(9*tau*t)
      stance(p,.78-.99*rise+.31*catchFish)
      const h=keys(t,[0,[-.158,.913,.532]],[.29,[-.185,1.094,.508]],[.53,[-.222,1.511,.419]],[1,[-.239,1.24,.432]])
      p.right=h
      const nose=keys(t,[0,[-.14,.025,1.41]],[.27,[-.197,.024,.916]],[.53,[-.192,.99,.533]],[.77,[-.204,1.024,.51]],[1,[-.204,1.05,.466]])
      const turn:V=[.33*struggle,PI+.44*struggle,.13*struggle-1.48*catchFish]
      p.left=keys(t,[0,[.391,.82,.225]],[.53,[.325,.941,.461]],[.69,[.134,.846,.426]])
      if(t<.4)rings(p,nose,t*3)
      if(t>=.27){
        const fish=put(p,'fish-trout',nose,turn)
        const grip:V=[.048,-.307,0]
        p.left=lerp(p.left,point(nose,turn,grip),ease((t-.67)/.1))
        if(t>=.77)fish.l=grip
      }
      line(p,h,nose,.008+catchFish*.064,'line','r')
      p.head[0]+=.17*catchFish
      p.target=nose
    }},
  {id:'fish-clean',name:'Clean the trout',category,duration:2.81,stance:'knees',focus:[0,.59,.27],
    events:[{at:.33,name:'scrape'},{at:.79,name:'scrape'}],breaks:[.48,.94],
    sample(p,t){
      const [stroke,lift,press]=keys(t,[0,[.159,.11,0]],[.12,[.155,0,.2]],[.33,[-.128,0,1]],
        [.48,[.164,.103,.16]],[.58,[.155,0,.2]],[.79,[-.128,0,1]],[1,[.159,.11,0]])
      const board:V=[0,0,.411], fish:V=[-.267,.297,.411]
      p.body[0]+=.415+.16*press
      p.body[1]+=.085*press
      p.head[0]-=.346
      put(p,'fish-board',board)
      put(p,'fish-trout',fish,[PI/2,0,PI/2],undefined,[0,-.483,-.046])
      // Pin the tail while the edge rides over the fuller part of the flank.
      const contour=.04*ease((stroke+.005)/.16)+.008*ease((-stroke-.083)/.05)
      const h:V=[stroke-.101,.397+lift-contour,.252],angle:V=[.122,.42,-.13]
      put(p,'fish-knife',h,angle,zero)
      p.target=point(h,angle,[0,-.021,.178])
    }}
]
