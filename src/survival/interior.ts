import * as T from 'three'
import {fixed,rod,ball,foundations,type Builder} from '../animation/models'
import {props as bedLinen} from '../animation/rest'
import {props as cookware} from '../animation/cooking'
import {rng} from '../land'
import type {Environment} from '../environment'
import type {Fire} from './sim'
import type {Site} from './sites'
import type {Stock} from './supplies'
import {larderArt} from './larderArt'

const {PI,sin,cos}=Math
const oak=0x9e6038, heart=0xc98b51, bark=0x603722, iron=0x393330, flax=0xe0bf85
const signs=[-1,1]
const larderSite:Site={id:'larder',kind:'larder',x:-1.4,z:-2.32,stand:{x:-1.705,z:-1.4,yaw:PI-.399}}
const sites:Site[]=[
  {id:'bed',kind:'bed',x:-2.8,z:-.61,stand:{x:-2.8,z:-.2,yaw:0}},
  larderSite,
  {id:'chest',kind:'chest',x:-2.64,z:1.99,stand:{x:-2.64,z:1.13,yaw:0}},
  {id:'fire',kind:'fire',x:.56,z:-2.12,stand:{x:.46,z:-1.16,yaw:PI}},
  {id:'rack',kind:'rack',x:2.53,z:-2.4,stand:{x:2.53,z:-1.51,yaw:PI}},
  {id:'bench',kind:'bench',x:3.06,z:.63,stand:{x:2.72,z:.63,yaw:-PI/2}},
  {id:'exit',kind:'exit',x:-.5,z:2.79,stand:{x:-.5,z:2.34,yaw:0}}
]
const solids=[
  [-2.8,-1.43,1.21,2.26],[-2.64,1.99,1.52,.76],[.56,-2.37,2.17,1.27],
  [2.53,-2.4,1.27,.65],[3.06,.63,.5,1.45],[2.57,1.97,1.64,.9],
  [-3.53,.49,.4,.89],[3.24,-1.05,.61,.62],[larderSite.x,larderSite.z,1.52,.84]
]
function open(x:number,z:number){
  // Keep the foot of the bed clear for sitting, but close the sliver
  // behind the headboard now that the larder meets the back wall.
  return Math.abs(x)<3.51&&Math.abs(z)<2.64&&!solids.some(([u,v,w,h],i)=>
    Math.abs(x-u)<w/2+(i===4?.07:.19)&&Math.abs(z-v)<h/2+(i===0&&z>v?.065:.18))
}

// Bake plain boards and cut timbers into vertex-coloured batches.
function plank(g:T.Group,color:number,x:number,y:number,z:number,w:number,h:number,d:number){
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color}))
  m.position.set(x,y,z)
  g.add(m)
  return m
}

function background(){
  const c=document.createElement('canvas')
  c.width=c.height=512
  const ctx=c.getContext('2d')!,r=rng(234)
  const vignette=ctx.createRadialGradient(255,239,38,255,239,370)
  vignette.addColorStop(0,'#41463b')
  vignette.addColorStop(.58,'#1c2825')
  vignette.addColorStop(1,'#0b1416')
  ctx.fillStyle=vignette
  ctx.fillRect(0,0,512,512)
  ctx.fillStyle='#fbecbd0a'
  for(let j=0;j<24000;j++)ctx.fillRect(512*r(),512*r(),1,1)
  const tex=new T.CanvasTexture(c)
  tex.colorSpace=T.SRGBColorSpace
  return tex
}

// Baked contact around each solid, with a wider pool of shade at the
// backs of the two walls. The patch of window light follows the sun.
function groundLight(scene:T.Scene){
  const c=document.createElement('canvas')
  c.width=608;c.height=464
  const ctx=c.getContext('2d')!
  ctx.translate(304,232);ctx.scale(80,80)
  ctx.fillStyle='#130b0b'
  ctx.filter='blur(12px)'
  ctx.globalAlpha=.56
  for(const [x,z,w,d] of solids)ctx.fillRect(x-w/2,z-d/2,w,d)
  for(const a of [-.08,.12]){
    ctx.fillRect(-4,-3,8,.29+a);ctx.fillRect(-4,-3,.44+a,6)
    ctx.fillRect(3.74-a,-3,.3,6);ctx.fillRect(-4.1,2.92-a,8,.24)
  }
  ctx.globalAlpha=.34
  ctx.fillRect(-1.12,-.596,2.24,2.59)
  const shade=new T.Mesh(new T.PlaneGeometry(7.6,5.8),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(c),transparent:true,depthWrite:false
  }))
  shade.position.y=.006;shade.rotation.x=-PI/2;scene.add(shade)
  const light=document.createElement('canvas')
  light.width=256;light.height=256
  const ink=light.getContext('2d')!
  ink.filter='blur(5px)'
  ink.fillStyle='#fff'
  for(let x=0;x<3;x++)for(let z=0;z<2;z++)ink.fillRect(10+x*81,10+z*120,70,111)
  const beam=new T.Mesh(new T.PlaneGeometry(1.38,1.84),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(light),transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:0xffdd93
  }))
  beam.geometry.rotateX(-PI/2);scene.add(beam)
  return (e:Environment)=>{
    beam.material.opacity=e.daylight*(1-.98*e.cloud)*.231
    const sway=.54*Math.sin((e.hour-12)*.31)
    beam.position.set(-1.607-sway,.015,-1.248)
    beam.rotation.y=sway*.46
  }
}

// A painted depth cue behind the glass. Two layers of spruce silhouettes
// keep the windows from looking like opaque painted panels by moonlight.
function treeLine(){
  const c=document.createElement('canvas')
  c.width=c.height=240
  const ctx=c.getContext('2d')!,r=rng(24565)
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,240,240)
  for(const distant of [true,false]){
    ctx.fillStyle=distant?'#dee5de':'#9dafa8'
    for(let i=0;i<11;i++){
      const x=r()*260-10,y=(distant?11:94)+r()*111
      for(let j=0;j<7;j++){
        const w=8+j*6
        const h=y+24*j
        ctx.beginPath();ctx.moveTo(x,h);ctx.lineTo(x+w,h+45)
        ctx.lineTo(x-w,h+45);ctx.closePath();ctx.fill()
      }
    }
  }
  const tex=new T.CanvasTexture(c)
  tex.colorSpace=T.SRGBColorSpace
  return tex
}

export function interior(){
  const scene=new T.Scene(),r=rng(2345)
  scene.background=background()
  const wood=()=>[0x864928,0x985831,0xa5653c,0x9e6038,0xac6a3d][Math.floor(r()*5)]
  function fit(build:Builder,x=0,y=0,z=0,yaw=0){
    const g=new T.Group()
    build(g);g.position.set(x,y,z);g.rotation.y=yaw
    scene.add(g)
    return g
  }
  fit(foundations.bed,-2.8,0,-.46)
  fit(bedLinen['rest-wool'],-2.8,.459,-1.542)
  fit(foundations.bench,2.98,0,.63,-PI/2)
  fit(cookware.cookBowl,2.25,.834,1.93,.32)
  fit(cookware.cookPot,2.79,.831,2.025)
  const pane=new T.MeshBasicMaterial({map:treeLine()}),glass=new T.BoxGeometry(1.16,1.12,.045)
  // Each wall carries one opening. The glazing sits a hair inside the logs,
  // with a deep sill and hand-set mullions casting a shadow on the frame.
  function windowFrame(g:T.Group){
    plank(g,bark,0,1.71,0,1.48,1.5,.18)
    for(const s of signs){
      plank(g,heart,s*.624,1.72,.095,.119,1.36,.18)
      plank(g,heart,0,1.72+s*.631,.105,1.45,.134,.22)
    }
    for(let i=-1;i<=1;i++){
      if(i)plank(g,bark,i*.191,1.72,.189,.039,1.15,.056)
      else plank(g,bark,0,1.72,.189,1.13,.042,.056)
    }
    plank(g,oak,0,1.01,.207,1.59,.082,.411)
  }
  for(const [x,z,a] of [[-1.57,-2.69,0],[-3.52,.54,PI/2]]){
    const glassPane=new T.Mesh(glass,pane)
    const frame=fit(fixed(windowFrame),x,0,z,a)
    frame.add(glassPane)
    glassPane.position.set(0,1.72,.134)
  }
  const shell=fit(fixed(g=>{
    plank(g,0x291916,0,-.242,0,7.73,.34,5.97)
    for(let i=0;i<20;i++){
      const z=-2.755+i*.29
      const seam=(r()-.5)*5
      for(const s of signs){
        const end=s*3.82
        plank(g,wood(),(end+seam)*.5,-.065,z,Math.abs(end-seam)-.013,.13,.281)
        for(const x of [seam+.054*s,end-.316*s])plank(g,bark,x,.002,z,.023,.005,.025)
      }
      for(let j=0;j<18;j++){
        plank(g,j%3?0x814827:0xba7843,(r()-.5)*6.7,.001,z+(r()-.5)*.242,
          .089+r()*.688,.002,.005+r()*.007).rotation.y=.026*(r()-.5)
      }
    }
    // Dark chinking under the faceted logs, notched at the corner.
    plank(g,bark,0,1.33,-3,7.64,2.75,.151)
    plank(g,bark,-3.8,1.33,0,.151,2.75,6)
    for(let i=0;i<11;i++){
      const y=.12+i*.255
      rod(g,wood(),[-4.04,y,-2.977],[3.82,y,-2.977],.154)
      rod(g,wood(),[-3.825,y+.085,-3.2],[-3.825,y+.085,3.04],.157)
      for(const [x,z] of [[3.82,-2.977],[-3.825,3.04]]){
        const run=x>0
        for(let j=0;j<3;j++){
          const l=.002+j*.004
          rod(g,j===1?0xb0713d:heart,[x,run?y:y+.085,z],
            [x+(run?l:0),run?y:y+.085,z+(run?0:l)],.136-.046*j)
        }
      }
    }
    for(const x of [-3.58,3.46])plank(g,bark,x,1.39,-2.836,.17,2.78,.178)
    plank(g,bark,0,2.84,-2.95,7.84,.15,.33)
    plank(g,bark,-3.8,2.93,0,.34,.13,6.21)
    plank(g,bark,3.77,.069,0,.19,.29,5.91)
    for(const [x,w] of [[-2.5,2.67],[1.95,3.58]])plank(g,bark,x,.073,2.91,w,.29,.176)
    plank(g,heart,-.5,.031,2.91,1.32,.082,.28)
    for(const x of [-1.16,.16]){
      plank(g,oak,x,.196,2.88,.17,.45,.195)
      plank(g,heart,x,.435,2.88,.194,.035,.207)
    }
  }))
  const floorMesh=shell.children[0] as T.Mesh
  // The cutaway ceiling leaves the floor open to a soft key light.
  floorMesh.castShadow=false
  const shafts=groundLight(scene)
  const stone=()=>[0x927e6e,0x756c64,0x827872,0x7f6c5a,0xa89986][Math.floor(r()*5)]
  fit(fixed(g=>{
    function rock(x:number,y:number,z:number,w:number,h:number,d:number){
      const shape=new T.DodecahedronGeometry(1)
      const pos=shape.attributes.position
      const bevel=(v:number)=>Math.sign(v)*Math.pow(Math.abs(v),.42)*.53
      for(let i=0;i<pos.count;i++)pos.setXYZ(i,w*bevel(pos.getX(i)),h*bevel(pos.getY(i)),d*bevel(pos.getZ(i)))
      shape.computeVertexNormals()
      const m=new T.Mesh(shape,new T.MeshLambertMaterial({color:stone()}))
      m.position.set(x,y,z)
      m.rotation.y=(r()-.5)*.13;g.add(m)
    }
    for(let i=-2;i<=2;i++)rock(.44*i,.039,.14,.46,.131,1.13)
    plank(g,0x261d1a,0,.74,-.347,1.9,1.48,.311)
    for(const s of signs){
      plank(g,0x42312a,.801*s,.78,.018,.355,1.421,.725)
      for(let i=0;i<5;i++)rock(s*(.81+r()*.052),.203+i*.257,.063,.51,.295,.87)
      rod(g,iron,[s*.292,.119,-.192],[s*.292,.244,.4],.019)
      rod(g,iron,[s*.292,.086,.4],[s*.292,.39,.4],.022)
      ball(g,iron,[s*.292,.39,.4],[.041,.041,.041])
    }
    plank(g,0x473832,0,2.002,-.057,1.71,1.38,.407)
    for(let j=0;j<4;j++){
      const n=j%2?5:4,w=(2.03-j*.09)/n
      for(let i=0;i<n;i++)rock((i-(n-1)*.5)*w,1.612+j*.315,-.032-j*.046,w+.111,.409,.992)
    }
    plank(g,stone(),0,2.787,-.101,1.923,.127,1.017)
    plank(g,0x28221c,0,2.859,-.101,1.565,.026,.588)
    plank(g,oak,0,1.419,.168,2.4,.153,.831)
    plank(g,bark,0,1.309,.442,2.21,.081,.212)
    for(const s of signs)plank(g,oak,s*.817,1.206,.472,.196,.227,.196)
    for(let j=0;j<5;j++){
      const y=.181+j*.028,z=-.096+j*.094
      rod(g,j%2?0x291916:0x543529,[-.45,y,z],[.461,y+.045*sin(j*4),z+.042],.073)
    }
    // Hearth crane, iron hook and hanging ladle.
    rod(g,iron,[-.552,.272,.253],[-.552,1.17,.253],.02)
    rod(g,iron,[-.552,1.15,.253],[-.15,1.15,.384],.021)
    rod(g,iron,[-.15,1.15,.384],[-.15,.897,.384],.012)
    rod(g,iron,[.819,1.34,.612],[.812,.732,.629],.019)
    ball(g,iron,[.812,.715,.634],[.101,.124,.053])
  }),.56,0,-2.34)

  function crock(g:T.Group,x:number,y:number,z:number,c:number,s=1){
    rod(g,c,[x,y,z],[x,y+.2*s,z],s*.103,s*.146)
    rod(g,c,[x,y+.2*s,z],[x,y+.249*s,z],s*.146,s*.098)
    rod(g,c,[x,y+.25*s,z],[x,y+.285*s,z],s*.105,s*.11)
    rod(g,bark,[x,y+.285*s,z],[x,y+.29*s,z],s*.089)
  }
  fit(fixed(g=>{
    // A dovetailed sea chest, strapped lid and a single brass hasp.
    for(let i=0;i<3;i++){
      plank(g,wood(),-2.64,.132+i*.148,1.99,1.47,.142,.734)
      plank(g,i===2?heart:oak,-2.64,.534,1.734+.248*i,1.527,.095,.245)
    }
    for(const s of signs){
      const x=-2.64+s*.513
      for(const side of signs)plank(g,iron,x,.305,1.99+side*.373,.078,.54,.028)
      plank(g,iron,x,.59,1.99,.078,.022,.771)
      for(const y of [.11,.419,.541])ball(g,0xf0b952,[x,y,2.382],[.019,.019,.008])
      for(const z of [1.73,2.25])plank(g,bark,x,.062,z,.145,.12,.13)
    }
    plank(g,0xffba54,-2.64,.432,2.372,.133,.228,.041)
    plank(g,iron,-2.64,.418,2.4,.048,.091,.027)
    // Low linen-covered trestle table with peg-studded ends.
    for(let i=-1;i<=1;i++)plank(g,wood(),2.57,.78,1.97+.297*i,1.66,.102,.289)
    for(const s of signs){
      const x=2.57+.61*s
      for(const side of signs)rod(g,bark,[x,.005,1.97+.383*side],[x,.742,1.97+.237*side],.056,.074)
      plank(g,bark,x,.637,1.97,.16,.183,.835)
      plank(g,flax,x,.834,2.335,.023,.009,.023)
    }
    plank(g,oak,2.57,.239,1.97,1.51,.119,.089)
    plank(g,0xdbb788,2.19,.838,1.97,.534,.012,.918)
    plank(g,0xdbb788,2.19,.663,2.418,.534,.349,.021)
    for(const s of signs){
      plank(g,0x904530,2.19+s*.192,.847,1.97,.034,.007,.918)
      plank(g,0x904530,2.19+s*.192,.668,2.431,.034,.355,.006)
    }
    // Staves, barrel hoops, chopping board and a coarse storage sack.
    rod(g,oak,[3.24,0,-1.05],[3.24,.35,-1.05],.275,.332)
    rod(g,oak,[3.24,.35,-1.05],[3.24,.7,-1.05],.332,.271)
    for(const h of [.104,.35,.596]){
      const radius=.343-.163*Math.abs(.35-h)
      rod(g,iron,[3.24,h-.027,-1.05],[3.24,h+.027,-1.05],radius)
    }
    rod(g,heart,[3.24,.7,-1.05],[3.24,.723,-1.05],.264)
    ball(g,flax,[-3.444,.252,.57],[.239,.312,.276])
    rod(g,0xbd9768,[-3.444,.489,.57],[-3.44,.69,.57],.043,.115)
    rod(g,bark,[-3.444,.537,.57],[-3.44,.573,.57],.074)
    // Peg shelves over the wood rack and plain glazed slipware.
    plank(g,oak,2.59,1.441,-2.537,1.532,.099,.478)
    for(const s of signs){
      rod(g,bark,[2.59+s*.528,1.03,-2.798],[2.59+s*.528,1.409,-2.357],.038)
      plank(g,wood(),2.53+s*.569,.424,-2.39,.086,.848,.136)
      plank(g,bark,2.53+s*.486,.075,-2.39,.16,.15,.722)
    }
    plank(g,bark,2.53,.151,-2.39,1.22,.086,.666)
    crock(g,2.148,1.49,-2.534,0xb56639,1.36)
    crock(g,2.577,1.49,-2.562,0x526e65,.93)
    crock(g,2.864,1.49,-2.493,0xba7135,.62)
    crock(g,-.278,1.497,-2.095,0x4d655f,.766)
    crock(g,-1.179,1.053,-2.457,0xbb7742,.7)
    // Three little bundles of drying herbs hanging from a cord.
    rod(g,flax,[1.837,2.567,-2.651],[3.411,2.439,-2.651],.011)
    for(let i=0;i<3;i++){
      const x=2.03+i*.404,y=2.547-.032*i
      rod(g,flax,[x,y,-2.651],[x,y-.241,-2.64],.016)
      for(let j=0;j<11;j++){
        const a=j*2.4
        const c=[0x809242,0xb47443,0xbda557][i]
        const m=ball(g,c,[x+.098*cos(a),y-.231-r()*.176,-2.639+.06*sin(a)],[.046,.153,.032])
        m.rotation.z=.604*cos(a)
      }
    }
  }))
  // A woven runner. Edges and fringes follow the plank seams.
  fit(fixed(g=>{
    const red=0x9f4732,blue=0x445457
    plank(g,red,0,.01,.692,2.147,.01,2.487)
    for(const s of signs){
      for(const i of [0,1,2]){
        const c=i===0?blue:flax
        plank(g,c,0,.017,.692+s*(1.12-.085*i),2.146,.003,i===0?.11:.025)
        plank(g,c,s*(1.018-.05*i),.018,.692,i===1?.018:.036,.002,2.49)
      }
      for(let j=-24;j<=24;j++)plank(g,flax,.042*j,.01,.692+s*1.278,.017,.01,.073+r()*.047)
      for(let i=-3;i<=3;i++){
        for(let j=0;j<=1;j++)plank(g,j===0?flax:red,.232*i,.022+j*.003,.692+s*.794,.13-j*.065,.003,.13-j*.065).rotation.y=.785
      }
    }
    for(let j=0;j<4;j++){
      const w=.914-j*.087
      plank(g,[blue,flax,red,blue][j],0,.022+j*.003,.692,w,.003,w).rotation.y=.785
    }
    for(let i=-2;i<=2;i++)plank(g,flax,.098*i,.037,.692,.082,.003,.46-.172*Math.abs(i))
  }))
  // Reveal whole batches of stored supplies using index ranges.
  function stock(count:number,build:(g:T.Group,i:number)=>void){
    const ends:number[]=[0]
    const mesh=fit(fixed(g=>{
      for(let i=0;i<count;i++){
        const start=g.children.length
        build(g,i)
        let end=ends[i]
        for(let j=start;j<g.children.length;j++){
          const shape=(g.children[j] as T.Mesh).geometry
          end+=shape.index?.count??shape.attributes.position.count
        }
        ends.push(end)
      }
    })).children[0] as T.Mesh
    return (n:number)=>mesh.geometry.setDrawRange(0,ends[Math.max(0,Math.min(count,Math.floor(n)))])
  }
  const timber=stock(20,(g,i)=>{
    const x=2.53+(i%5-2)*.201,y=.292+Math.floor(i/5)*.173,z=-2.043+r()*.054
    rod(g,wood(),[x,y,-2.714],[x,y,z],.095)
    rod(g,heart,[x,y,z],[x,y,z+.007],.075)
  })
  const supplies=stock(6,(g,i)=>{
    const x=2.368+(i%3)*.18,y=1.565+Math.floor(i/3)*.149,z=-2.354
    ball(g,[0xba6937,0xd9944a,0xaa5044][i%3],[x,y,z],[.094,.107,.088])
    rod(g,0x637745,[x,y+.093,z],[x+.037,y+.17,z],.018)
  })
  const shelve=larderArt(scene,larderSite.x,larderSite.z)

  const sky=new T.HemisphereLight(0xf9e8d1,0x94726a,1.12)
  const key=new T.DirectionalLight(0xffddaa,1.95)
  key.position.set(3.7,7.1,3)
  key.castShadow=true
  key.shadow.mapSize.set(768,768)
  Object.assign(key.shadow.camera,{left:-5.35,right:5.35,bottom:-5.35,top:5.35,near:.1,far:19})
  key.shadow.normalBias=.017
  key.shadow.bias=-.00022
  const glow=new T.PointLight(0xff852e,0,7,1.52)
  glow.position.set(.54,.697,-1.731)
  const outside=new T.PointLight(0xb3dbff,1.54,4.21,1.76)
  outside.position.set(-2.93,1.69,.54)
  const wax=new T.PointLight(0xffb84e,2.54,4.4,1.64)
  wax.position.set(3.196,1.376,2.184)
  scene.add(sky,key,key.target,glow,outside,wax)
  fit(fixed(g=>{
    rod(g,iron,[0,0,0],[0,.035,0],.117,.14)
    rod(g,0xaa7a36,[0,.035,0],[0,.165,0],.044,.069)
    rod(g,flax,[0,.165,0],[0,.359,0],.038)
  }),3.196,.83,2.184)
  const wick=new T.Mesh(new T.OctahedronGeometry(.042),new T.MeshBasicMaterial({color:0xffed93}))
  wick.position.set(3.196,1.26,2.184)
  scene.add(wick)
  const fire=new T.Group()
  const coals=new T.MeshBasicMaterial(),flame=new T.CylinderGeometry(.013,.072,.407,6,3)
  flame.translate(0,.204,0)
  const shape=flame.attributes.position
  for(let j=0;j<shape.count;j++){
    const v=shape.getY(j)/.407
    shape.setX(j,shape.getX(j)*(1+.7*sin(v*PI))+.05*sin(v*PI*1.8))
    shape.setZ(j,shape.getZ(j)*(1+.6*sin(v*PI)))
  }
  const gradient=[],gold=new T.Color(0xffcf47),orange=new T.Color(0xff571b)
  for(let i=0;i<shape.count;i++){
    const h=shape.getY(i)/.407
    gradient.push(...new T.Color(0xfffad5).lerp(gold,h*1.3).lerp(orange,h*h).toArray())
  }
  flame.setAttribute('color',new T.Float32BufferAttribute(gradient,3))
  const flameMat=new T.MeshBasicMaterial({vertexColors:true})
  const cinders=new T.InstancedMesh(new T.OctahedronGeometry(.053),coals,16)
  const ember=new T.Object3D()
  for(let i=0;i<16;i++){
    const m=new T.Mesh(flame,flameMat)
    m.position.set((i%6-2.5)*.104,.271,.158*Math.cos(3.3*i)+.055)
    fire.add(m)
    ember.position.set(.56+.401*Math.sin(2.8*i),.296+i%3*.026,-2.221+.15*cos(i))
    ember.scale.set(1,.51,.733)
    ember.updateMatrix();cinders.setMatrixAt(i,ember.matrix)
  }
  scene.add(cinders,fire);fire.position.set(.56,0,-2.279)
  const night=new T.Color(0x99b7d2),morning=new T.Color(0xffe1ae)
  const dawn=new T.Color(0xffa252),moon=new T.Color(0x718ebb)
  const ice=new T.Color(0xbfdfee),light=new T.Color(0xfff0d1)
  function render(t:number,e:Environment,f:Fire,woods:number,provisions:number,larder:Stock){
    timber(woods);supplies(provisions);shelve(larder);shafts(e)
    const day=e.daylight,bright=day*(1-.58*e.cloud),flicker=.95+.036*sin(12*t)+.045*cos(7.41*t)
    pane.color.copy(moon).lerp(ice,day).lerp(light,bright).lerp(dawn,e.golden)
    key.color.copy(night).lerp(morning,day).lerp(dawn,e.golden)
    sky.color.copy(night).lerp(light,day)
    sky.intensity=.893+day*.56+e.flash
    key.intensity=.559+bright*1.348+e.flash
    outside.intensity=.773+3.38*day
    wax.intensity=2.65*flicker
    wick.scale.y=1.81+.27*sin(8*t)
    glow.intensity=flicker*(.985*f.embers+12.73*f.intensity)
    fire.visible=f.intensity>0
    coals.color.setRGB(.062+.83*f.embers,.019+.048*f.embers,.008)
    fire.children.forEach((child,i)=>{
      child.scale.y=(.48+f.intensity*1.34)*(.88+.258*sin(t*9+i*17)+.223*cos(t*11+i*2.7))
      child.rotation.z=.23*sin(6*t+i)+.14*cos(t*13+i*1.11)
    })
  }
  return {scene,open,sites,spawn:{x:-.5,z:1.84},render,center:new T.Vector3(0,.961,0),height:9.1,width:11.12}
}
