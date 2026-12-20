import {attachments} from './attachment'
import {floor} from '../land'
import * as T from 'three'
import {createPlayer} from '../player'
import {Director} from './director'
import {solve} from './rig'
import {controls} from './ui'
import {clips,gear,models} from './catalog'
import type {Pose} from './types'

type Context={
  renderer:T.WebGLRenderer
  world:T.Scene
  player:T.Object3D
  render:(camera:T.OrthographicCamera,center:T.Vector3)=>void
  leave:()=>void
}
function studio(){
  const scene=new T.Scene()
  const backdrop=new T.Color(0x778681)
  scene.background=backdrop
  scene.fog=new T.Fog(backdrop,49.8,57)
  const key=new T.DirectionalLight(0xffe6bf,2.18)
  key.position.set(-3,6,4)
  key.castShadow=true
  Object.assign(key.shadow.camera,{left:-3,right:3,bottom:-3,top:3,near:.1,far:17})
  key.shadow.normalBias=.009;key.shadow.bias=-.00025
  key.shadow.mapSize.setScalar(768)
  const edge=new T.DirectionalLight(0xf7f5e4,1.32)
  edge.position.set(2,2,-3)
  const floor=new T.Mesh(new T.PlaneGeometry(80,80).rotateX(-Math.PI/2),new T.MeshLambertMaterial({color:0x87918a}))
  floor.receiveShadow=true
  scene.add(key,edge,new T.HemisphereLight(0xfff8ea,0xe6bfa6,1.49),floor)
  for(const radius of [1.45,1.49,2.85]){
    const ring=new T.Mesh(new T.RingGeometry(radius,radius+.009,96),new T.MeshBasicMaterial({color:0xeee0bd,transparent:true,opacity:.35}))
    ring.position.y=.002;ring.rotation.x=-Math.PI/2;scene.add(ring)
  }
  return scene
}
export class Lab extends Director {
  gear=gear
  equipment='Auto'
  stats=''
  blend=true
  queue:string[]=[]
  total=0
  get nextClip(){return this.queue[0]??''}
  set nextClip(id:string){
    this.queue=id?[id]:[]
    this.total=0
  }
  sequence(ids:string[]){
    if(!ids.length)return
    this.equipment='Auto'
    this.choose(ids[0])
    this.queue=ids.slice(1)
    this.total=ids.length
    this.loop=false
  }
  debug=false
  woodland=false
  angle=52
  pitch=22
  // Preserve room for an overhead stroke in a wide landscape viewport.
  zoom=innerWidth/innerHeight>1.8?4.15:5
  private scene=studio()
  private camera=new T.OrthographicCamera()
  private actor=createPlayer(this.scene)
  private stage=this.actor.root
  private attach=attachments(this.stage,models)
  private gizmo=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x9fffee,depthTest:false,transparent:true}))
  private traces=new T.BufferAttribute(new Float32Array(256*3),3)
  private center=new T.Vector3()
  private rect=[0,0,innerWidth,innerHeight]
  private ui:ReturnType<typeof controls>
  private frames=0
  private last=performance.now()
  constructor(private context:Context){
    super(clips)
    this.stage.rotation.y=0
    this.gizmo.geometry.setAttribute('position',this.traces)
    this.gizmo.frustumCulled=false;this.gizmo.renderOrder=200
    this.stage.add(this.gizmo)
    context.player.visible=false
    this.ui=controls(this)
  }
  viewport(x:number,y:number,width:number,height:number){this.rect=[x,y,width,height]}
  choose(id:string){
    this.nextClip=''
    this.loadClip(id)
  }
  private loadClip(id:string){
    const framed=this.angle===(this.clip.view??52)&&this.zoom!==1
    this.start({action:id,equipment:this.equipment,speed:this.speed},this.blend?.28:0)
    if(framed)this.angle=this.clip.view??52
  }
  equip(id:string){
    const {time,playing,loop}=this
    this.equipment=id
    this.start({action:this.clip.id,equipment:id,speed:this.speed},0)
    this.seek(time);this.playing=playing;this.loop=loop
  }
  tick(dt:number){
    const active=this.playing
    this.advance(dt)
    if(active&&!this.playing&&this.queue.length){
      this.loadClip(this.queue.shift()!)
      if(this.total)this.loop=false
    }
    this.ui.refresh()
  }
  private skeleton(p:Pose){
    this.gizmo.visible=this.debug
    if(!this.debug)return
    this.stage.updateMatrixWorld(true)
    const v=new T.Vector3()
    const at=(bone:T.Group,y=0)=>this.stage.worldToLocal(bone.localToWorld(v.set(0,y,0))).clone()
    let count=0
    const line=(a:T.Vector3,b:T.Vector3)=>{
      this.traces.setXYZ(count++,a.x,a.y,a.z);this.traces.setXYZ(count++,b.x,b.y,b.z)
    }
    for(const l of this.actor.legs){
      line(at(l.hip),at(l.knee));line(at(l.knee),at(l.heel))
      line(at(l.shoulder),at(l.elbow));line(at(l.elbow),at(l.wrist));line(at(l.wrist),at(l.grip))
      line(at(l.shoulder),at(this.actor.head))
      if(l.fist?.visible){
        const end=(x:number,y:number,z:number)=>this.stage.worldToLocal(l.fist!.localToWorld(v.set(x,y,z))).clone()
        line(end(0,0,-.11),end(0,0,.16)) // bore
        line(at(l.grip),end(0,-.12,0)) // knuckles
        line(end(0,0,.05),end(-l.side*.085,0,.05)) // thumb
      }
    }
    line(at(this.actor.pelvis),at(this.actor.head))
    for(const target of [p.target,p.right,p.left,p.footL,p.footR])if(target){
      const [x,y,z]=target
      for(const d of [[.066,0,0],[0,.066,0],[0,0,.066]]){
        line(new T.Vector3(x+d[0],y+d[1],z+d[2]),new T.Vector3(x-d[0],y-d[1],z-d[2]))
      }
    }
    this.gizmo.geometry.setDrawRange(0,count);this.traces.needsUpdate=true
  }
  draw(){
    const {renderer,world,player}=this.context
    const [x,y,width,height]=this.rect
    const p=this.read()
    solve(this.actor,p)
    this.attach(p)
    const {camera,stage,center}=this
    const aspect=width/height
    const h=T.MathUtils.clamp(15.55*Math.sqrt(1.65/aspect),12,23)/this.zoom/2
    camera.left=-h*aspect;camera.right=-camera.left;camera.top=h;camera.bottom=-h;camera.far=119
    const scene=this.woodland?world:this.scene
    if(stage.parent!==scene)scene.add(stage)
    if(this.woodland)stage.position.copy(player.position)
    else stage.position.set(0,0,0)
    // Keep the normal woodland camera direction to retain the original cutaways.
    const yaw=this.woodland?24:this.angle
    stage.rotation.y=(yaw-this.angle)*Math.PI/180
    center.fromArray(this.clip.focus??[0,.91,.14]).applyQuaternion(stage.quaternion).add(stage.position)
    let pitch=this.pitch
    if(this.woodland){
      // At low inspection angles the opposite escarpment can eclipse the bridge.
      for(let d=1;d<30;d+=.6){
        const rise=floor(center.x+.407*d,center.z+.914*d)-stage.position.y
        pitch=Math.max(pitch,Math.min(69,Math.atan2(rise,d)*180/Math.PI+4))
      }
    }
    camera.position.setFromSphericalCoords(50,(90-pitch)*Math.PI/180,yaw*Math.PI/180).add(center)
    camera.setViewOffset(width,height,-x,-y,innerWidth,innerHeight)
    camera.lookAt(center);camera.updateProjectionMatrix();camera.updateMatrixWorld()
    if(this.woodland)this.context.render(camera,center)
    this.skeleton(p)
    renderer.render(scene,camera)
    this.frames++
    const now=performance.now()
    if(now-this.last>500){
      const {calls,triangles}=renderer.info.render
      this.stats=Math.round(this.frames*1000/(now-this.last))+' fps · '+calls+' draws · '+Math.round(triangles/1000)+'k tris'
      this.frames=0;this.last=now
    }
  }
  close(){
    this.ui.dispose()
    this.attach.restoreAll()
    this.scene.add(this.stage)
    const geometry=new Set<T.BufferGeometry>(),materials=new Set<T.Material>()
    this.scene.traverse(obj=>{
      if(obj instanceof T.Mesh||obj instanceof T.LineSegments||obj instanceof T.Points){
        geometry.add(obj.geometry)
        for(const m of Array.isArray(obj.material)?obj.material:[obj.material])materials.add(m)
      }
      if(obj instanceof T.DirectionalLight)obj.shadow.dispose()
    })
    for(const g of geometry)g.dispose()
    for(const m of materials)m.dispose()
    this.context.player.visible=true
    this.context.leave()
  }
}
