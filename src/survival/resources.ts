import * as T from 'three'
import {floor,bank,pathDistance,rng,slope,smooth} from '../land'
import type {Environment} from '../environment'
import type {Site} from './sites'
import type {Circle} from '../region'
import {models} from './harvestModels'

const {cos,sin,PI,hypot,atan2}=Math
const fallSeconds=1.68
type Species='branches'|'berries'|'mushrooms'|'tree'
type Root={site:Site,center:Circle,logs:Site[],spin:number,hitTime:number,y:number,pitch:number,roll:number}
type Ledger=Record<string,number>

// The forest is dense. Test the full run of a falling trunk and reserve a
// clear working side before choosing the gap closest to the axe direction.
function landing(site:Site,yaw:number,open:(x:number,z:number)=>boolean){
  let best={angle:yaw,side:1},score=-Infinity
  const y=floor(site.x,site.z)
  for(let k=0;k<24;k++){
    const angle=yaw+(k%2?1:-1)*Math.ceil(k*.5)*PI/12
    const x=sin(angle),z=cos(angle)
    let value=0
    for(let d=.65;d<4.5;d+=.32){
      const px=site.x+d*x,pz=site.z+d*z
      if(open(px,pz))value++
      if(Math.abs(floor(px,pz)-y)>.23)value-=.75
    }
    for(const side of [1,-1]){
      let access=0
      for(const [d,w] of [[1.27,.48],[2.12,.854],[2.92,.48]]){
        if(open(site.x+d*x+side*w*z,site.z+d*z-side*w*x))access+=20
      }
      const quality=access+value-k*.45
      if(quality>score){score=quality;best={angle,side}}
    }
    if(score>=73)break
  }
  return best
}

export function resources(scene:T.Scene,open:(x:number,z:number)=>boolean,records:Ledger){
  const sites:Site[]=[],circles:Circle[]=[],roots:Root[]=[]
  const random=rng(56291)
  function add(kind:Species,x:number,z:number){
    if(!open(x,z)||bank(x,z)<.36||slope(x,z)>.29)return
    const tree=kind==='tree'
    if(roots.some(r=>hypot(r.site.x-x,r.site.z-z)<(tree?4.75:r.logs.length?2:1.6)))return
    const id=kind+'-'+roots.length
    const site:Site={kind,id,x,z}
    const logs:Site[]=tree?['a','b'].map(s=>({id:id+'-'+s,kind:'log',x,z,disabled:true})):[]
    const center={x,z,r:.26}
    if(tree)circles.push(center)
    sites.push(site,...logs)
    const pitch=atan2(floor(x,z-.4)-floor(x,z+.4),.8)
    const roll=atan2(floor(x+.4,z)-floor(x-.4,z),.8)
    roots.push({site,center,logs,spin:random()*PI*2,hitTime:-Infinity,y:floor(x,z),pitch,roll})
  }
  for(const [x,z] of [[4,-4.15],[-6.65,3.96],[5.5,11],[-5.19,-11.52],[-17.85,-5.75],[22,-5.5]])add('tree',x,z)
  for(const [x,z] of [[2.25,-1.85],[-4,2.55],[4.56,4.74],[-10,-.36],[8.64,.83],[4,-10.11],[25.3,-1.27]])add('branches',x,z)
  for(const [x,z] of [[6.1,1.25],[-9.29,2.61],[-1.25,6.14],[4.2,-7.26]])add('berries',x,z)
  for(const [x,z] of [[-6.45,-.6],[1.85,5.25],[9.64,2.07],[-10.71,-4.42]])add('mushrooms',x,z)
  // Stable ledger keys use deterministic sampling, independent of harvest order.
  for(const kind of ['tree','branches','berries','mushrooms'] as const){
    for(let i=0;i<268;i++){
      const r=i<65?32:97,x=r*(random()*2-1),z=r*(random()*2-1)
      if((x>-11&&x<11&&z>-10&&z<8)||pathDistance(x,z)<(kind==='tree'?.86:-.2))continue
      if(kind==='tree'&&(!open(x+1,z)||!open(x-1,z)||!open(x,z+1)||!open(x,z-1)))continue
      add(kind,x,z)
    }
  }
  // The standing deadwood opens the same small sightline around the player
  // as the surrounding live forest. Only upward-facing surfaces collect snow.
  const mat=new T.MeshLambertMaterial({vertexColors:true})
  const wet={value:new T.Vector2()},traveller={value:new T.Vector3()}
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{wet,traveller})
    s.vertexShader='uniform vec2 wet; uniform vec3 traveller; varying vec3 delta;\n'+s.vertexShader
      .replace('#include <project_vertex>',`
        #include <project_vertex>
        delta=mvPosition.xyz-(viewMatrix*vec4(traveller,1.)).xyz;
        float cap=smoothstep(.36,1.02,wet.x*(.12+.91*max(0.,(mat3(instanceMatrix)*normal).y)));
        vColor.rgb=mix(vColor.rgb*(1.-wet.y*.18),vec3(.71,.78,.86),cap);
      `)
    s.fragmentShader='varying vec3 delta;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(delta.z>.31 && length(delta.xy)<.62)discard;
    `)
  }
  const layers:Record<string,T.InstancedMesh>={}
  for(const [name,build] of Object.entries(models)){
    const g=new T.Group()
    build(g)
    const mesh=new T.InstancedMesh((g.children[0] as T.Mesh).geometry,mat,name==='chip'?10:name==='log'?circles.length*2:roots.length)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.count=0
    mesh.castShadow=mesh.receiveShadow=true
    mesh.frustumCulled=false
    layers[name]=mesh
    scene.add(mesh)
  }
  const groups=Object.values(layers)
  const dummy=new T.Object3D(),vertical=new T.Vector3(0,1,0)
  function put(name:string,x:number,y:number,z:number,yaw:number,pitch=0,roll=0,w=1,h=1,twist=0){
    const mesh=layers[name]
    dummy.position.set(x,y,z);dummy.rotation.set(pitch,yaw,roll,'YXZ');dummy.scale.set(w,h,w)
    if(twist)dummy.rotateOnAxis(vertical,twist)
    dummy.updateMatrix()
    mesh.setMatrixAt(mesh.count++,dummy.matrix)
  }

  let now=0
  const falling:Root[]=[]
  function advance(dt:number){
    now+=dt
    for(let i=falling.length-1;i>=0;i--){
      if(now-falling[i].hitTime<fallSeconds)continue
      refresh(falling[i])
      falling.splice(i,1)
    }
  }
  const splinters={time:-Infinity,x:0,y:0,z:0,angle:0}
  function moveSite(site:Site,root:Root,d:number,w:number){
    const {x,z}=root.center
    const {id}=root.site
    const angle=records[id+'-yaw']
    const side=records[id+'-side']
    site.x=x+sin(angle)*d;site.z=z+cos(angle)*d
    const yaw=angle-side*PI/2
    site.stand={x:site.x-sin(yaw)*w,z:site.z-cos(yaw)*w,yaw}
  }
  function refresh(root:Root){
    const {site,logs}=root
    const stage=records[site.id]||0
    if(!logs.length){site.disabled=stage!==0;return}
    if(stage<3){
      site.kind='tree';site.disabled=false;site.stand=undefined
      for(const log of logs)log.disabled=true
      return
    }
    if(now-root.hitTime<fallSeconds){site.disabled=true;return}
    site.disabled=stage===4
    site.kind='trunk'
    moveSite(site,root,2.12,.854)
    logs.forEach((log,i)=>{
      moveSite(log,root,1.27+i*1.65,.48)
      log.disabled=stage!==4||!!records[log.id]
    })
  }
  function restore(){
    falling.length=0
    splinters.time=-Infinity
    for(const root of roots){
      if(root.logs.length)Object.assign(root.site,{x:root.center.x,z:root.center.z})
      root.hitTime=-Infinity
      refresh(root)
    }
  }
  function hit(site:Site,yaw:number){
    if(site.disabled)return
    const {x,z,id,kind}=site
    if(kind!=='tree'&&kind!=='trunk'){site.disabled=true;records[id]=1;return}
    const root=roots.find(r=>r.site===site)!
    const stage=records[id]=(records[id]||0)+1
    splinters.time=now;splinters.angle=yaw
    splinters.x=x-.18*sin(yaw);splinters.z=z-.18*cos(yaw);splinters.y=floor(x,z)+(kind==='tree'?1.1:.41)
    if(kind==='tree'){
      root.hitTime=now
      records[id+'-yaw']=yaw
      if(stage===3){
        const {angle,side}=landing(site,yaw,open)
        falling.push(root)
        records[id+'-side']=side
        records[id+'-yaw']=angle
      }
    }
    refresh(root)
  }
  restore()
  const frustum=new T.Frustum(),matrix=new T.Matrix4(),bounds=new T.Sphere()
  function update(_t:number,e:Environment,pos:T.Vector3,held?:Site,camera?:T.Camera){
    if(camera)frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const t=now
    wet.value.set(e.snow,e.wetness)
    traveller.value.copy(pos);traveller.value.y+=1.1
    for(const m of groups)m.count=0
    for(const root of roots){
      const {site,logs,spin,y,pitch,roll}=root
      const {x,z}=root.center
      if(camera){
        bounds.center.set(x,y+(logs.length?1.25:.4),z)
        bounds.radius=logs.length?5:1.12
        if(!frustum.intersectsSphere(bounds))continue
      }else if((pos.x-x)**2+(pos.z-z)**2>16*16)continue
      if(!logs.length){
        if(site.kind==='berries'){
          put('bush',x,y,z,spin)
          if(!site.disabled)put('fruit',x,y,z,spin)
        }else if(!site.disabled&&held!==site){
          put(site.kind==='branches'?'sticks':'mushrooms',x,y,z,spin,
            pitch*cos(spin)-roll*sin(spin),roll*cos(spin)+pitch*sin(spin))
        }
        continue
      }
      const stage=records[site.id]||0,age=t-root.hitTime
      const angle=stage?records[site.id+'-yaw']:0
      const height=1+.107*cos(spin*3)
      put('stump',x,y,z,spin)
      if(stage<3){
        const sway=age<.62?.023*sin(age*18)*Math.exp(-age*5):0
        put('snag',x,y+.55,z,spin,sway*cos(angle-spin),-sway*sin(angle-spin),1,height)
        if(stage)put('notch',x,y+1.061,z,angle+.47,0,0,1,stage===1?.7:1.63)
      }else if(stage===3){
        const u=Math.min(1,age/1.43),fall=Math.pow(u,2.7)
        const bounce=age>1.43&&age<fallSeconds?.058*sin((age-1.43)*PI/.25):0
        const dx=sin(angle),dz=cos(angle)
        const slope=atan2(floor(x+dx*4,z+dz*4)-y,4)
        const slide=smooth(.58,1,fall)
        put('snag',x+.44*slide*dx,y+.55-.345*slide+2*bounce,z+.44*slide*dz,
          angle,(PI/2-slope)*fall-bounce,0,1,height,spin-angle)
      }else{
        for(const log of logs)if(!log.disabled&&held!==log){
          const yaw=log.stand!.yaw,dx=cos(yaw)*.7,dz=-sin(yaw)*.7
          const slope=atan2(floor(log.x+dx,log.z+dz)-floor(log.x-dx,log.z-dz),1.4)
          put('log',log.x,floor(log.x,log.z)+.123,log.z,yaw,0,slope)
        }
      }
    }
    const age=t-splinters.time
    if(age<.78)for(let i=0;i<10;i++){
      const a=splinters.angle+PI+1.3*sin(i*4),d=age*(.88+.75*sin(i))
      const x=splinters.x+sin(a)*d,z=splinters.z+cos(a)*d
      const y=splinters.y+age*(1.8+sin(i*8)-5.6*age)
      if(y>.02+floor(x,z))put('chip',x,y,z,a,age*i*3)
    }
    for(const m of groups){
      m.visible=m.count>0
      if(!m.visible)continue
      m.instanceMatrix.clearUpdateRanges()
      m.instanceMatrix.addUpdateRange(0,m.count*16)
      m.instanceMatrix.needsUpdate=true
    }
  }
  return {sites,circles,hit,restore,advance,update}
}
