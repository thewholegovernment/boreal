// Check the baked work surfaces at the workers' impact coordinates.
// Collision footprints alone cannot catch a floating hammer or buried saw.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
const bundle=await build({stdin:{resolveDir:process.cwd(),contents:`
  import {Scene,Raycaster,Vector3,Box3} from 'three'
  import {figure} from './src/folk/figure'
  import {worksites,workSpots} from './src/folk/worksites'
  export {workSpots}
  export {bank,wharf} from './src/high/land'
  import {groundY} from './src/high/villageLot'
  const scene=new Scene()
  export const boxes=[]
  worksites(scene,{boxes})
  scene.updateMatrixWorld()
  export function edge(role,action,time){
    const worker=figure(3,false,role)
    worker.pose(action,time,0,0,false)
    const tool=worker.root.getObjectByName('Handwork')
    worker.root.updateMatrixWorld()
    const attr=tool.geometry.attributes.position,points=[]
    for(let i=0;i<attr.count;i++)points.push(tool.localToWorld(new Vector3().fromBufferAttribute(attr,i)))
    const y=Math.min(...points.map(p=>p.y))
    return new Box3().setFromPoints(points.filter(p=>p.y<y+.01))
  }
  export function surface(name,forward,side=0){
    const {x,z,yaw}=workSpots[name],s=Math.sin(yaw),c=Math.cos(yaw)
    const origin=new Vector3(x+forward*s+side*c,groundY+2,z+forward*c-side*s)
    const ray=new Raycaster(origin,new Vector3(0,-1,0))
    return 2-ray.intersectObject(scene)[0]?.distance
  }
`},platform:'node',format:'esm',bundle:true,write:false})
const {edge,surface,boxes,workSpots,bank,wharf}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
// The hoe sinks into fresh soil. The bit bites just into the round.
for(const [role,action,t,depth] of [
  ['smith','hammer',1.42*.57,.006],['carpenter','hammer',1.42*.57,.006],
  ['woodcutter','chop',2.18*.6,.05],['farmer','hoe',2.02*.56,.126]
]){
  const {min,max}=edge(role,action,t)
  const y=surface(role,(min.z+max.z)/2,(min.x+max.x)/2)
  assert(y-min.y>-.006&&y-min.y<depth,role+' striking edge')
}
// At both ends of a stroke saw teeth span the kerf, below the top
// surface of the timber but above the wood that is still uncut.
for(const t of [0,.62]){
  const {min,max}=edge('sawyer','saw',t),x=(min.x+max.x)/2
  assert(min.z<.65&&max.z>.65)
  assert(min.y>surface('sawyer',.65,x))
  for(const side of [-.03,.03])assert(min.y<surface('sawyer',.65,x+side))
}
const clear=(x,z,pad)=>boxes.every(([a,b,w,d])=>Math.abs(x-a)>w+pad||Math.abs(z-b)>d+pad)
for(const [role,p] of Object.entries(workSpots))assert(clear(p.x,p.z,.07),role+' stance')
const {x,z,yaw}=workSpots.fisher
assert(wharf(x,z))
for(const reach of [1.9,2.45]){
  const a=x+reach*Math.sin(yaw),b=z+reach*Math.cos(yaw)
  assert(!wharf(a,b)&&bank(a,b)<0,'line reaches open water')
}
console.log('Alderwick work surfaces, kerf and standing room')
