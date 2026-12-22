import * as T from 'three'
import {fixed,rod,type V} from '../animation/models'

const {cos,sin}=Math
// Thin facets catch raking light like those on the original spruce snag.
function facet(g:T.Group,tint:number,center:V,radii:V,yaw:number,tilt:number,round=false){
  const shape=round?new T.IcosahedronGeometry():new T.OctahedronGeometry()
  const mesh=new T.Mesh(shape,new T.MeshBasicMaterial({color:tint}))
  mesh.position.set(...center)
  mesh.scale.set(...radii)
  mesh.rotation.set(tilt,yaw,0,'YXZ')
  g.add(mesh)
}

const slash=fixed(g=>{
  // Chips fan out on the sawyer's side, with a second scatter beside a root.
  const wood=[0xf3c584,0xe7ac62,0xa96b3f,0xffdc99,0xc58445]
  for(let i=0;i<23;i++){
    const a=i<17?Math.PI+1.04*sin(i*2.4):1.4+.32*sin(i*4)
    const r=.69+.22*cos(i*7.35)+.11*sin(i*4)
    facet(g,wood[i%5],[r*sin(a),.025+.018*sin(i*5),r*cos(a)],
      [.033+.013*cos(i),.018+.012*cos(i*2),.093+.034*sin(i*4)],a+1.8*cos(i*7),.17*cos(i*2))
  }
  facet(g,0x70402b,[-.63,.038,-.11],[.058,.047,.34],.63,-.08)
  facet(g,0xe9ad6c,[-.64,.065,-.1],[.047,.027,.306],.63,-.08)
  facet(g,0x9f613d,[-.76,.058,-.24],[.032,.023,.147],1.55,.09)
})

const moss=fixed(g=>{
  // Cushions creep along the roots up one side. Leave the centre of
  // the growth rings exposed so the old cut remains legible under snow.
  const greens=[0x646c28,0x768332,0x869438,0x49642a]
  for(let i=0;i<11;i++){
    const a=1.43*sin(i*2.4),y=.143+.038*i,r=.308-y*.134
    facet(g,greens[i%4],[r*sin(a),y,r*cos(a)],[.122,.112,.064],a,-.17,true)
    facet(g,greens[(i+1)%4],[.414*sin(a),.052,.414*cos(a)],[.127,.087,.224],a,.14,true)
  }
  for(let i=0;i<7;i++){
    const a=i*.48-1.16
    facet(g,i%2?0x9eaa4f:0x748a3e,[.166*sin(a),.564,.166*cos(a)],[.08,.051,.071],a,.11,true)
  }
})

// Released understory beside the root, not a replacement harvest tree.
// A crooked leader, ragged whorls and a few bright tips in the light gap.
const seedling=fixed(g=>{
  rod(g,0x674836,[0,-.079,0],[.045,.91,0],.031,.008)
  const needles=[0x284832,0x395d35,0x457340,0x588145]
  for(let tier=0;tier<4;tier++)for(let i=0;i<6;i++){
    const a=i*1.047+tier*2.4,r=(.205-.035*tier)*(1+.18*cos(i*7+tier))
    const x=.012*tier,y=.248+.171*tier+.048*sin(i*3+tier*2),dx=r*sin(a),dz=r*cos(a)
    facet(g,needles[tier],[x+dx*.78,y,dz*.78],[.74*r,.081,r*1.29],a,.29)
    facet(g,i%2?0x75993d:0x628d4e,[x+dx*1.59,y-.028,dz*1.59],[.46*r,.041,r*.79],a,-.28)
  }
  facet(g,0x88a74c,[.045,.902,0],[.048,.116,.043],0,0)
})

export const cutModels={slash,moss,seedling}
