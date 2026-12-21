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
// A snapped spruce top. Carry the grain through to the splinters at
// either end. Leave the centre clear for the hatchet swing.
function windfall(g:T.Group){
  const xyz:number[]=[],rgb:number[]=[]
  function tri(a:V,b:V,c:V,hue:number){
    const tint=new T.Color(hue)
    for(const v of [a,b,c]){xyz.push(...v);rgb.push(tint.r,tint.g,tint.b)}
  }
  const n=12
  const wood=[0x744632,0x8e5a36,0x533023,0x664332,0x634128,0x402c22]
  const split=[0xf1ce8a,0xc58445,0xfedb99,0xe0a963,0xb87742]
  function ring(i:number,x:number,scale=1):V{
    const a=i*2*Math.PI/n+.072*sin(x*6)
    const r=(.162-.031*x)*scale*(1+.048*cos(i*4.3+x*7))
    return [x,.158-.022*x+r*cos(a),.038*x*x+r*sin(a)]
  }
  const root=[-.91,-.63,-.86,-.99,-.85,-.96,-.97,-.96,-.92,-.57,-.72,-.86]
  const edges=[root.map((x,i)=>ring(i,x)),
    ...[-.36,.12,.61].map(x=>root.map((_,i)=>ring(i,x+.071*sin(i*3+x)))),
    root.map((_,i)=>ring(i,.91+.071*sin(i*2.1)))]
  for(let i=0;i<n;i++){
    const j=(i+1)%n
    for(let k=1;k<edges.length;k++){
      const a=edges[k-1][i],b=edges[k-1][j],c=edges[k][j],d=edges[k][i]
      tri(a,b,c,wood[i%6]);tri(a,c,d,wood[i%6])
      if((k+i)%2===0){
        const ridge=ring(i+.42,a[0]*.59+d[0]*.41,1.14)
        tri(a,ridge,d,0x39261c)
        tri(a,b,ridge,0x996c46)
      }
    }
    for(const side of [-1,1]){
      const outer=side<0?edges[0]:edges[edges.length-1]
      const tip=(k:number)=>ring(k,side*(1.104+.104*sin(5*k+side)),.93+.074*sin(k*3.7))
      const a=side<0?i:j,b=side<0?j:i
      tri(tip(a),tip(b),outer[b],split[i%5])
      tri(tip(a),outer[b],outer[a],split[(i+3)%5])
      tri(tip(a),[side,.158,0],tip(b),split[(i+1)%5])
    }
  }
  const shape=new T.BufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  shape.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  shape.computeVertexNormals()
  g.add(new T.Mesh(shape,new T.MeshBasicMaterial({vertexColors:true})))
  rod(g,pale,[-.93,.265,.03],[-1.233,.34,.081],.065,.007)
  rod(g,0xf8cf91,[-.88,.227,-.123],[-1.184,.265,-.176],.034,.005)
  rod(g,ash,[.91,.235,-.018],[1.232,.293,-.05],.041,.008)
  for(const [x,z] of [[-.625,-1],[.115,1]]){
    rod(g,0x493024,[x,.207,.065*z],[x+.045,.28,.147*z],.078,.047)
    rod(g,ash,[x+.044,.278,.143*z],[x+.051,.303,.167*z],.041,.029)
  }
  // Lower boughs are crushed under the stem. The torn forks curl up
  // and away from its narrow end.
  rod(g,bark,[-.63,.17,0],[-.52,.077,.49],.072,.044)
  rod(g,sun,[-.543,.065,.47],[-.37,.154,.62],.046,.019)
  rod(g,bark,[.36,.143,0],[.62,.22,.348],.064,.042)
  rod(g,0x775038,[.61,.22,.341],[.91,.26,.54],.044,.029)
  rod(g,pale,[.91,.26,.54],[.95,.278,.564],.029,.012)
  rod(g,sun,[.64,.22,.359],[.81,.45,.39],.032,.011)
  rod(g,bark,[.61,.13,0],[.89,.062,-.51],.055,.03)
  rod(g,ash,[.89,.062,-.51],[.97,.084,-.59],.031,.011)
  rod(g,bark,[.678,.108,-.136],[.656,.187,-.374],.04,.018)
  rod(g,0x503020,[.42,.21,0],[.52,.45,-.11],.065,.043)
  rod(g,0xeec480,[.52,.45,-.11],[.547,.496,-.118],.041,.014)
}
function brush(g:T.Group){
  // Two wind-stripped forks on top of a crooked stick.
  rod(g,bark,[-.39,.04,-.14],[.24,.05,.121],.045,.04)
  rod(g,sun,[.225,.05,.11],[.41,.05,.28],.04,.016)
  rod(g,0x865431,[-.25,.053,-.58],[.098,.129,.036],.059,.047)
  rod(g,0xeeb977,[-.25,.053,-.58],[-.276,.053,-.621],.052,.024)
  rod(g,sun,[.095,.129,.019],[.21,.069,.621],.05,.021)
  rod(g,bark,[.098,.129,.036],[.37,.205,.309],.038,.012)
  rod(g,sun,[-.095,.089,-.31],[-.28,.158,-.12],.04,.013)
  rod(g,0x64452c,[.31,.044,-.52],[-.14,.15,.186],.056,.04)
  rod(g,pale,[.31,.044,-.52],[.357,.049,-.586],.05,.011)
  rod(g,0x946036,[-.137,.149,.171],[-.28,.051,.6],.041,.022)
  rod(g,bark,[-.14,.15,.186],[-.398,.187,.38],.04,.018)
  rod(g,0xb48755,[-.14,.15,.186],[-.003,.227,.45],.025,.012)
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
  windfall:fixed(windfall),brush:fixed(brush),
  sticks:fixed(sticks),bush:fixed(berryBush),fruit:fixed(fruit),mushrooms:fixed(mushrooms),
  chip:fixed(g=>flake(g,0xf2b46d,[0,0,0],[.063,.019,.034]))
}
