import * as T from 'three'
import {costume,joints,type Rig} from './figureArt'
import {prop} from './figureTools'
import type {Action,Trade} from './types'

const {PI,sin,cos,min,max}=Math, TAU=PI*2
const {lerp,smoothstep}=T.MathUtils
const wool=new T.MeshLambertMaterial({vertexColors:true,color:new T.Color(1.13,1.1,1.05)})
// The same weave in reflected candlelight. No extra light or pass.
const candle=wool.clone()
// Preserve dark leather and hair. Warm the underlying cloth colour
// according to the distance from the table, hearth or service counter.
candle.onBeforeCompile=shader=>{
  shader.vertexShader='varying float bounce;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vec3 roomPoint=(modelMatrix*vec4(transformed,1.)).xyz;
    vec3 counter=roomPoint-(roomPoint.x<361.?vec3(356.95,2.55,968.63):vec3(371.45,2.55,975.63));
    vec3 table=roomPoint-vec3(351.16,2.32,972.);
    vec3 stove=roomPoint-vec3(349.43,1.68,971.92);
    bounce=.105+.56/(.83+dot(counter,counter))+.5/(.83+dot(table,table))+.39/(.83+dot(stove,stove));
  `)
  shader.fragmentShader='varying float bounce;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight+=diffuseColor.rgb*vec3(1.,.57,.29)*bounce;
    #include <opaque_fragment>
  `)
}
const thread=new T.MeshBasicMaterial({color:0xbaa07b})
const filament=new T.CylinderGeometry(.003,.003,1,4)
const down=new T.Vector3(0,-1,0)
const up=new T.Vector3(0,1,0)
const dir=new T.Vector3(), bend=new T.Vector3()
const shade=new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false})
const shadow=new T.CircleGeometry(.44,16)
const rgba=new T.Float32BufferAttribute(new Float32Array(shadow.attributes.position.count*4),4)
rgba.setXYZW(0,.022,.008,.004,.52)
shadow.setAttribute('color',rgba)
shadow.rotateX(-PI/2)

// Analytic two-link solve. All targets, tool grips and poles are expressed
// relative to the same pair of feet, never in streamed world coordinates.
function reach(first:T.Bone,last:T.Bone,goal:T.Vector3,upper:number,lower:number,
  poleX:number,poleY:number,poleZ:number){
  dir.subVectors(goal,first.position)
  const d=max(.04,min(upper+lower-.0001,dir.length()))
  dir.normalize()
  const along=(upper*upper+d*d-lower*lower)/(2*d)
  bend.set(poleX,poleY,poleZ)
  bend.addScaledVector(dir,-dir.dot(bend)).normalize()
  last.position.copy(first.position).addScaledVector(dir,along).addScaledVector(bend,Math.sqrt(max(0,upper*upper-along*along)))
  first.quaternion.setFromUnitVectors(down,bend.subVectors(last.position,first.position).normalize())
  last.quaternion.setFromUnitVectors(down,dir.subVectors(goal,last.position).normalize())
}

// Work in short bouts, easing into a rest while the tool is low. Cue
// detection and posing both consume this clock, including after a time skip.
const bouts:Partial<Record<Action,number>>={
  hammer:6*1.42, saw:7*1.24, chop:4*2.18, hoe:5*2.02,
  sweep:5*TAU/3.4, stitch:6*TAU/4.07
}
export function workTime(action:Action,seconds:number) {
  const active=bouts[action]
  if(!active)return seconds
  const rest=2.3, ramp=.24
  const cycle=Math.floor(seconds/(active+rest))
  const t=seconds-cycle*(active+rest)-ramp
  const ease=(d:number)=>d<ramp?(ramp+d)**2/(4*ramp):d
  const elapsed=t<active/2?ease(t):active-ease(max(-ramp,active-t))
  return cycle*active+elapsed
}

function stroke(seconds:number,period:number,hit:number) {
  const t=(seconds/period)%1
  // Long backswing, accelerating cut and a short rebound at contact.
  const fall=hit-.23
  if(t<fall) return .81*(1-smoothstep(t,0,fall))
  if(t<hit) return ((t-fall)/.23)**2
  return 1-.09*sin(PI*smoothstep(t,hit,hit+.085))-.19*smoothstep(t,hit+.085,1)
}

export function figure(index:number,woman:boolean,trade:Trade) {
  const root=new T.Group()
  const {geometry,width}=costume(index,woman,trade)
  const person=new T.SkinnedMesh(geometry,wool)
  person.name='Resident'
  person.castShadow=person.receiveShadow=true
  person.boundingSphere=geometry.boundingSphere!
  const rig={} as Rig
  const bones=joints.map(name=>{
    const bone=rig[name]=new T.Bone()
    bone.name=name
    person.add(bone)
    return bone
  })
  person.bind(new T.Skeleton(bones),new T.Matrix4())
  const {body,head,mantle,hem}=rig
  body.scale.x=hem.scale.x=mantle.scale.x=width
  const hands=[new T.Vector3(),new T.Vector3()]
  const [right,left]=hands
  const legs=[rig.rightThigh,rig.leftThigh],boots=[rig.rightBoot,rig.leftBoot],feet=[rig.rightFoot,rig.leftFoot]
  const arms=[rig.rightArm,rig.leftArm],sleeves=[rig.rightSleeve,rig.leftSleeve]
  const item=new T.Mesh(undefined,wool),line=new T.Mesh(filament,thread)
  item.castShadow=item.receiveShadow=true
  item.name='Handwork'
  const spot=new T.Mesh(shadow,shade)
  spot.position.y=.019
  root.add(spot,person,item,line)
  let current:Action|undefined
  // Save *targets*, never solved joint rotations. The same IK preserves
  // limb lengths as a walker settles, greets a visitor and sets off again.
  const previousHands=hands.map(v=>v.clone())
  const previousFeet=feet.map(b=>b.position.clone())
  const previousHip=new T.Vector3()
  const previousTurn=new T.Quaternion()
  let settling=0

  function grip(p:T.Vector3,x:number,y:number,z=0) {
    p.set(x,y,z).applyQuaternion(item.quaternion).add(item.position)
  }
  function string(a:T.Vector3,b:T.Vector3) {
    line.position.lerpVectors(a,b,.5)
    line.scale.y=dir.subVectors(a,b).length()
    line.quaternion.setFromUnitVectors(up,dir.normalize())
  }

  function pose(action:Action,seconds:number,stride:number,look:number,cold:boolean,dt=-1,inside=false,nodToGuest=0){
    person.material=item.material=inside?candle:wool
    if(action!==current){
      const model=prop(action)
      if(model)item.geometry=model
      item.visible=!!model
      line.visible=action==='fish'||action==='stitch'
      settling=0
      if(!model&&current&&dt>=0){
        previousHip.copy(body.position)
        previousTurn.copy(body.quaternion)
        for(let i=0;i<2;i++){
          previousHands[i].copy(hands[i])
          previousFeet[i].copy(feet[i].position)
        }
        settling=.236
      }
      current=action
    }
    settling=dt<0?0:max(0,settling-dt)
    const blend=smoothstep(settling,0,.236)
    const walking=action==='walk'||action==='basket'||action==='crate'
    const step=stride/1.35
    const weight=walking?sin(TAU*step):0
    const swing=walking?cos(TAU*step):0
    const breath=sin(seconds*2.17+.7*index)
    const rhythm=sin(seconds*1.4+.4*index)
    const loaded=action==='crate'||action==='basket'
    let x=walking?-.033*weight:.011*rhythm
    let y=walking?.915-.031*cos(2*TAU*step):.957+.004*breath
    let z=0, stance=.137, pitch=walking?.078:.015+.012*breath, turn=-.12*swing, nod=.035*breath
    right.set(-.317*width,y-.148,.084-.265*swing)
    left.set(.317*width,y-.148,.084+.265*swing)
    item.rotation.set(0,0,0)

    if(loaded) {
      pitch=-.038
      turn*=.31
      item.position.set(x,y+.039,.374)
      item.rotation.set(.025*weight,turn,.022*swing)
      grip(right,action==='crate'?-.268:-.23,-.043)
      grip(left,action==='crate'?.268:.23,-.043)
      nod=.18
    } else switch(action) {
      case 'hammer': {
        const cut=stroke(seconds,1.42,.57)
        const swing=1.84*cut-.27
        pitch=.044+.25*cut
        y-=.037*cut
        turn=-.24+.36*cut
        x=-.052+.073*cut
        stance=.21
        nod=.32
        item.position.set(-.269*(1-cut),lerp(1.47,.949,cut),.243+.086*cut)
        item.rotation.x=swing
        right.copy(item.position)
        left.set(.298,.91,.545)
        break
      }
      case 'saw': {
        const push=.5-.5*cos(TAU*seconds/1.24)
        pitch=.266+.156*push
        turn=.17*push-.115
        y-=.049
        stance=.207
        nod=.264
        item.position.set(-.18,.923,.181+.31*push)
        right.copy(item.position)
        left.set(.187,.91,.625)
        break
      }
      case 'chop': {
        const cut=stroke(seconds,2.18,.6)
        stance=.239
        pitch=-.113+.54*cut
        y-=.151*cut
        z=-.094*cut
        turn=.18*(1-cut)
        nod=.38
        const angle=lerp(-.88,1.91,cut)
        item.position.set(-.091*(1-cut),lerp(1.766,.84,cut),lerp(.31,.227,cut)+.216*sin(PI*cut))
        item.rotation.x=angle
        right.copy(item.position)
        grip(left,0,.179-.047*cut)
        break
      }
      case 'hoe':
      case 'sweep': {
        const sweep=action==='sweep'
        const cut=sweep?.5+.5*sin(seconds*3.4):stroke(seconds,2.02,.56)
        stance=.194
        pitch=sweep?.153:.071+.26*cut
        turn=sweep?-.33+.66*cut:.18-.16*cut
        nod=.29
        const angle=sweep?2.717:lerp(1.71,2.62,cut)
        item.rotation.set(angle,turn,sweep?.23-.46*cut:0,'YXZ')
        item.position.set(-.134+.104*cut,sweep?1.214-.023*Math.abs(2*cut-1):lerp(1.435,1.19,cut),sweep?.27:.228+.096*cut)
        right.copy(item.position)
        grip(left,0,sweep?.302:.342)
        break
      }
      case 'fish': {
        const tug=Math.pow(.5+.5*rhythm,8)
        item.position.set(-.148,y+.144+.106*tug,.306)
        item.rotation.x=1.286+.031*breath-.21*tug
        right.copy(item.position)
        grip(left,0,.174)
        grip(bend,0,1.95,.051)
        string(bend,dir.set(bend.x,-1.21,bend.z+.165))
        nod=.114
        break
      }
      case 'read':
        nod=.433
        item.position.set(.013*rhythm,y+.203+.015*breath,.382)
        item.rotation.x=-.45
        grip(right,-.145,-.009)
        grip(left,.145,-.009)
        break
      case 'cup': {
        const sip=smoothstep(cos(min(seconds%13.2,4.4)*1.43+PI),-.33,.716)
        nod=.133-.238*sip
        item.position.set(-.212*(1-sip),lerp(1.037,1.572,sip),.301+.098*sin(PI*sip))
        item.rotation.x=-.636*sip
        grip(right,-.066,0)
        break
      }
      case 'stitch': {
        const pull=.5-.5*cos(seconds*4.07)
        nod=.383
        pitch=.111
        item.position.set(.023,y+.192+.023*rhythm,.364)
        grip(left,.107,.005)
        grip(right,-.046-.324*pull,.041+.217*pull)
        grip(bend,-.041,.024)
        string(bend,right)
        break
      }
      case 'wave':
        turn=.14
        right.set(-.471+.137*sin(seconds*6.64),1.741+.032*rhythm,.225)
        break
      case 'chat':
        turn=.137*rhythm
        nod=.071*sin(seconds*3.3)
        right.set(-.259+.144*rhythm,1.018+.23*breath,.327+.072*rhythm)
        left.set(.302,1.073-.134*rhythm,.228)
        break
    }

    body.position.set(x,y,z)
    body.rotation.set(pitch,turn,.028*weight,'YXZ')
    if(blend){
      body.position.lerp(previousHip,blend)
      body.quaternion.slerp(previousTurn,blend)
    }
    head.position.set(0,.563,.031).applyQuaternion(body.quaternion).add(body.position)
    head.rotation.set(pitch*.51+nod+.24*nodToGuest,look+turn*.49,.022*rhythm,'YXZ')
    hem.position.copy(body.position)
    hem.rotation.set(.038*weight,-.054*swing,.021*weight)
    hem.scale.z=walking?1.16+.153*Math.abs(swing):1
    if(walking&&woman) hem.position.z+=.032
    mantle.position.copy(body.position)
    mantle.quaternion.copy(body.quaternion)
    mantle.scale.set(cold?width:.001,cold?1:.001,cold?1:.001)

    for(let i=0;i<2;i++) {
      const side=i*2-1
      const phase=(step+i*.5)%1
      const lift=walking&&phase>.5?sin(TAU*(phase-.5)):0
      const forward=phase<=.5?.3375-1.35*phase:-.3375*cos(TAU*(phase-.5))-.052*sin(TAU*(phase-.5)*2)
      const foot=feet[i]
      foot.position.set(side*(walking?.106:stance),.1+.136*lift,walking?forward:.044*side)
      foot.rotation.set(-lift*.324*cos(TAU*phase),side*(walking?.043:.19),0)
      if(blend){
        hands[i].lerp(previousHands[i],blend)
        foot.position.lerp(previousFeet[i],blend)
      }
      legs[i].position.copy(body.position)
      legs[i].position.x+=side*.099*width
      reach(legs[i],boots[i],foot.position,.443,.443,side*.12,0,1)

      arms[i].position.set(side*.222*width,.432,-.01).applyQuaternion(body.quaternion).add(body.position)
      const high=smoothstep(hands[i].y,1.247,1.577)
      reach(arms[i],sleeves[i],hands[i],.313,.337,side*(.39+.45*high),-1,-.68)
    }
  }

  pose('idle',0,0,0,false)
  return {root,pose}
}
