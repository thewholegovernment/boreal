import * as T from 'three'
import {Joinery,hearth,motes} from '../cabin'
import {foundations} from '../animation/models'
import {props as bedding} from '../animation/rest'
import type {Environment} from '../environment'
import type {Fire} from '../survival/sim'

const bark=0x67422e, dark=0x492d21, heart=0xc89759, rope=0xb28752, iron=0x44392d
const sides=[-1,1]
const pitch=(z:number)=>1.76+.363*z

// A loose layer of overlapping bark, weighted with poles. The shelter runs
// uphill toward the open front so rain falls behind the back wall.
function roof(g:T.Group){
  const m=new Joinery()
  for(let i=-3;i<=3;i++){
    const x=i*.699
    m.beam([x,pitch(-1.81),-1.81],[x,pitch(1.74),1.74],.165,.166,bark,7,0,heart,.15)
  }
  m.beam([-2.32,2.147,1.335],[2.35,2.147,1.335],.238,.268,0x765134,9,0,heart,.16)
  for(const side of sides){
    m.beam([2*side,1.49,1.308],[1.346*side,2.151,1.336],.136,.15,bark,6,0,heart)
    for(let i=0;i<3;i++){
      const x=side*(1.871+i*.05)
      m.beam([x,2.15,1.335],[x+.041,2.15,1.335],.294,.314,rope,7)
    }
  }
  m.beam([0,pitch(-1.824)+.104,-1.824],[0,pitch(1.788)+.104,1.788],4.829,.102,dark)
  const palette=[0x865238,0x885b39,0x946446,0x845234,0x694537,0x765336]
  for(let j=0;j<7;j++){
    const z=j*.507-1.878
    for(let i=0;i<13;i++){
      const x=-2.267+i*.375+(j%2)*.053
      const a=z-.095*m.r(),b=z+.61
      const hue=palette[Math.floor(m.r()*palette.length)]
      m.beam([x,pitch(a)+.234,a],[x+.031*m.r(),pitch(b)+.143,b],.38,.067,hue,4,(m.r()-.5)*.09)
      if(j<4&&m.r()>.67){
        const u=x+m.r()*.257-.144,v=a+.042
        m.beam([u,pitch(v)+.266,v],[u+.021,pitch(v+.19)+.226,v+.19],.148,.017,0x675d2e)
      }
    }
  }
  for(const z of [-1.24,.49,1.683])
    m.beam([-2.463,pitch(z)+.291,z],[2.451,pitch(z)+.284,z+.031],.151,.151,0x4d3a2a,7,.14,heart,.14)
  const mesh=m.add(g)
  // Peel the roof from the eave up. The shadow pass still shades the bed
  // and character even as the inspection cut follows the camera inward.
  const edge={value:3}
  const mat=mesh.material
  const prepare=mat.onBeforeCompile
  mat.customProgramCacheKey=()=> 'lean-to-roof'
  mat.onBeforeCompile=(shader,renderer)=>{
    prepare.call(mat,shader,renderer)
    shader.uniforms.cutEdge=edge
    shader.fragmentShader='uniform float cutEdge;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
      #include <clipping_planes_fragment>
      float dotPattern=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if(woodSurface.z>cutEdge+.32*dotPattern)discard;
    `)
  }
  return (p:T.Vector3)=>{
    const range=Math.max(Math.abs(p.x-g.position.x)-2,Math.abs(p.z-g.position.z)-1.49)
    edge.value=-2.4+4.51*T.MathUtils.smoothstep(range,.01,1.1)
  }
}

function shelter(g:T.Group){
  const frame=new Joinery(),inside=new Joinery()
  for(const side of sides){
    const x=side*2
    frame.beam([x,-.126,1.32],[x,2.19,1.32],.23,.23,bark,8,.11,heart,.178)
    frame.beam([x,-.11,-1.45],[x,1.289,-1.45],.212,.24,dark,8,0,heart)
    for(let i=0;i<5;i++){
      const y=1.817+i*.043
      frame.beam([x,y,1.32],[x,y+.041,1.32],.256,.256,i%2?rope:0x96683a,8)
    }
    for(let j=0;j<7;j++){
      const y=.056+j*.171
      const end=Math.min(1.411,2.79-j*.575)
      frame.beam([x,y,-1.583],[x,y,end],.211,.199,0x70462d,8,.1,heart,.13)
    }
    frame.beam([x,1.243,-1.65],[x,2.172,1.333],.129,.131,bark,7,.15,heart,.11)
  }
  for(let i=0;i<7;i++){
    const y=.066+.167*i
    frame.beam([-2.14,y,-1.45],[2.14,y,-1.45],.258,.212,0x7a513b,7,.03,heart,.12)
  }
  // A peg rail with wool mitts and a striped blanket drying at the back.
  inside.beam([-.3,.904,-1.291],[1.69,.904,-1.291],.075,.121,dark)
  for(let i=0;i<5;i++){
    const x=.03+i*.338
    inside.beam([x,.88,-1.291],[x,.982,-1.136],.046,.046,heart,7)
    if(i!==0&&i!==1)continue
    const drop=.547+i*.042
    inside.beam([x,.957,-1.139],[x-.046,drop,-1.221],.129,.13,0x966649,6)
    inside.beam([x+.014,.909,-1.158],[x,.97,-1.141],.141,.153,0xd0b882,6)
    inside.beam([x,.718,-1.18],[x+.089,drop+.054,-1.174],.069,.07,0x9b6c44,6)
  }
  for(let j=0;j<5;j++){
    const x=.66+j*.175,z=-1.102-.024*(j%2)
    inside.beam([x,.974,-1.17],[x-.011,.367+.016*(j%2),z],.178,.081,0xb14a30)
    inside.beam([x,.974,-1.239],[x,.974,-1.139],.178,.089,0xb55134,4,0,0x9c3e23)
  }
  for(let j=0;j<3;j++){
    const y=.446+.052*j,z=-1.037-.008*j
    inside.beam([.568,y,z],[1.454,y+.014,z-.011],.026,j===1?.058:.033,j===1?0x423838:0xd5b586)
  }
  frame.add(g)
  inside.add(g,false,'warm')
  const roll=new T.Group()
  roll.position.set(-.7,.004,.05)
  foundations.bedroll(roll)
  const pillow=new T.Group()
  bedding['rest-pillow'](pillow)
  pillow.position.set(0,.019,-.754)
  roll.add(pillow)
  g.add(roll)
  return roll
}

function lantern(g:T.Group){
  const mount=new Joinery(),casework=new Joinery(),glass=new Joinery()
  mount.beam([2,1.927,1.271],[2,1.968,1.818],.058,.069,dark)
  mount.beam([2,1.963,1.726],[2,1.774,1.726],.024,.026,iron,6)
  mount.add(g)
  const lamp=new T.Group()
  lamp.position.set(2,1.54,1.726)
  g.add(lamp)
  glass.beam([0,-.127,0],[0,.127,0],.191,.191,0xffe59e,6)
  for(const y of [-.153,.136])casework.beam([0,y-.026,0],[0,y+.026,0],.252,.252,iron,8)
  for(let i=0;i<6;i++){
    const x=Math.cos(i*Math.PI/3)*.101,z=Math.sin(i*Math.PI/3)*.101
    casework.beam([x,-.127,z],[x,.118,z],.017,.017,iron)
  }
  casework.beam([0,.144,0],[0,.192,0],.181,.18,0xa85f2e,8)
  casework.beam([0,.189,0],[0,.238,0],.103,.104,iron,8)
  casework.add(lamp)
  const pane=glass.add(lamp,true)
  const light=new T.PointLight(0xff982d,0,5.2,1.65)
  light.position.set(1.81,1.58,1.928)
  g.add(light)
  return (t:number,night:number)=>{
    pane.material.color.setScalar(.4+.67*night)
    light.intensity=(.18+5.53*night)*(1+.04*Math.cos(t*6)+.021*Math.sin(t*8))
  }
}

export function camp(scene:T.Scene,hut:T.Group,fire:T.Group){
  const roll=shelter(hut)
  const peel=roof(hut),lamp=lantern(hut),flame=hearth(fire,true)
  const smoke=motes(scene,8,false),halo=motes(scene,2,true)
  for(const layer of [smoke,halo])layer.mesh.geometry.boundingSphere=new T.Sphere(fire.position.clone(),11)
  function render(t:number,e:Environment,state:Fire,p:T.Vector3){
    const night=T.MathUtils.smoothstep(e.dusk+.15*e.cloud+.075*e.snowfall,.06,.96)
    const h=hut.position,f=fire.position
    peel(p)
    lamp(t,night)
    const pulse=flame(t,night,e,state)
    const power=.85*Math.sqrt(state.intensity)+.15*state.embers
    halo.mesh.visible=night>.003
    if(halo.mesh.visible){
      halo.centers.setXYZW(0,h.x+2.09,h.y+1.682,h.z+1.92,1.37)
      halo.tints.setXYZW(0,1,.62,.19,.38*night)
      halo.centers.setXYZW(1,f.x+.134,f.y+.241+.48*power,f.z+.228,2.52*power*pulse)
      halo.tints.setXYZW(1,1,.43,.084,.22*power*night*pulse)
      halo.finish()
    }
    smoke.mesh.visible=power>.01
    if(smoke.mesh.visible){
      for(let i=0;i<8;i++){
        const d=(t*.351+i/8)%1,drift=d*(1+d)*1.9
        smoke.centers.setXYZW(i,f.x+.17*Math.sin(t*2+12*d)+drift*e.windX,
          f.y+.19+.54*power+(2.76-e.wind)*d,f.z+.164*Math.cos(7*d+t)+drift*e.windZ,.48+1.53*d)
        const tint=.52-.3*night
        smoke.tints.setXYZW(i,tint+night*(1-d)**2,tint+.12*(1-d),tint,.114*Math.sin(Math.PI*d)*(1-d*.66)*power)
      }
      smoke.finish()
    }
  }
  // The wool shares a material with the live animation library. Only change
  // the local structural materials when staging foreground cutaways.
  return {render,cutaway:hut.children.filter(o=>o!==roll)}
}
