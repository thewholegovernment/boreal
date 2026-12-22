import * as T from 'three'
import {rng,smooth} from '../land'
import {noise,groundMaterial} from '../terrain'
import type {Tree} from '../trees'
import type {Rock} from '../rocks'
import {bank,ground,trail,oldTrail,postRoad,meadow,flats,burn,crest} from './land'

// One compact pigment field for the whole valley. Finer tread, gravel and duff
// sit above slowly varying patches of shade and river deposits.
export function* crossingEarth(scene:T.Scene,trees:Tree[],stones:Rock[]){
  const seed=rng(16028),n=1536,span=280,half=span/2,scale=n/span
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=n
  const ctx=canvas.getContext('2d',{willReadFrequently:true})!
  const paint=ctx.createImageData(n,n)
  const grid=n/4,step=span/grid,stride=grid+1
  const distance=new Float32Array(stride*stride)
  const shore=new Float32Array(stride*stride)
  const ash=new Float32Array(stride*stride),fen=ash.slice(),field=ash.slice(),granite=ash.slice()
  const height=new Float32Array(stride*stride)
  const shade=new Float32Array(stride*stride)
  const cover=new Uint8Array(grid*grid*4)
  for(const t of trees){
    const u=(t.x+half)/step,v=(t.z+half)/step,r=t.height*.51/step
    for(let j=Math.max(0,Math.floor(v-r));j<=Math.min(grid,v+r);j++){
      for(let i=Math.max(0,Math.floor(u-r));i<=Math.min(grid,u+r);i++)
        shade[i+j*stride]+=.79*smooth(r,0,Math.hypot(u-i,v-j))
    }
  }
  for(let j=0;j<=grid;j++)for(let i=0;i<=grid;i++){
    if(!i&&j%16===0)yield .14*j/grid
    const x=i*step-half,z=j*step-half,k=i+j*stride
    shore[k]=bank(x,z)
    height[k]=ground(x,z)
    // The bridge track is the older route. Its worn centre is still
    // visible underneath the snow. The trail to the ford is narrower.
    ash[k]=burn(x,z)
    granite[k]=crest(x,z)
    fen[k]=flats(z)*smooth(26,2,shore[k])
    field[k]=meadow(x,z)
    const outer=trail(x,z)-.39+.31*noise(.19*x,.17*z)
    distance[k]=Math.min(oldTrail(x,z)-(.59+.37*smooth(-2,-11,z)),outer,
      postRoad(x,z)-.62,Math.hypot(x-76,z+36)-2.66,
      Math.hypot(x-11,z+12.9)-2.29,Math.hypot(x-7.5,z-6.6)-1.88)
    if(i===grid||j===grid)continue
    const a=4*(i+j*grid)
    const leanTo=Math.max(Math.abs(x-11)*.67,Math.abs(z+14))
    const hearth=smooth(1.82,.47,Math.hypot(x-12,z+11.4))
    const drift=.52*noise(x*.33,z*.27)+.31*noise(x*.91,z*.89)
    const worn=smooth(1,-.23,distance[k]+.73*drift)
    const damp=smooth(1.5,-.72,shore[k]+.48*drift)
    // Packing and water both thin the snow. Avoid doubling the effect
    // where the approach crosses the wet gravel at the lip of the ford.
    const tread=(.39-.25*damp)*worn
    cover[a]=255*smooth(.07,1.39,shade[k])
    cover[a+1]=255*(.5+drift)
    cover[a+2]=255*Math.min(1,tread+hearth+smooth(1.87,.64,leanTo))
    cover[a+3]=255*damp
  }
  function sample(field:Float32Array,k:number,u:number,v:number){
    return (field[k]*(1-u)+field[k+1]*u)*(1-v)+(field[k+stride]*(1-u)+field[k+stride+1]*u)*v
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    if(!i&&j%32===0)yield .14+.34*j/n
    const x=i/scale-half,z=j/scale-half,k=(i>>2)+(j>>2)*stride
    const u=(i%4)/4,v=(j%4)/4
    const grit=noise(x*5.4,z*5.4),clump=noise(x*1.43,z*1.26),mass=noise(x*.34,z*.31)
    const patch=grit*.24+clump*.52+mass*.76
    const wood=smooth(.14,1.28,sample(shade,k,u,v)+patch*.63)
    const needles=smooth(.18,.53,patch+.37*wood)
    const edge=sample(shore,k,u,v)
    const worn=sample(distance,k,u,v)
    const ridge=smooth(1,4.6,sample(height,k,u,v)+patch)
    const fire=smooth(.27,.72,sample(ash,k,u,v)+.41*patch)
    const marsh=smooth(.18,.76,sample(fen,k,u,v)-.18*patch)
    const straw=smooth(.12,.87,sample(field,k,u,v)+.38*patch)
    const path=smooth(.44,-.45,worn+patch*.92)
    const gravel=smooth(-.62,.45,edge+patch*.41)
    const margin=smooth(1.16,.04,edge+patch*.69)
    const rock=smooth(.18,.58,patch+.16*ridge+.4*sample(granite,k,u,v))*ridge*(1-path)
    const light=1+patch*.27+grit*.16
    let r=138-wood*56+needles*15, g=143-wood*54-needles*24, b=68-wood*22-needles*5
    r+=straw*31-fire*42-marsh*28
    g+=straw*9-fire*49-marsh*21
    b+=straw*14-fire*7+marsh*3
    r+=(186-wood*22-r)*path;g+=(149-wood*25-g)*path;b+=(100-wood*21-b)*path
    r+=(88+gravel*63-r)*margin;g+=(79+gravel*48-g)*margin;b+=(66+gravel*31-b)*margin
    r+=(134-r)*rock;g+=(126-g)*rock;b+=(105-b)*rock
    const a=4*(i+j*n)
    paint.data[a]=r*light;paint.data[a+1]=g*light;paint.data[a+2]=b*light;paint.data[a+3]=255
  }
  ctx.putImageData(paint,0,0)
  ctx.scale(scale,scale);ctx.translate(half,half)
  // Rills of small stones pick out the high water line and the two trails.
  for(let i=0;i<19200;i++){
    if(i%1200===0)yield .48+.11*i/19200
    const x=i<4900?seed()*84-42:seed()*210-105,z=i<4900?seed()*58-34:seed()*210-105
    const bankEdge=bank(x,z)
    if(bankEdge< -1.35||bankEdge>1.2&&trail(x,z)>1.07)continue
    for(let j=0;j<7;j++){
      const u=x+seed()-.5,v=z+seed()-.5
      const r=.031+(bankEdge<.7?.145:.078)*seed()**2
      ctx.fillStyle='#38251f99'
      ctx.beginPath();ctx.ellipse(u,v,r,r*.69,.25,0,6.29);ctx.fill()
      ctx.fillStyle=seed()<.56?'#d0b88791':'#9b8e7ba1'
      ctx.beginPath();ctx.ellipse(u,v-.046,r,r*.64,.21,0,6.29);ctx.fill()
    }
  }
  function contact(x:number,z:number,w:number,d=w){
    ctx.save();ctx.translate(x,z);ctx.scale(w,d)
    const g=ctx.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,'#110f16c9');g.addColorStop(.42,'#20151b60');g.addColorStop(1,'#28182000')
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
  for(const t of trees)contact(t.x,t.z,t.height*.16)
  for(const r of stones)contact(r.x,r.z,r.rx*1.48,r.rz*1.48)
  contact(11,-14,3.73,2.65)
  contact(12,-11.4,1.35)
  contact(10.3,-13.95,.95,1.75)
  contact(-26.2,2.45,.68)
  contact(-9.6,-.32,.68)
  contact(10.47,1.77,.68)
  contact(-12.1,-.45,1.48,.93)
  contact(8,6,1.48,.93)
  contact(6.05,6.9,1.08,3.3)
  contact(8,5,1.4,.93)
  contact(-80,-49.4,3.36,2.33)
  contact(-80.9,-50.2,1.58,1.21)
  contact(-78.2,-49.9,.73,1.39)
  contact(-81.38,-47.94,1.22,.53)
  contact(22.3,-66,2.16,.57)
  contact(23.32,-65.45,.53,.48)
  contact(75.8,-38.85,5.7,3.8)
  contact(72.3,-38.4,1.86,1.7)
  contact(76,-38,1.35,.86)
  for(const s of [-1,1])contact(4.1*s,79,1.4,1.65)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  yield .61
  const {mat,update}=groundMaterial(map,cover,grid,span,seed)
  yield* sculpt(scene,mat,span)
  return {contact,update}
}

// A one-sample apron around the field lets adjoining tiles use exactly the
// same surface normals. Even the low firelight can graze across these seams.
function* sculpt(scene:T.Scene,mat:T.Material,span:number){
  const divisions=24,spacing=10/divisions,rows=span/10,cols=span/10
  const width=cols*divisions+3,depth=rows*divisions+3
  const field=new Float32Array(width*depth)
  for(let v=0;v<depth;v++){
    if(v%24===0)yield .69+.22*v/depth
    for(let u=0;u<width;u++)field[u+v*width]=ground((u-1)*spacing-span/2,(v-1)*spacing-span/2)
  }
  const tile=new T.PlaneGeometry(10,10,divisions,divisions)
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    if(!j)yield .91+.09*i/cols
    if(i<2||j<2||i>=cols-2||j>=rows-2)continue
    const g=new T.BufferGeometry().setIndex(tile.index)
    const p=tile.attributes.position.clone(),uv=tile.attributes.uv.clone(),normal=tile.attributes.normal.clone()
    for(let k=0;k<p.count;k++){
      const u=i*divisions+k%(divisions+1),v=j*divisions+Math.floor(k/(divisions+1))
      const x=u*spacing-span/2,z=v*spacing-span/2,a=u+1+(v+1)*width
      const dx=field[a-1]-field[a+1],dz=field[a-width]-field[a+width]
      const length=Math.hypot(dx,2*spacing,dz)
      normal.setXYZ(k,dx/length,2*spacing/length,dz/length)
      p.setXYZ(k,x,field[a],z)
      uv.setXY(k,.5+x/span,.5-z/span)
    }
    g.setAttribute('position',p);g.setAttribute('uv',uv);g.setAttribute('normal',normal)
    const mesh=new T.Mesh(g,mat)
    mesh.receiveShadow=true;mesh.matrixAutoUpdate=false
    scene.add(mesh)
  }
}
