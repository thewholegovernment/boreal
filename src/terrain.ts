import {road} from './survival/pineRoute'
import type {Environment} from './environment'
import {ruts,rainPaint} from './changing/ruts'
import {cabinShadows} from "./cabin"
import * as T from 'three'
import {marsh,smooth,ground,bank,pathDistance,rng} from './land'
import type {Tree} from './trees'
import type {Rock} from './rocks'
const seed=rng(286)
const cells=Float32Array.from({length:65536},()=>seed()-.5)
export function noise(x:number,y:number){
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=i+j*256
  return (cells[a&65535]*(1-u)+cells[(a+1)&65535]*u)*(1-v)+(cells[(a+256)&65535]*(1-u)+cells[(a+257)&65535]*u)*v
}
export const extent=133
export function terrain(scene:T.Scene,trees:Tree[],stones:Rock[],survival=false){
  const rand=rng(684)
  const canvas=document.createElement('canvas'), n=canvas.width=canvas.height=2048, scale=n/(2*extent)
  const c=canvas.getContext('2d',{willReadFrequently:true})!, img=c.createImageData(n,n)
  // Paint a continuous material map. Coarse fields drive the palette; finer noise cuts into edges.
  const density=new Float32Array(512*512)
  function shade(x:number,z:number,r:number){
    const u=(x+extent)*scale/4,v=(z+extent)*scale/4,h=r*scale/4
    for(let i=Math.floor(u-h);i<u+h;i++)for(let j=Math.floor(v-h);j<v+h;j++){
      density[i+j*512]+=.7*smooth(h,0,Math.hypot(i-u,j-v))
    }
  }
  for(const t of trees)shade(t.x,t.z,t.height*.52)
  const fields=new Float32Array(512*513*3+3)
  const heights=new Float32Array(512*513)
  // Estimate slope from adjacent samples on the material lattice only.
  // Collisions still use the analytic terrain.
  for(let j=0;j<=512;j++)for(let i=0;i<512;i++)
    heights[i+j*512]=ground(i*4/scale-extent,j*4/scale-extent)
  function sample(k:number,u:number,v:number){
    return (fields[k]*(1-u)+fields[k+3]*u)*(1-v)+(fields[k+1536]*(1-u)+fields[k+1539]*u)*v
  }
  for(let j=0;j<=512;j++)for(let i=0;i<512;i++){
    const x=i*4/scale-extent,z=j*4/scale-extent,k=(i+j*512)*3
    fields[k]=Math.abs(x)>50||Math.abs(z)>34?10:pathDistance(x,z)
    fields[k+1]=bank(x,z)
    const a=i+j*512
    fields[k+2]=i&&j&&j<512?Math.hypot(heights[a+1]-heights[a-1],heights[a+512]-heights[a-512])*scale/8:0
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i/scale-extent,z=j/scale-extent,k=(i+j*n)*4,a=(i>>2)+(j>>2)*512
    const u=(i&3)*.25,v=(j&3)*.25
    const fine=noise(x*6,z*6),mid=noise(x*1.3,z*1.3),big=noise(x*.29,z*.29)
    const patch=mid*.52+fine*.27+big*.8, light=1+patch*.29+fine*.14
    const woods=smooth(.12,1.16,density[a]+patch*.65)
    const soil=smooth(.12,.5,patch+woods*.34)
    let r=146-woods*54+soil*8,g=148-woods*54-soil*24,b=70-woods*23-soil*3
    const route=sample(a*3,u,v)
    const worn=Math.abs(x)>8||Math.abs(z)>8?route:Math.min(route,Math.hypot(x-2.1,z-1.9)-2.55,Math.hypot(x+3,z+2)-2)
    const path=smooth(.52,-.64,worn+patch*1.24-.14)
    const edge=sample(a*3+1,u,v), wet=smooth(1.16,.28,edge+patch*.74), cliff=smooth(.85,1.48,sample(a*3+2,u,v)+patch*.43)
    const gravel=smooth(-.25,.6,edge)
    const blend=(t:number,R:number,G:number,B:number)=>{r+=(R-r)*t;g+=(G-g)*t;b+=(B-b)*t}
    blend(path,185-woods*16,148-woods*21,103-woods*19)
    blend(wet,76+gravel*71,72+gravel*53,58+gravel*38)
    const remote=smooth(27,62,Math.max(Math.abs(x),Math.abs(z)))
    const mire=remote*marsh(x,z)
    blend(remote*.34,93-woods*31,96-woods*36,62-woods*23)
    blend(mire*(.79+.18*mid),97+fine*25,93+big*39,55+fine*24)
    const high=smooth(10,26,z)*smooth(10,20,x)
    const crag=smooth(.36,.85,patch+.24*high)*high
    blend(crag*(1-path),136,128,106)
    blend(cliff*(1-path),97,94,86)
    img.data[k]=r*light;img.data[k+1]=g*light;img.data[k+2]=b*light;img.data[k+3]=255
  }
  c.putImageData(img,0,0)
  c.scale(scale,scale);c.translate(extent,extent)
  if(survival){
    c.save()
    c.lineJoin=c.lineCap='round'
    c.beginPath()
    for(const [x,z] of road)c.lineTo(x,z)
    for(const w of [2,1.6,1.2,.9,.6]){
      c.strokeStyle='#aa78512a';c.lineWidth=w;c.stroke()
    }
    c.restore()
  }
  // Broken flecks of litter, pine duff and short dragged bristle marks.
  for(let i=0;i<59000;i++){
    const x=rand()*210-105,z=rand()*210-105,w=rand()*.14
    c.fillStyle=['#49372655','#dca64c80','#efd39f72','#352d2866'][i%4]
    c.beginPath();c.ellipse(x,z,w,w*.49,rand()*6.28,0,Math.PI*2);c.fill()
  }
  for(let i=0;i<4500;i++){
    const x=rand()*85-36,z=rand()*62-28
    const d=pathDistance(x,z), bankEdge=bank(x,z)
    if(d>1.4 && bankEdge>1.1 || bankEdge<0)continue
    for(let j=0;j<7;j++){
      const px=x+rand()-.5,pz=z+rand()-.5,size=.025+rand()**2*(d<-.35?.065:.16)
      for(let k=0;k<2;k++){
        c.fillStyle=k===0?'#3b2921a1':rand()>.6?'#dcba83':'#967055'
        c.beginPath();c.ellipse(px,pz-k*.035,size,size*.61,.16,0,6.29);c.fill()
      }
    }
  }
  function ao(x:number,z:number,w:number,d:number){
    c.save();c.translate(x,z);c.scale(w,d)
    const g=c.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,'#100f14ce');g.addColorStop(.45,'#1f17205e');g.addColorStop(1,'#271c2100')
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  for(const t of trees)ao(t.x,t.z,t.height*.16,t.height*.16)
  for(const t of stones)ao(t.x,t.z,t.rx*1.68,t.rz*1.68)
  ao(-4,-4,6.8,5);ao(3,1.7,1.85,1.85)
  for(const shadow of cabinShadows)ao(...shadow)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  // Smaller material fields are independent of the hand-painted pigment.
  // Shelter, wind-scour, trampling and proximity to water affect deposition.
  const cover=new Uint8Array(512*512*4)
  for(let i=0;i<density.length;i++){
    const x=(i%512)*4/scale-extent,z=(i>>9)*4/scale-extent
    const path=smooth(.76,-.29,fields[i*3])
    const fire=smooth(2.35,.58,Math.hypot(x-3,z-1.7))
    const drift=noise(x*.31,z*.34)*.55+noise(x*.81,z*.73)*.32
    cover[i*4]=255*smooth(.12,1.45,density[i])
    cover[i*4+1]=255*(.5+drift)
    cover[i*4+2]=255*Math.min(1,.24*path+fire)
    cover[i*4+3]=255*smooth(1.37,-.31,fields[i*3+1])
  }
  const {mat,update}=groundMaterial(map,cover,512,2*extent,rand)
  const patchGeometry=new T.PlaneGeometry(9.5,9.5,24,24).rotateX(-Math.PI/2)
  for(let i=-14;i<14;i++)for(let j=-14;j<14;j++){
    const g=new T.BufferGeometry().setIndex(patchGeometry.index)
    g.setAttribute("position",patchGeometry.attributes.position.clone())
    g.setAttribute("uv",patchGeometry.attributes.uv.clone())
    const p=g.attributes.position
    for(let k=0;k<p.count;k++){
      const x=p.getX(k)+i*9.5+4.75,z=p.getZ(k)+j*9.5+4.75
      p.setXYZ(k,x,ground(x,z),z);g.attributes.uv.setXY(k,.5+x/(2*extent),.5-z/(2*extent))
    }
    g.computeVertexNormals()
    const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;scene.add(mesh)
  }
  return {shade:(x:number,z:number,r:number)=>ao(x,z,r,r),update}
}

export function bristles(rand:()=>number){
  // Repeat only the finest dry-brush grain, far below the scale of landmarks.
  const grain=document.createElement('canvas')
  grain.width=grain.height=512
  const brush=grain.getContext('2d',{willReadFrequently:true})!
  brush.fillStyle='#808080';brush.fillRect(0,0,512,512)
  for(let i=0;i<22000;i++){
    brush.fillStyle=rand()<.5?'#3427155c':'#fff8ce55'
    brush.beginPath();brush.ellipse(rand()*512,rand()*512,rand()*4.2,rand()*1.6,rand()*2.1,0,6.29);brush.fill()
  }
  const fleck=new T.CanvasTexture(grain)
  fleck.wrapS=fleck.wrapT=T.RepeatWrapping
  return fleck
}

// Each watershed paints its own land cover. Both use the same eight-metre
// bristle pattern, wetness and frost response, and sheltered snow deposition.
export function groundMaterial(map:T.CanvasTexture,cover:Uint8Array,grid:number,span:number,rand:()=>number){
  const fleck=bristles(rand),rain=ruts()
  const shelter=new T.DataTexture(cover,grid,grid)
  shelter.magFilter=shelter.minFilter=T.LinearFilter
  shelter.needsUpdate=true
  const climate={value:new T.Vector4()},season={value:new T.Vector4()}
  const mat=new T.MeshLambertMaterial({map})
  mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 bankSlope;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      bankSlope=vec3(position.x,normal.y,position.z);
    `)
    Object.assign(s.uniforms,rain.uniforms,{fleck:{value:fleck},shelter:{value:shelter},climate,season,textureScale:{value:span/(2*extent)}})
    s.fragmentShader=`
      ${rainPaint}
      varying vec3 bankSlope;
      uniform sampler2D fleck,shelter;
      uniform vec4 climate,season;
      uniform float textureScale;
    `+s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float grit=texture2D(fleck,vMapUv*(33.25*textureScale)).g-.50;
      vec4 soil=texture2D(shelter,vec2(vMapUv.x,1.-vMapUv.y));
      vec3 earth=diffuseColor.rgb;
      float raised=soil.g+grit*.3;
      if(climate.x>.001)raised+=.27*(texture2D(fleck,vMapUv*(9.7*textureScale)).g-.5);
      float frost=smoothstep(.71,1.05,raised+climate.w*.38)*climate.w;
      float wet=climate.y*(1.-.46*raised);
      float puddle=smoothstep(.82,1.39,climate.y+.53*soil.a+.29-raised);
      float plant=smoothstep(-.08,.03,earth.g-earth.r);
      earth*=mix(vec3(1.),vec3(.92,1.19,1.16),season.x*plant);
      earth*=mix(vec3(1.),vec3(1.24,.74,.62),season.y*plant);
      earth*=mix(vec3(1.),vec3(.99,.74,.7),season.z);
      earth=mix(earth,vec3(.105,.071,.055),wet*.33);
      earth*=1.-wet*.51;
      earth+=puddle*vec3(.083,.105,.127)*(.7+grit);
      earth=mix(earth,vec3(.37,.46,.48),frost*.57);
      // The fire pit melts first. Drifts persist longer in shaded pockets.
      float cold=climate.x+.14*(soil.r-.4)-soil.b*.99-.32*soil.a;
      float snow=smoothstep(.04,.21,cold-.05-.65*raised)*smoothstep(.0,.16,climate.x);
      float contact=smoothstep(.005,.12,diffuseColor.r);
      vec3 pack=vec3(.74,.85,.93)*(.59+.32*contact+.16*raised-.25*soil.r-.22*soil.b);
      earth=rainPaint(earth,bankSlope.xz,bankSlope.y,grit,min(1.,soil.b*4.),soil.r,snow);
      diffuseColor.rgb=mix(earth,pack,snow)*(1.+grit*mix(.76,.35,snow));
    `).replace('#include <opaque_fragment>',`
      outgoingLight+=puddle*(1.-snow)*climate.z*vec3(.027,.036,.043);
      #include <opaque_fragment>
    `)
  }
  return {
    mat,
    update(e:Environment){
      rain.update(e)
      climate.value.set(e.snow,e.wetness,e.daylight,smooth(1,-4,e.temperature))
      season.value.set(e.spring,e.autumn,e.winter,e.leafFall)
    }
  }
}
