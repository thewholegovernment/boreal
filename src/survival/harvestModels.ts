import * as T from 'three'
import {fixed,type Builder,type V} from '../animation/models'
import {props} from '../animation/timber'

const {sin,cos}=Math
const radial=(angle:number,r:number,y:number):V=>[r*sin(angle),y,r*cos(angle)]
const bark=0x60432f,sun=0x986440,pale=0xd59d5a,ash=0xb79a72

// Keep the small silhouettes faceted. Dozens of leaves, bark flakes and
// growth rings collapse into the same instanced shape at the end.
function flake(g:T.Group,color:number,at:V,size:V,yaw=0,slope=0,detail=false){
  const shape=detail?new T.IcosahedronGeometry():new T.OctahedronGeometry()
  const mesh=new T.Mesh(shape,new T.MeshBasicMaterial({color}))
  mesh.position.set(...at)
  mesh.scale.set(...size)
  mesh.rotation.set(slope,yaw,0,'YXZ')
  g.add(mesh)
}
const up=new T.Vector3(0,1,0)
function rod(g:T.Group,color:number,a:V,b:V,r:number,end=r){
  const v=new T.Vector3(...b).sub(new T.Vector3(...a))
  const shape=new T.CylinderGeometry(end,r,v.length(),r>.12?9:5,1,r<.049)
  const mesh=new T.Mesh(shape,new T.MeshBasicMaterial({color}))
  mesh.position.fromArray(a).addScaledVector(v,.5)
  mesh.quaternion.setFromUnitVectors(up,v.normalize())
  g.add(mesh)
}
function cut(g:T.Group,y:number,r:number){
  for(const [value,hue] of [[.91,0xf3c284],[.74,0xdd9353],[.68,0xe9ad68],[.34,0xbd713a],[.29,0xd28c4a]]){
    rod(g,hue,[0,y,0],[0,y+.002,0],value*r)
    y+=.002
  }
}
function stump(g:T.Group){
  rod(g,bark,[0,-.09,0],[0,.56,0],.312,.221)
  for(let i=0;i<9;i++){
    const a=i*.698
    rod(g,i%2?sun:0x483526,radial(a,.178,.37+.09*cos(i*4)),radial(a+.13,.58+.14*sin(i*3),-.056),.086,.021)
    flake(g,i%3?0x815939:0x4a3424,radial(a,.251,.244),[.06,.273,.047],a,-.161)
  }
  cut(g,.56,.22)
}
function snag(g:T.Group){
  // Relict spruce. A jagged pale crown and a long patch of peeled bark
  // distinguish sound dry wood from the live evergreen stand.
  rod(g,bark,[0,0,0],[0,2.12,0],.225,.158)
  rod(g,0x7f5d40,[0,2.11,0],[.095,4,0],.159,.078)
  for(let i=0;i<16;i++){
    const a=i*.393
    flake(g,[sun,0x42291b,0x906748,0x513a2c][i%4],radial(a,.186,1.1),
      [.045,.63+.4*sin(i*8),.026],a,-.032)
    const top=(i%4===1||i%5===0)
    flake(g,top?ash:0x56412d,radial(a,.148,2.05+.17*cos(i)),[.069,top?1.08:.54,.04],a,-.04)
  }
  for(let i=0;i<6;i++){
    const a=i*1.047
    rod(g,i%2?ash:pale,[.094+.038*sin(a),3.93,.04*cos(a)],[.095+.085*sin(a),4.22+.21*sin(i*5),.07*cos(a)],.041,.004)
  }
  for(let i=0;i<11;i++){
    const a=i*2.391,y=1.08+i*.227,len=(i%3===0?.91:.56)*(.85+.22*cos(i))
    const tip=radial(a,len,y+.16)
    rod(g,bark,[0,y,0],tip,.05,.026)
    rod(g,ash,tip,radial(a,len+.041,y+.17),.026,.018)
    if(i%3!==0)continue
    const bend=radial(a+.14,len+.31,y+.49)
    rod(g,0x715139,tip,bend,.025,.013)
    rod(g,sun,bend,radial(a+.18,len+.52,y+.53),.013,.005)
    rod(g,0x604431,tip,radial(a-.25,len+.34,y+.23),.018,.005)
  }
}
function sticks(g:T.Group){
  for(const side of [-1,1]){
    const k=side*.215
    rod(g,0x906344,[k,.05,-.61],[k*.47,.067,.08],.056,.04)
    rod(g,pale,[k,.05,-.614],[k,.05,-.609],.048)
    rod(g,0xa1693c,[k*.47,.069,.064],[k*1.26,.095,.582],.043,.023)
    rod(g,ash,[k*1.26,.095,.58],[k*1.39,.098,.67],.023,.012)
    rod(g,0x7f4a2e,[k*.68,.075,.227],[k*1.79,.201,.406],.027,.012)
    rod(g,0xb08050,[k*.62,.072,.036],[-k*.81,.144,.459],.026,.011)
  }
  rod(g,0xb28354,[-.415,.156,-.288],[.331,.131,.279],.043,.023)
  rod(g,0xf0bc81,[-.422,.156,-.293],[-.413,.156,-.287],.034)
}
function berryBush(g:T.Group){
  for(let i=0;i<9;i++){
    const a=i*2.4,x=.377*sin(a),z=.377*cos(a),y=.48+.132*sin(i*1.55)
    rod(g,bark,[0,-.06,0],[x,y,z],.023,.008)
    for(let j=0;j<8;j++){
      const k=j*2.4
      flake(g,[0x63762c,0x89973b,0x4d6737,0x364d28][(i+j)%4],
        [x+.13*sin(k),y-.113+.105*cos(k*3),z+.13*cos(k)],[.11,.05,.19],k,-.264)
    }
    flake(g,0x566b2b,[x*.82,y-.167,z*.82],[.207,.177,.192],a,0,true)
  }
}
function fruit(g:T.Group){
  for(let i=0;i<9;i++){
    const a=i*2.4,y=.48+.132*sin(i*1.55)
    for(let j=0;j<5;j++){
      const k=j*2.4
      flake(g,[0xc42d26,0xf66539,0xa22724][j%3],
        [.42*sin(a)+.063*sin(k),y-.019*j,.42*cos(a)+.063*cos(k)],[.051,.056,.051])
    }
  }
}
function mushrooms(g:T.Group){
  for(let i=0;i<7;i++){
    const x=.075*i*sin(i*2.4),z=.065*i*cos(i*2.4),h=.161+.052*sin(i*2)
    rod(g,0xf0dca6,[x,-.028,z],[x+.01,h,z],.047,.025)
    flake(g,0xffdd9e,[x,h*.91,z],[h*.77,.035,h*.74],i,0,true)
    flake(g,i%2?0xc05c22:0xe28933,[x,h+.031,z],[h*.78,.094,h*.77],i,.11,true)
  }
}
function notch(g:T.Group){
  for(const sign of [-1,1]){
    flake(g,sign===1?0x5a2c18:0xeeb873,[0,.046*sign,-.221],[.197,.054,.069],0,.38*sign,true)
  }
  flake(g,0xffcc80,[0,-.022,-.246],[.183,.037,.044])
}

export const models:Record<string,Builder>={
  stump:fixed(stump),snag:fixed(snag),notch:fixed(notch),log:props['wood-log'],
  sticks:fixed(sticks),bush:fixed(berryBush),fruit:fixed(fruit),mushrooms:fixed(mushrooms),
  chip:fixed(g=>flake(g,0xf2b46d,[0,0,0],[.063,.019,.034]))
}
