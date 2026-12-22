import * as T from 'three'
import {floor,smooth} from '../land'
import {homeHarvests,type HarvestPlacement} from './homeHarvests'
import type {Environment} from '../environment'
import type {Site} from './sites'
import type {Day} from './day'
import type {Region} from '../crossing/basin'
import {offset} from './camp'
import {windfallSites} from './windfallSites'
import type {Circle} from '../region'
import {models} from './harvestModels'

const {cos,sin,PI,atan2}=Math
const fallSeconds=1.68
type Root={site:Site,center:Circle,logs:Site[],spin:number,hitTime:number,y:number,pitch:number,roll:number}
type Ledger=Record<string,number>

// The forest is dense. Test the full run of a falling trunk and reserve a
// clear working side before choosing the gap closest to the axe direction.
function landing(site:Site,yaw:number,open:(x:number,z:number)=>boolean,heightAt:typeof floor){
  let best={angle:yaw,side:1},score=-Infinity
  const y=heightAt(site.x,site.z)
  for(let k=0;k<24;k++){
    const angle=yaw+(k%2?1:-1)*Math.ceil(k*.5)*PI/12
    const x=sin(angle),z=cos(angle)
    let value=0
    for(let d=.65;d<4.5;d+=.32){
      const px=site.x+d*x,pz=site.z+d*z
      if(open(px,pz))value++
      if(Math.abs(heightAt(px,pz)-y)>.23)value-=.75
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

export function resources(scene:T.Scene,open:(x:number,z:number)=>boolean,records:Ledger,
                          placements:readonly HarvestPlacement[]=homeHarvests,heightAt=floor,calendar?:Environment,
                          woods?:{day:Day,region:Region},capacityLimit=0){
  const sites:Site[]=[],circles:Circle[]=[],roots:Root[]=[]
  // Nearby patches ripen on different dates. Keep the starting September
  // foraging walk intact. A bare bush remains a landmark in winter.
  const patches:{site:Site,first:number,last:number}[]=[]
  const brush=new Map<Site,number>()
  function populate(rows:readonly HarvestPlacement[]){
    const serials=new Set<number>()
    for(const [kind,serial,x,z,spin] of rows){
      if(!Number.isSafeInteger(serial)||serial<0||serials.has(serial))throw Error('Invalid harvest serial '+serial)
      serials.add(serial)
      const tree=kind==='tree'
      const id=kind+'-'+serial
      const site:Site={kind,id,x,z}
      const logs:Site[]=tree?['a','b'].map(s=>({id:id+'-'+s,kind:'log',x,z,disabled:true})):[]
      const center={x,z,r:.26}
      if(tree)circles.push(center)
      if(kind==='branches')brush.set(site,serial)
      sites.push(site,...logs)
      if(kind==='berries'||kind==='mushrooms'){
        const early=kind==='mushrooms'
        patches.push({site,first:(early?158:181)+(serial*13)%31,last:(early?269:277)+(serial*17)%23})
      }
      const pitch=atan2(heightAt(x,z-.4)-heightAt(x,z+.4),.8)
      const roll=atan2(heightAt(x+.4,z)-heightAt(x-.4,z),.8)
      roots.push({site,center,logs,spin,hitTime:-Infinity,y:heightAt(x,z),pitch,roll})
    }
  }
  populate(placements)
  // Only a handful of these locations hold wood at once. Keep the same
  // interaction objects for the life of the scene and draw just the active ones.
  const gaps=windfallSites.filter(p=>p.region===woods?.region).map(p=>{
    const {id,x,z,yaw}=p
    const base={x,z,windfall:id,disabled:true}
    const top:Site={...base,id:'fall-'+id,kind:'windfall',stand:{...offset(p,0,-.854),yaw}}
    const log:Site={...base,id:'fall-'+id+'-log',kind:'log',stand:{...offset(p,0,-.48),yaw}}
    sites.push(top,log)
    const a=offset(p,-1,0),b=offset(p,1,0)
    const slope=atan2(heightAt(b.x,b.z)-heightAt(a.x,a.z),2)
    return {top,log,id,x,z,yaw,slope,y:heightAt(x,z)}
  })
  let revision=-1
  const visible:typeof gaps=[]
  function syncWood(){
    if(!woods||revision===woods.day.woodRevision)return
    const {woodland,woodRevision}=woods.day
    revision=woodRevision
    visible.length=0
    for(const gap of gaps){
      const stage=woodland.falls[gap.id]?.stage
      gap.top.disabled=stage!=='fallen'
      gap.log.disabled=stage!=='log'
      if(!gap.top.disabled||!gap.log.disabled)visible.push(gap)
    }
    for(const site of brush.keys())site.disabled=!!records[site.id]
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
    const capacity=name==='chip'?10:name==='log'?circles.length*2+gaps.length:
      name==='windfall'?gaps.length:roots.length
    const mesh=new T.InstancedMesh((g.children[0] as T.Mesh).geometry,mat,Math.max(capacity,capacityLimit))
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
  let checked=0
  function ripen(){
    if(!calendar)return
    const stamp=calendar.year*365+calendar.day
    if(checked===stamp)return
    checked=stamp
    for(const {site,first,last} of patches)
      site.disabled=calendar.day<first||calendar.day>last||!!records[site.id]
  }
  function advance(dt:number){
    syncWood()
    ripen()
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
    checked=0
    revision=-1
    syncWood()
    ripen()
  }
  function chip(site:Site,yaw:number,height:number){
    splinters.time=now;splinters.angle=yaw
    splinters.x=site.x-.23*cos(yaw);splinters.z=site.z+.23*sin(yaw)
    splinters.y=heightAt(site.x,site.z)+height
  }
  function hit(site:Site,yaw:number){
    if(site.disabled)return false
    const {x,z,id,kind,windfall}=site
    if(woods&&windfall!==undefined){
      const {day}=woods
      const fall=day.woodland.falls[windfall]
      if(fall?.stage!==(kind==='windfall'?'fallen':'log'))return false
      fall.stage=kind==='windfall'?'log':'spent'
      fall.at=Math.floor(day.body.minutes)
      day.woodRevision++
      syncWood()
      return true
    }
    if(kind!=='tree'&&kind!=='trunk'){
      site.disabled=true;records[id]=1
      if(woods&&kind==='branches'){
        woods.day.woodland.brush[brush.get(site)!]=Math.floor(woods.day.body.minutes)
        woods.day.woodRevision++
      }
      return true
    }
    const root=roots.find(r=>r.site===site)!
    const stage=records[id]=(records[id]||0)+1
    splinters.time=now;splinters.angle=yaw
    splinters.x=x-.18*sin(yaw);splinters.z=z-.18*cos(yaw);splinters.y=heightAt(x,z)+(kind==='tree'?1.1:.41)
    if(kind==='tree'){
      root.hitTime=now
      records[id+'-yaw']=yaw
      if(stage===3){
        const clear=(u:number,v:number)=>open(u,v)&&!visible.some(p=>Math.hypot(p.x-u,p.z-v)<1.45)
        const {angle,side}=landing(site,yaw,clear,heightAt)
        falling.push(root)
        records[id+'-side']=side
        records[id+'-yaw']=angle
      }
    }
    refresh(root)
    return true
  }
  restore()
  const frustum=new T.Frustum(),matrix=new T.Matrix4(),bounds=new T.Sphere()
  function update(_t:number,e:Environment,pos:T.Vector3,held?:Site,camera?:T.Camera){
    if(camera)frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const t=now
    wet.value.set(e.snow,e.wetness)
    traveller.value.copy(pos);traveller.value.y+=1.1
    for(const m of groups)m.count=0
    syncWood()
    for(const {top,log,x,y,z,yaw,slope} of visible){
      if(camera){
        bounds.center.set(x,y+.2,z)
        bounds.radius=1.5
        if(!frustum.intersectsSphere(bounds))continue
      }else if((pos.x-x)**2+(pos.z-z)**2>16*16)continue
      if(!top.disabled)put('windfall',x,y,z,yaw,0,slope)
      else if(log!==held)put('log',x,y+.123,z,yaw,0,slope)
    }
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
          const renewed=site.kind==='branches'&&woods?.day.woodland.brush[brush.get(site)!]!==undefined
          put(renewed?'brush':site.kind==='branches'?'sticks':'mushrooms',x,y,z,spin,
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
        const slope=atan2(heightAt(x+dx*4,z+dz*4)-y,4)
        const slide=smooth(.58,1,fall)
        put('snag',x+.44*slide*dx,y+.55-.345*slide+2*bounce,z+.44*slide*dz,
          angle,(PI/2-slope)*fall-bounce,0,1,height,spin-angle)
      }else{
        for(const log of logs)if(!log.disabled&&held!==log){
          const yaw=log.stand!.yaw,dx=cos(yaw)*.7,dz=-sin(yaw)*.7
          const slope=atan2(heightAt(log.x+dx,log.z+dz)-heightAt(log.x-dx,log.z-dz),1.4)
          put('log',log.x,heightAt(log.x,log.z)+.123,log.z,yaw,0,slope)
        }
      }
    }
    const age=t-splinters.time
    if(age<.78)for(let i=0;i<10;i++){
      const a=splinters.angle+PI+1.3*sin(i*4),d=age*(.88+.75*sin(i))
      const x=splinters.x+sin(a)*d,z=splinters.z+cos(a)*d
      const y=splinters.y+age*(1.8+sin(i*8)-5.6*age)
      if(y>.02+heightAt(x,z))put('chip',x,y,z,a,age*i*3)
    }
    for(const m of groups){
      m.visible=m.count>0
      if(!m.visible)continue
      m.instanceMatrix.clearUpdateRanges()
      m.instanceMatrix.addUpdateRange(0,m.count*16)
      m.instanceMatrix.needsUpdate=true
    }
  }
  // The outer basin retains the instanced meshes while exchanging
  // the nearby logical sites. A felled tree is rebuilt from its ledger.
  function replace(rows:readonly HarvestPlacement[]){
    if(woods||rows.length*2>capacityLimit)throw Error('Harvest window capacity exceeded')
    sites.length=roots.length=patches.length=circles.length=0
    brush.clear()
    populate(rows)
    restore()
  }
  return {replace,sites,circles,hit,chip,restore,syncWood,advance,update}
}
