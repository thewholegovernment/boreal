import * as T from 'three'
import type {Clip,Pose,V} from './types'
import {fixed,rod,type Builder} from './models'
import {ease,keys,lerp,mix,point,put} from './motion'

const {sin,cos,PI}=Math
const along:V=[0,-PI/2,0], upright:V=[0,0,PI/2], still:V=[0,0,0]
const paint=new T.MeshLambertMaterial({vertexColors:true})

// A billet runs along local X. Keep the same cross-section from end to end
// so the wavy bark flutes and checks meet the growth rings on both cuts.
function billet(g:T.Group,center:V,rotation:V,length:number,r:number,seed:number){
  const n=20, pos:number[]=[],color:number[]=[]
  const bark=[0x57311d,0x886040,0x67402d,0x553628,0x704328,0x422b21,0x764c31]
  function triangle(a:V,b:V,c:V,tint:number,light:number){
    const dye=new T.Color(tint).multiplyScalar(light)
    for(const v of [a,b,c]){pos.push(...v);color.push(dye.r,dye.g,dye.b)}
  }
  function radial(i:number,d:number,x:number,twist=0):V{
    const a=2*PI*i/n
    const radius=r*d*(.967+.029*sin(a*5+seed)+.022*cos(a*3-seed))
    return [x*length,radius*cos(a+twist),radius*sin(a+twist)]
  }
  function ring(k:number,h:number,d=1){
    const ripple=.025*sin(h*1.25+6*PI*k/n+seed)
    return radial(k,d*(1+ripple),h/5-.5,.034*sin(h*1.4))
  }
  for(let i=0;i<n;i++){
    const hue=bark[(i+seed)%bark.length]
    for(let j=0;j<5;j++){
      const a=ring(i,j),b=ring(i+1,j),c=ring(i+1,j+1),d=ring(i,j+1)
      triangle(a,b,c,hue,.87+.15*sin(j*3+i))
      triangle(a,c,d,hue,.91+.18*cos(j+i*.8))
      // Broken flakes catch the light along the grain of the bark.
      if((i*3+j+seed)%4===0){
        const edge=ring(i+.31,j+.5,1.045)
        triangle(a,edge,d,0xa47650,.87)
        triangle(edge,ring(i+.51,j+.24),d,0x3c291e,1)
      }
    }
    for(const end of [-1,1]){
      const face=(d:number,k:number)=>ring(k,end>0?5:0,d)
      const j=end>0?i+1:i,k=end>0?i:i+1
      let prev=0
      for(const [size,tint] of [[.24,0xbb7950],[.40,0xd5935a],[.44,0xb57941],[.65,0xda9a58],
        [.69,0xbb8350],[.81,0xe6af6b],[.89,0xf8ce8c],[1,hue]]){
        const c=face(size,k),d=face(size,j),a=face(prev,j)
        const value=.95+.06*cos(i+seed)
        if(prev)triangle(a,face(prev,k),c,tint,value)
        triangle(a,c,d,tint,value)
        prev=size
      }
      if((i+seed)%7===1){
        const crack=(d:number,k:number)=>radial(k,d,end*(.5+.001/length))
        triangle(crack(.24,i+.35),crack(.9,i+.5-end*.12),crack(.9,i+.5+end*.12),0x643a22,1)
      }
    }
  }
  const shape=new T.BufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  shape.setAttribute('color',new T.Float32BufferAttribute(color,3))
  shape.computeVertexNormals()
  const mesh=new T.Mesh(shape,paint)
  mesh.position.set(...center);mesh.rotation.set(...rotation)
  g.add(mesh)
  // Wounds where the side boughs were trimmed flush with the trunk.
  for(let i=0;i<Math.floor(length*4);i++){
    const k=(i*7+seed)%n,x=.384*sin(i*2.27+seed)
    const at=(scale:number)=>point(center,rotation,radial(k,scale,x))
    rod(g,0x4a291b,at(.83),at(1.054),r*.305,r*.184)
    rod(g,0xae7651,at(1.051),at(1.073),r*.159,r*.139)
    rod(g,0x68412b,at(1.072),at(1.085),r*.059,r*.054)
  }
}

function deadwood(side:number){
  return fixed(g=>{
    const a:V=[-.024,.041,.227],b:V=[-.023,.078,.379]
    rod(g,0x61412c,[.042,.016,-.345],[.004,.008,-.144],.028,.025)
    rod(g,0x7d4b29,[.004,.008,-.15],still,.024,.022)
    rod(g,0x825336,still,a,.022,.018)
    rod(g,0x5e4028,a,b,.018,.015)
    rod(g,0x66462c,b,[.068,.101,.435+.063*side],.015,.005)
    rod(g,0x775039,a,[-.142,.117,.38],.016,.009)
    rod(g,0x675639,[-.14,.117,.38],[-.206,.16,.438],.009,.003)
    rod(g,0x8a582f,[-.012,.025,.129],[.094,.048,.239],.013,.006)
    rod(g,0xdeb377,[.042,.016,-.345],[.042,.016,-.348],.024)
  })
}
const block=.54, pileTop=.076+4*.132
export const props:Record<string,Builder>={
  'wood-branch':deadwood(1),'wood-fork':deadwood(-1),
  'wood-log':fixed(g=>billet(g,still,still,1.55,.128,7)),
  'wood-round':fixed(g=>billet(g,still,still,.414,.113,2)),
  'wood-billet':fixed(g=>billet(g,still,still,.46,.076,4)),
  'wood-block':fixed(g=>{
    billet(g,[0,block*.5,0],upright,block,.244,4)
    for(let j=0;j<8;j++){
      const a=j*2.37
      rod(g,0x53301d,[.132*cos(a),.009,.132*sin(a)],[.185*cos(a+.26),.22,.185*sin(a+.26)],.023,.004)
      rod(g,0x76442c,[-.067+.012*j,block+.001,.08*sin(a)],[.116,block+.001,.088*cos(a)],.004,.001)
    }
  }),
  'wood-armful':fixed(g=>{
    for(let j=0;j<3;j++)for(let i=0;i<3-j;i++){
      const d=i+j*3
      billet(g,[.036*sin(d*3),.111*j,.13*(i+.5*j-1)], [d,.042*sin(d),0],.64+.106*cos(d),.066,3+d)
    }
  }),
  'wood-rick':fixed(g=>{
    for(let j=0;j<4;j++)for(let i=0;i<5-j;i++){
      const d=i+j*6
      billet(g,[(i-2+.5*j)*.152,.076+.132*j,.016*sin(3.12*d)],along,
        .45+.041*cos(d),.076,d)
    }
  })
}

const span=(t:number,a:number,b:number)=>ease((t-a)/(b-a))
// Keep both boots planted, splay the knees around the load and hinge at
// the hips. Deep flexion brings the hands down before the back straightens.
function brace(p:Pose,bend:number,turn=0,shift=0){
  p.pelvis=[shift,.955-.448*bend,-.125*bend]
  p.footR=[-.19,.1,-.046]
  p.footL=[.191,.1,.065]
  p.bootR=[0,-.24,0]
  p.bootL=[0,.21,0]
  p.kneeR=[-.64,0,1]
  p.kneeL=[.64,0,1]
  p.body=[.064+1.166*bend,turn,shift*.64]
  p.head=[.127-.297*bend,turn*.41,-shift*.43]
}

const category='Firewood'
export const actions:Clip[]=[
  {
    id:'pick-branches',name:'Gather fallen branches',category,stance:'stand',mode:'once',
    duration:3.45,breaks:[.13,.59,.95],events:[
      {at:.32,name:'Grasp branch'},{at:.37,name:'Lift branch'},{at:.52,name:'Grasp fork'},{at:.57,name:'Lift fork'}],
    sample(p,t){
      const first=span(t,.37,.56),up=span(t,.57,.9)
      const turn=span(t,0,.27)-2*span(t,.37,.52)+span(t,.58,.86)
      brace(p,span(t,.045,.32)*(1-up),-.115*turn,-.034*turn)
      const a:V=[-.35,.027,.389], b:V=[.358,.027,.41]
      const r=lerp(lerp(a,[-.46,.462,.425],first),[-.397,.88,.264],up)
      const l=lerp(b,[.392,.894,.23],up)
      p.target=t<.425?a:b
      p.right=keys(t,[0,p.right],[.21,[-.386,.539,.251]],[.32,a])
      p.left=keys(t,[0,p.left],[.3,[.335,.542,.305]],[.52,b])
      // Keep the butts outside the knees, then let the tips swing apart.
      const open=span(t,.755,.935)
      put(p,'wood-branch',r,[-.19*first+.23*up,.26-.07*first-.29*open,.1*first],t>=.32?still:undefined)
      put(p,'wood-fork',l,[.045*up,-.22+.47*open,0],undefined,t>=.52?still:undefined)
    }
  },
  {
    id:'lift-log',name:'Lift a log',category,stance:'stand',mode:'once',duration:3.6,breaks:[.1,.375,.95],
    events:[{at:.34,name:'Grip bark'},{at:.43,name:'Lift off'},{at:.72,name:'Clear knees'},{at:.92,name:'Settle load'}],
    sample(p,t){
      const gripR:V=[-.268,-.031,-.119],gripL:V=[.268,-.031,-.119]
      const rise=span(t,.43,.92)
      const strain=sin(PI*span(t,.34,.48))
      brace(p,span(t,0,.34)*(1-rise)+.032*strain,.034*sin(PI*2*t),.016*sin(4*PI*t))
      p.head[0]-=.17*sin(rise*PI)
      const pos:V=[0,.128+rise*.87+.036*sin(PI*span(t,.78,.99)),.48-.13*rise]
      const rot:V=[-1.095*span(t,.45,.87),0,.026*sin(PI*rise)]
      p.target=[0,.128,.48]
      p.right=keys(t,[0,p.right],[.2,[-.33,.438,.391]],[.34,point(pos,rot,gripR)])
      p.left=keys(t,[0,p.left],[.18,[.337,.534,.34]],[.34,point(pos,rot,gripL)])
      put(p,'wood-log',pos,rot,t>=.34?gripR:undefined,t>=.34?gripL:undefined)
    }
  },
  {
    id:'shoulder-log',name:'Carry a log on one shoulder',category,stance:'walk',duration:1.24,
    events:[{at:0,name:'Right step'},{at:.5,name:'Left step'}],breaks:[.06,.57],
    sample(p,t){
      const phase=2*PI*t
      p.body[2]+=.061
      p.body[0]+=.054
      p.head[2]-=.164
      const rest=point(p.pelvis,p.body,[-.263,.588,-.038])
      const tilt:V=[.054+.03*sin(2*phase),-PI/2+.076*sin(phase),0]
      p.target=rest
      p.elbowR=[-.87,-1,.25]
      put(p,'wood-log',rest,tilt,[.365,-.067,.106])
    }
  },
  {
    id:'carry-firewood',name:'Carry an armful of firewood',category,stance:'laden',duration:1.42,
    events:[{at:0,name:'Right step'},{at:.5,name:'Left step'}],breaks:[.03,.51],
    sample(p,t){
      const phase=2*PI*t
      const load=point(p.pelvis,p.body,[0,.137,.346])
      load[1]+=.012*sin(2*phase+.31)
      p.target=load
      put(p,'wood-armful',load,[.025*sin(phase),p.body[1]*.73,p.body[2]*.6],[-.211,-.07,.091],[.204,-.07,.091])
    }
  },
  {
    id:'place-round',name:'Set log on chopping block',category,stance:'stand',duration:2.94,mode:'once',
    events:[{at:.53,name:'Set down'},{at:.63,name:'Release'}],breaks:[.07,.71,.94],
    sample(p,t){
      const reach=span(t,.09,.53),withdraw=span(t,.63,.96)
      brace(p,.55*(reach-withdraw),.06*(1-reach),-.031*sin(t*PI))
      const r:V=[.055,.117,0],l:V=[-.045,-.117,0]
      const pos:V=[-.065*(1-reach),mix(1.08,block+.207,reach)+.058*sin(PI*span(t,.02,.46)),.37+.33*reach]
      const rot:V=[.19*(1-reach),0,PI/2-.53*(1-reach)]
      put(p,'wood-block',[0,0,.7])
      put(p,'wood-round',pos,rot,t<=.63?r:undefined,t<=.63?l:undefined)
      p.target=[0,block,.7]
      p.right=keys(t,[.63,point(pos,rot,r)],[.756,[-.31,.93,.524]],[.99,p.right])
      p.left=keys(t,[.63,point(pos,rot,l)],[.741,[.32,.88,.495]],[.97,p.left])
    }
  },
  {
    id:'stack-firewood',name:'Stack firewood',category,stance:'stand',duration:3.12,mode:'once',
    events:[{at:.48,name:'Align billet'},{at:.6,name:'Nest in stack'},{at:.69,name:'Release'}],breaks:[.09,.71,.97],
    sample(p,t){
      const reach=span(t,.09,.49),down=span(t,.485,.60),retract=span(t,.69,.98)
      brace(p,.54*reach+.19*down-.73*retract,-.115*(1-reach),.041*sin(2*PI*t))
      const r:V=[-.098,0,.082],l:V=[-.025,0,-.082]
      const pos:V=[-.143*(1-reach),mix(1.05,pileTop+.115,reach)-.115*down,.39+.387*reach]
      const rot:V=[.07*(1-down),-PI/2+.48*(1-reach),-.15*(1-reach)]
      put(p,'wood-rick',[0,0,.777])
      put(p,'wood-billet',pos,rot,t<=.69?r:undefined,t<=.69?l:undefined)
      p.target=[0,pileTop,.777]
      p.right=keys(t,[.69,point(pos,rot,r)],[.814,[-.38,.797,.516]],[.98,p.right])
      p.left=keys(t,[.69,point(pos,rot,l)],[.782,[.29,.826,.613]],[.96,p.left])
    }
  }
]
