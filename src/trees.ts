import {clearing,recovery} from './canopy'
import {gustGLSL} from './living/gust'
import * as T from 'three'
import { ground, smooth } from './land'
import type { Environment } from './environment'

export type Tree = {
  x:number; y:number; z:number
  kind: 'pine' | 'fir' | 'birch' | 'aspen' | 'snag'
  height:number; seed:number; darkening?:number
}

const V = T.Vector3
const radial = (a:number, r:number, y=0) => new V(Math.cos(a)*r,y,Math.sin(a)*r)
// Sample the very same ten stem segments as the instanced trunk. Tree keys
// go away with their tiles. Azimuth is in world space, zero towards +Z.
type Stem={p:T.Vector3,r:number}[]
const trunks=new WeakMap<Tree,{stem:Stem,transform:T.Matrix4}>()
export function barkPoint(tree:Tree,aboveBase:number,azimuth:number,out:T.Vector3){
  const trunk=trunks.get(tree)
  let radius=.018*tree.height
  const dx=Math.sin(azimuth),dz=Math.cos(azimuth)
  if(trunk){
    const {stem,transform}=trunk,m=transform.elements
    const f=T.MathUtils.clamp(aboveBase*100/(tree.height*stem[10].p.y),0,10)
    const i=Math.min(9,Math.floor(f))
    out.lerpVectors(stem[i].p,stem[i+1].p,f-i).applyMatrix4(transform)
    const u=(dx*m[0]+dz*m[2])/(m[0]**2+m[2]**2),v=(dx*m[8]+dz*m[10])/(m[8]**2+m[10]**2)
    radius=T.MathUtils.lerp(stem[i].r,stem[i+1].r,f-i)/Math.hypot(u,v)
  }else out.set(tree.x,tree.y+aboveBase,tree.z)
  out.x+=dx*radius;out.z+=dz*radius
  return out
}

function random(s:number) {
  return () => ((s=Math.imul(1664525,s)+1013904223|0)>>>0)/4294967296
}

// Monochrome painted foliage studies. Local value is baked here, palette and
// direction of the light come from the crown mesh. UV origin is at the stem.
function botanicalAtlas() {
  const canvas=document.createElement('canvas')
  const side=256
  canvas.width=3*side;canvas.height=2*side
  const ctx=canvas.getContext('2d')!
  const rand=random(3819)
  function gray(n:number) {
    n=Math.round(n)
    return 'rgb('+n+','+n+','+n+')'
  }
  function stroke(x:number,y:number,X:number,Y:number,w:number,c:number) {
    ctx.strokeStyle=gray(c)
    ctx.lineWidth=w
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke()
  }
  // Tapered, curved washes with uneven shoulders.
  function mark(x:number,y:number,a:number,l:number,w:number,c:number) {
    ctx.save();ctx.translate(x,y);ctx.rotate(a)
    ctx.fillStyle=gray(c)
    ctx.beginPath()
    ctx.moveTo(0,0)
    ctx.quadraticCurveTo(l*.45,-w,l,w*.18)
    ctx.quadraticCurveTo(l*.48,w*1.16,0,0)
    ctx.fill();ctx.restore()
  }
  for(let tile=0;tile<6;tile++){
    ctx.save()
    ctx.translate((tile%3)*side, Math.floor(tile/3)*side)
    ctx.beginPath();ctx.rect(3,3,250,250);ctx.clip()
    if(tile<2) {
      stroke(128,254,128,18,4,118)
      // Each branch forks into a scattering of smaller sprays.
      for(let i=0;i<28;i++) {
        const t=i/28, s=i%2?1:-1
        const x=128+Math.sin(t*9)*2,y=226-t*170
        const dx=s*(1-t*.83)*(60+rand()*42)
        const dy=-20-rand()*27
        const tint=102+rand()*77+26*t
        stroke(x,y,x+dx,y+dy,3,tint*.8)
        for(let j=0;j<9;j++){
          const u=j/9, x0=x+dx*u, y0=y+dy*u+Math.sin(u*3)*6
          const a=Math.atan2(dy,dx)+(rand()-.5)*1.55
          mark(x0,y0,a,14+rand()*20,4+rand()*10,tint+35*u)
          mark(x0,y0,a+s*.41,17+rand()*14,4,tint+34*u+22)
        }
      }
      for(let j=0;j<28;j++)mark(128,47+rand()*18,-1.57+(rand()-.5)*1.25,16+rand()*26,7,190+rand()*60)
    } else if(tile<4) {
      // Broken masses of leaves: cool interior, sunlit edges.
      for(let i=0;i<28;i++) {
        const r=Math.sqrt(rand()), a=rand()*6.28
        const x=127+Math.cos(a)*r*86, y=125+Math.sin(a)*r*84
        const val=108+rand()*66+(1-y/220)*44
        stroke(128,254,x,y,2,110)
        for(let j=0;j<27;j++) {
          const b=rand()*6.28, d=Math.sqrt(rand())*(27+rand()*7)
          const X=x+Math.sin(b)*d,Y=y+Math.cos(b)*d
          mark(X,Y,b*.3-2.4+rand(),10+rand()*11,8+rand()*10,val+(y-Y)*1.08+rand()*39)
        }
      }
    } else {
      const paper=tile===5
      ctx.fillStyle=gray(218);ctx.fillRect(0,0,256,256)
      for(let i=0;i<320;i++) {
        const x=rand()*256,y=rand()*256
        mark(x,y,(paper?0:-1.57)+(rand()-.5)*.13,4+rand()*105,2+rand()*9,178+rand()*75)
      }
      for(let i=0;i<48;i++) {
        const x=rand()*256,y=rand()*256
        mark(x,y,(paper?0:-1.57)+(rand()-.5)*.12,5+rand()*55,2+rand()*5,55+rand()*110)
      }
    }
    ctx.restore()
  }
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  return tex
}

// Build in a 10m frame and instance with independent height and spread.
function specimen(kind:Tree['kind'],seed:number) {
  const fir=kind==='fir', pine=kind==='pine', birch=kind==='birch'
  const evergreen=fir||pine, snag=kind==='snag'
  const rand=random(seed)
  const pos:number[]=[],norm:number[]=[],color:number[]=[],uv:number[]=[],idx:number[]=[]
  // Keep all wood first in the index stream so a bare winter crown can
  // skip its leaf geometry altogether, including in the depth pass.
  const leaves:number[]=[], shoot:number[]=[], bud:number[]=[]
  const phase=random(seed*351)
  const species=evergreen?1:birch?2:3
  function vertex(p:T.Vector3,n:T.Vector3,c:T.Color,tile:number,u:number,v:number) {
    if(tile>=4){
      shoot.push(snag?-1:evergreen?0:-2,0,0,0)
      bud.push(0,0,0)
    }
    pos.push(p.x,p.y,p.z)
    norm.push(n.x,n.y,n.z)
    color.push(c.r,c.g,c.b)
    uv.push(((tile%3)+.018+.964*u)/3,1-(Math.floor(tile/3)+.982-.964*v)/2)
  }
  // Variable radius, fluted stems with asymmetrical growth.
  const bark=new T.Color(birch?0xfff7df:snag?0x92816a:pine?0x996443:0x745744)
  function wood(start:T.Vector3,end:T.Vector3,r:number,R:number,segments=5,shade=1) {
    const dir=end.clone().sub(start).normalize()
    const u=new V(0,0,1).cross(dir).normalize()
    const v=dir.clone().cross(u)
    let k=pos.length/3
    for(let i=0;i<=segments;i++,k+=2){
      const t=i/segments, a=t*6.283185
      const axis=u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a))
      const c=bark.clone().multiplyScalar((.74+.46*rand())*shade*(birch?1.72:1))
      const m=1+.075*Math.sin(a*3)
      vertex(start.clone().addScaledVector(axis,r*m),axis,c,birch?5:4,t,0)
      vertex(end.clone().addScaledVector(axis,R*m),axis,c,birch?5:4,t,1)
      if(i<segments)idx.push(k,k+2,k+1,k+1,k+2,k+3)
    }
  }
  const foliage=new T.Color(fir?0x498672:pine?0x839b62:birch?0xb7c454:0xeaaa3d)
  // Curved fronds carry broad, blended normals. Staggered tips prevent
  // the concentric rings that regular conifer whorls make from above.
  function frond(p:T.Vector3,a:number,reach:number,rise:number,width:number,light:number,roll:number,origin=p) {
    const timing=phase()
    const tile=Math.floor(rand()*2)+(evergreen?0:2)
    const c=foliage.clone().multiplyScalar(light)
    let k=pos.length/3
    const curve=(rand()-.56)*.28
    for(let j=0;j<=2;j++,k+=2) {
      const t=j/2
      const h=t*rise-(j===1?(evergreen?.12:-.18)*reach:0)
      const mid=p.clone().add(radial(a,t*reach,h))
      if(j===1)mid.add(radial(a+1.57,curve*reach))
      const n=radial(a,.45+.35*t,.84).normalize()
      for(const d of [-1,1]){
        const edge=mid.clone().add(radial(a+1.57,d*width*.5,d*width*roll*.5))
        const exposure=(.52+.72*t)*(1+d*.1)
        shoot.push(species,timing,t,exposure*light)
        bud.push(origin.x,origin.y,origin.z)
        vertex(edge,n,c.clone().multiplyScalar(exposure),tile,(d+1)*.5,t)
      }
      if(j<2)leaves.push(k,k+1,k+2,k+1,k+3,k+2)
    }
  }
  const radius=fir?.18:pine?.22:snag?.2:.154
  const lean=radial(rand()*6.28,evergreen?.31:rand()*.6+.4)
  const stem=(y:number)=>lean.clone().multiplyScalar(Math.pow(Math.max(0,y*.1),1.7)).add(new V(.071*Math.sin(y),y,.065*Math.sin(y*1.71)))
  const taper=(y:number)=>radius*(1-y*(snag?.072:.095))
  const top=evergreen?9.9:snag?9.8:8.2
  for(let i=0;i<10;i++) {
    const y=top*i/10,Y=top*(i+1)/10
    wood(stem(y),stem(Y),taper(y)*1.08,taper(Y),8,.62+.049*i)
  }
  wood(stem(-.45),stem(.53),radius*1.61,radius,9,.65)
  for(let j=0;j<5;j++)wood(stem(.25+rand()*.11),radial(j*1.25+rand()*.75,.33+.52*rand(),-.12),radius*.59,.012,5,.65)
  for(let j=0;j<(snag?17:8);j++){
    const p=stem(1.55+rand()*(snag?6.3:2.25)), a=rand()*6.28
    const q=p.clone().add(radial(a,snag?.5+rand()*1.2:.24+rand()*.48,rand()*.78-.18))
    wood(p,q,snag?.093:.051,.013,4)
    if(snag)wood(p.clone().lerp(q,.63),q.clone().add(radial(a+.8,.47,.5)),.039,.006,4)
  }
  if(evergreen){
    const base=fir?1.68+rand()*.7:3.7+rand()*.65
    const count=fir?83:69
    for(let i=0;i<count;i++) {
      const t=i/count
      const y=base+t*(9.83-base)+rand()*.14
      const a=i*2.4+rand()*.6
      const length=(fir?1.94:2.19)*Math.pow(1-t,fir?.78:.5)*(.71+rand()*.41)+.08
      const p=stem(y)
      const rise=(fir?-.28:-.01)*length+.32*t+rand()*.29
      const w=length*.68+.29
      frond(p,a,length,rise,w,.61+.65*t+rand()*.32,rand()*.68-.34)
      if(i%2===0){
        const q=p.clone().add(radial(a,length*.71,rise*.71-.11*length))
        wood(p,q,.048*(1-t)+.01,.01,4,.56)
        const b=p.clone().lerp(q,.54)
        frond(b,a+(rand()>.5?.49:-.49),length*.58,rise*.43+.17,w*.66,.68+.72*t,rand()-.5)
      }
    }
  } else if(!snag){
    const twigs:{point:T.Vector3,angle:number}[]=[]
    for(let i=0;i<15;i++){
      const a=i*2.4+rand()*.87,t=i/15
      const p=stem(2.3+5.62*t+rand()*.42)
      const q=p.clone().add(radial(a,(.75+rand()*.58)*(1-t*.43),.77+rand()*.8))
      wood(p,q,.086,.039,5,.85)
      for(let j=-1;j<=1;j++) {
        const b=a+j*.87+rand()*.33
        const leaf=q.clone().add(radial(b,.55+rand()*.48,.34+rand()*.71))
        wood(q,leaf,.045,.018,4)
        twigs.push({point:leaf,angle:b})
        frond(q,b,1.88,.48+rand()*.55,1.95,.86+t*.53+rand()*.27,rand()*.68-.34,leaf)
        frond(leaf.clone().add(new V(0,-.23,0)),b+1.69,1.52,.71,1.71,.93+t*.48+rand()*.37,rand()*.9-.45,leaf)
        frond(leaf.clone().add(new V(0,.36,0)),b-1.35,1.19,.36,1.47,.95+t*.52+rand()*.24,.17,leaf)
      }
    }
    // Thin, darker extensions catch the light as the crown opens in winter.
    // Append these after the crown so they never perturb the summer silhouette.
    for(const {point,angle} of twigs){
      const tip=point.clone().add(radial(angle+rand()-.5,.3+rand()*.47,.36+rand()*.62))
      wood(point,tip,.021,.004,3,.43)
      if(rand()<.54)wood(point.clone().lerp(tip,.32),
        point.clone().add(radial(angle+1.13,.41,.35+rand()*.34)),.015,.003,3,.36)
    }
  }
  const geo=new T.BufferGeometry()
  geo.userData.stem=Array.from({length:11},(_,i)=>({p:stem(top*i/10),r:taper(top*i/10)*1.02}))
  geo.userData.woodCount=idx.length
  for(const [k,values,size] of [['shoot',shoot,4],['bud',bud,3],['position',pos,3],['normal',norm,3],['color',color,3],['uv',uv,2]] as const)
    geo.setAttribute(k,new T.Float32BufferAttribute(values,size))
  geo.setIndex(idx.concat(leaves))
  return geo
}

// Root buttresses follow actual slope samples. Each irregular rib tapers
// into the duff, sometimes breaking the surface again in a smaller fork.
function rootFlare(scene:T.Scene,trees:Tree[],heightAt:typeof ground) {
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const clusters=new Map<string,Tree[]>()
  for(const tree of trees) {
    if(tree.height<=14)continue
    const key=Math.floor(tree.x/18)+':'+Math.floor(tree.z/18)
    if(!clusters.has(key))clusters.set(key,[])
    clusters.get(key)!.push(tree)
  }
  for(const cluster of clusters.values()){
    const pos:number[]=[], colors:number[]=[], idx:number[]=[]
    for(const tree of cluster) {
      const rand=random(tree.seed^309)
      const bark=new T.Color(tree.kind==='pine'?0x805236:0x5e4333)
      const spread=tree.height*.093
      function rib(x:number,z:number,a:number,len:number,width:number,fork:boolean){
        const steps=fork?4:7
        let previous=0
        for(let i=0;i<=steps;i++) {
          const t=i/steps,side=width*(1-t*.87)
          const y=heightAt(x,z)-.035-.075*t**4
          const k=pos.length/3
          for(let j=0;j<5;j++) {
            const u=j*.7854,offset=Math.cos(u)*side
            const h=Math.sin(u)*side*(.98+.21*rand()+(!fork?2.4*(1-t)**9:0))
            pos.push(x-offset*Math.sin(a),y+h,z+offset*Math.cos(a))
            const light=(j===2?1:.55)*(.65+rand()*.47)
            colors.push(bark.r*light,bark.g*light,bark.b*light)
            if(i&&j) {
              const n=k+j
              const m=previous+j
              idx.push(m-1,n-1,n,m-1,n,m)
            }
          }
          previous=k
          if(!fork&&i===3&&rand()<.6)rib(x,z,a+(rand()<.5?-.71:.71),len*.48,width*.37,true)
          a+=rand()*.66-.33
          x+=Math.cos(a)*len/steps;z+=Math.sin(a)*len/steps
        }
      }
      const lean=rand()*6.28
      for(let j=0;j<5;j++)rib(tree.x,tree.z,lean+j*1.26+rand()*.6,
        spread*(.68+.56*rand()),spread*(.087+.035*rand()),false)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setIndex(idx);geo.computeVertexNormals()
    const mesh=new T.Mesh(geo,material)
    mesh.receiveShadow=true
    mesh.matrixAutoUpdate=false
    scene.add(mesh)
  }
}

export function forest(scene:T.Scene,trees:Tree[],heightAt=ground,capacity=0) {
  rootFlare(scene,trees,heightAt)
  const clock={value:0}, subject={value:new V()}, opening={value:1}
  const mat=new T.MeshLambertMaterial({
    vertexColors:true,side:T.DoubleSide,map:botanicalAtlas(),alphaTest:.41,alphaToCoverage:true,
    // Preserve framebuffer alpha. Coverage has already resolved opacity.
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.ZeroFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor
  })
  const weather={
    windTime:clock,
    breeze:{value:new T.Vector3()},
    season:{value:new T.Vector4()},
    climate:{value:new T.Vector4()}
  }
  // Shared by color and depth passes. The tree-level offset comes from the
  // seeded instance transform, so batching or a camera move cannot change it.
  const branchInputs=`
    ${gustGLSL}
    uniform float windTime;
    uniform vec3 breeze;   // XZ direction × speed, strength
    uniform vec4 season;   // leaf coverage, spring, autumn, late summer
    uniform vec4 climate;  // snow, winter, wetness, leaf fall
    attribute vec4 shoot;  // wood/needle/birch/aspen, timing, tip distance, light
    attribute vec3 bud;
  `
  const bend=`
    #include <begin_vertex>
    vec3 base=instanceMatrix[3].xyz;
    float individual=fract(13.82*instanceMatrix[0].x+7.21*instanceMatrix[2].z);
    float timing=.62*shoot.y+.38*individual;
    float burden=climate.x*(.62+.38*shoot.y);
    if(shoot.x>1.5){
      float coverage=min(season.x,1.-climate.w);
      float growth=smoothstep(.66*timing,.66*timing+.34,coverage);
      transformed=mix(bud,position,growth);
    }else if(shoot.x>.5){
      // A soft bolster over the middle of the bough, and a hanging tip.
      float u=shoot.z;
      transformed.y+=burden*(.68*u*(1.-u)-.29*u*u);
    }
    // Resolve the same passing gust in each tree's rotated coordinate frame.
    float phase=dot(base.xz,vec2(.29,.17))+transformed.y*.21;
    vec2 gust=vec2(dot(instanceMatrix[0].xz,breeze.xy),
                   dot(instanceMatrix[2].xz,breeze.xy))/instanceMatrix[1].y;
    float sway=.20+.13*sin(windTime*1.36+phase)+.061*sin(windTime*3.3+phase*2.7);
    float flex=clamp(transformed.y*.1,0.,1.);
    transformed.xz+=gust*flex*flex*sway*(1.-.27*climate.x)*pressure(base.xz,breeze.xy,windTime);
  `
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
  depth.onBeforeCompile=s=>{
    Object.assign(s.uniforms,weather)
    s.vertexShader=branchInputs+s.vertexShader.replace('#include <begin_vertex>',bend)
  }
  mat.onBeforeCompile=(s,renderer)=>{
    Object.assign(s.uniforms,weather)
    s.uniforms.useCoverage={value:!!renderer.getContext().getContextAttributes()?.antialias}
    s.uniforms.opening=opening
    s.uniforms.eyeSubject=subject
    s.uniforms.clearing={value:clearing}
    s.uniforms.recovery={value:recovery}
    s.vertexShader=branchInputs+`
      varying vec3 toSubject;
      varying float canopy;
      varying float foliage;
      varying vec2 powder;
      uniform vec3 eyeSubject;
    `+s.vertexShader
      .replace('#include <begin_vertex>',bend+`
        powder=vec2(0.);
        if(shoot.x>1.5){
          // Pigments in linear light. Upper, exposed leaves turn first.
          float aspen=step(2.5,shoot.x);
          vec3 summer=mix(vec3(.368,.529,.088),vec3(.21,.387,.063),aspen);
          vec3 lime=mix(vec3(.43,.67,.101),vec3(.61,.72,.17),individual);
          vec3 springLeaf=mix(summer,lime,season.y*(.66+.32*timing));
          vec3 gold=mix(vec3(.88,.565,.056),vec3(.94,.392,.029),aspen);
          float warm=season.w*aspen*(.2+.5*individual);
          float turn=smoothstep(.0,.71,season.z+.42*(timing-.5)+.1*(shoot.z-.5));
          float rust=smoothstep(.23,.93,season.z+.54*(individual-.42)+.17*shoot.y);
          vec3 lateLeaf=mix(gold,vec3(.61,.074,.024),rust*(.35+.61*individual));
          vec3 pigment=mix(springLeaf,lateLeaf,max(warm,turn));
          vColor.rgb=pigment*shoot.w*instanceColor;
        }else if(shoot.x>.5){
          vColor.rgb*=mix(vec3(1.),vec3(.68,.81,.94),climate.y);
          vColor.rgb+=vec3(.091,.114,.014)*season.y*shoot.z;
          // Inner needles stay dark, while exposed sprays catch the snow.
          float load=climate.x*(.64+.52*shoot.y);
          powder=vec2(load-.64*abs(2.*shoot.z-1.),.53+.36*shoot.w);
        }else{
          powder=vec2(climate.x*max(0.,normal.y),.63);
        }
        vColor.rgb*=1.-climate.z*.18;
      `).replace('#include <project_vertex>',`
        #include <project_vertex>
        toSubject=mvPosition.xyz-eyeSubject;
        // Project the shoulder onto the tree axis. A grazing branch needs
        // much less clearance than the mass of an overlapping crown.
        vec3 foot=(modelViewMatrix*vec4(base,1.)).xyz-eyeSubject;
        float scale=instanceMatrix[1].y;
        float axis=-foot.y/max(.18,modelViewMatrix[1].y);
        float level=axis/scale;
        bool needles=shoot.x==0.||shoot.x==1.;
        float cover=needles?1.:smoothstep(.14,.62,min(season.x,1.-climate.w));
        float halfWidth=needles?clamp(2.8-.245*level,.22,1.55):1.62;
        float low=needles?2.1:3.4;
        float breadth=mix(.21,halfWidth,smoothstep(low-1.15,low+.75,level));
        float overlap=1.-smoothstep(breadth*scale-.05,breadth*scale+.25,abs(foot.x));
        float mass=overlap*(1.-smoothstep(9.45,10.7,level));
        // The exposed lower stem doesn't need a hole, even on a live tree.
        float wood=shoot.x>.5?1.:smoothstep(low-.58,low+.57,level);
        // Clear fine branches with their leaves. Bare trees and the
        // lower trunk never participate in the wider opening.
        foliage=shoot.x==-1.?0.:cover*(shoot.x>.5?1.:smoothstep(1.58,2.45,position.y));
        canopy=shoot.x==-1.?0.:wood*cover*(.48+.52*mass);
      `)
    s.fragmentShader='uniform vec4 clearing,recovery; varying float foliage; uniform float opening; uniform bool useCoverage; varying vec3 toSubject; varying float canopy; varying vec2 powder;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        // Reuse the painted needle values for patches of wind-scoured ice.
        float paint=diffuseColor.r;
        #include <color_fragment>
        float cap=smoothstep(.55,1.03,powder.x+.34*paint);
        vec3 snowTint=vec3(.72,.84,.92)*powder.y*(.81+.28*paint);
        diffuseColor.rgb=mix(diffuseColor.rgb,snowTint,cap);
      `)
      .replace('#include <alphatest_fragment>',`
        // Use the same subpixel mask across layers to open a sightline through
        // multiple crowns. Without MSAA, fall back to stable screen dithering.
        if(diffuseColor.a < alphaTest) discard;
        // A soft, body-sized aperture, confined to real foreground fragments.
        float radius=length((toSubject.xy-vec2(0.,.13))*vec2(1.,.56));
        float reach=mix(.24,.46,canopy);
        float visibility=1.-smoothstep(.0,.44,canopy)*smoothstep(.06,.38,toSubject.z)
          *(1.-smoothstep(reach,reach+.27*opening,radius));
        // Only a leafy crown yields to the wider window. Keep the bole,
        // the ground shadows and the narrow shoulder cutout unchanged.
        if(foliage>.01 && (clearing.z>.06 || recovery.w>.01)){
          vec2 q=toSubject.xy+vec2(0.,.75);
          float hole=0.;
          if(clearing.z>.06){
            vec2 delta=q-clearing.xy;
            delta.y/=clearing.w;
            float d=length(delta)+.057*delta.x*delta.y/max(1.,clearing.z);
            float front=smoothstep(.1,.55,toSubject.z+.56+q.y/clearing.w*.7);
            hole=front*(1.-smoothstep(clearing.z*.55,clearing.z*1.18,d));
          }
          if(recovery.w>.01){
            vec2 line=recovery.xy;
            float t=clamp(dot(q,line)/max(.001,dot(line,line)),0.,1.);
            float front=smoothstep(.03,.38,toSubject.z+.6-t*recovery.z);
            float d=length((q-t*line)*vec2(1.,1.14));
            hole=max(hole,recovery.w*front*(1.-smoothstep(.64+.57*t,1.61+.58*t,d)));
          }
          visibility=min(visibility,1.-hole*foliage);
        }
        if(visibility<=0.) discard;
        float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        if(useCoverage && visibility<1.) {
          diffuseColor.a=clamp(visibility+(noise-.5)*min(.235,2.*min(visibility,1.-visibility)),0.,1.);
        } else {
          if(visibility<=noise) discard;
          diffuseColor.a=1.;
        }
      `)
      .replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        normal *= faceDirection;
      `)
  }
  // Compact the visible instances by species and shape. Shadow-only
  // casters follow the visible prefix in the same buffer. This keeps draw
  // count independent of the number of forest tiles or the camera zoom.
  const batches=new Map<string,Tree[]>()
  const variants=new Map<string,number>()
  for(const tree of trees) {
    const cell=[tree.kind,Math.floor(tree.x/12),Math.floor(tree.z/12)].join(':')
    if(!variants.has(cell))variants.set(cell,tree.seed&1)
    const id=tree.kind+variants.get(cell)
    if(!batches.has(id))batches.set(id,[])
    batches.get(id)!.push(tree)
  }
  // A moving stand reuses the same ten specimen buffers through every
  // handoff. Prepare bounds only on arrival, release them with the tile.
  const kinds:Tree['kind'][]=['pine','fir','birch','aspen','snag']
  if(capacity)for(const kind of kinds)for(const n of [0,1])batches.set(kind+n,[])
  const edit=new Map<string,(key:number,group?:Tree[])=>void>()
  const dummy=new T.Object3D()
  const cameraFrustum=new T.Frustum(),projection=new T.Matrix4()
  const deciduous:T.BufferGeometry[]=[]
  const filters:((shadow?:T.Frustum)=>void)[]=[]
  for(const [id,batch] of batches) {
    const kind=id.slice(0,-1) as Tree['kind']
    const geo=specimen(kind,723+Number(id.slice(-1))*21)
    geo.computeBoundingBox()
    const group=new T.InstancedMesh(geo,mat,capacity||batch.length)
    group.customDepthMaterial=depth
    if(kind==='birch'||kind==='aspen')deciduous.push(geo)
    group.instanceMatrix.setUsage(T.DynamicDrawUsage)
    const prepare=(tree:Tree)=>{
      const rand=random(tree.seed*127)
      const s=tree.height*.1
      dummy.position.set(tree.x,tree.y,tree.z)
      dummy.scale.set(s*(.89+.27*rand()),s,s*(.89+.34*rand()))
      dummy.rotation.y=rand()*6.28
      dummy.updateMatrix()
      const transform=dummy.matrix.clone()
      trunks.set(tree,{stem:geo.userData.stem,transform})
      const light=(.84+.36*rand())*(1-(tree.darkening??0))
      const color=new T.Color(.83+rand()*.43,1,.82+rand()*.41).multiplyScalar(light)
      const bounds=geo.boundingBox!.clone().applyMatrix4(transform).expandByScalar(.58*s)
      return {transform,color,bounds}
    }
    type Instance=ReturnType<typeof prepare>
    const stands=new Map<number,Instance[]>()
    if(capacity)edit.set(id,(key,trees)=>{
      if(trees)stands.set(key,trees.map(prepare))
      else stands.delete(key)
    })
    else stands.set(0,batch.map(prepare))
    let visible=0,total=0
    const extra:Instance[]=[]
    const upload=(record:Instance)=>{
      group.setMatrixAt(total,record.transform)
      group.setColorAt(total,record.color)
      total++
    }
    filters.push(shadow=>{
      total=0
      extra.length=0
      for(const stand of stands.values())for(const record of stand){
        if(cameraFrustum.intersectsBox(record.bounds))upload(record)
        else if(shadow?.intersectsBox(record.bounds))extra.push(record)
      }
      visible=total
      for(const record of extra)upload(record)
      group.visible=total>0
      group.count=visible
      if(total){
        group.instanceMatrix.clearUpdateRanges()
        group.instanceMatrix.addUpdateRange(0,total*16)
        group.instanceMatrix.needsUpdate=true
        group.instanceColor!.clearUpdateRanges()
        group.instanceColor!.addUpdateRange(0,total*3)
        group.instanceColor!.needsUpdate=true
      }
    })
    group.onBeforeShadow=()=>{group.count=total}
    group.onAfterShadow=()=>{group.count=visible}
    group.frustumCulled=false
    group.matrixAutoUpdate=false
    group.castShadow=group.receiveShadow=true
    scene.add(group)
  }
  let sun:T.DirectionalLight|undefined
  let lastLeaves=-1,lastSnow=-1
  const render=(timeSeconds:number,player:T.Vector3,camera:T.OrthographicCamera,e:Environment)=>{
    weather.breeze.value.set(e.windX,e.windZ,e.wind)
    weather.season.value.set(e.leaves,e.spring,e.autumn,smooth(206,245,e.day+e.hour/24))
    weather.climate.value.set(e.snow,e.winter,e.wetness,e.leafFall)
    const coverage=Math.min(e.leaves,1-e.leafFall)
    for(const geo of deciduous)geo.setDrawRange(0,coverage<=0?geo.userData.woodCount:Infinity)
    clock.value=timeSeconds
    opening.value=T.MathUtils.clamp((camera.top-camera.bottom)/15,.95,1.08)
    cameraFrustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    sun??=scene.children.find((o):o is T.DirectionalLight=>o instanceof T.DirectionalLight&&o.castShadow)
    // Cached mobile shadows also need a refresh after a season jump.
    if(sun&&(Math.abs(lastLeaves-coverage)>.025||Math.abs(lastSnow-e.snow)>.08)){
      sun.shadow.needsUpdate=true
      lastLeaves=coverage
      lastSnow=e.snow
    }
    let shadow:T.Frustum|undefined
    if(sun&&(sun.shadow.autoUpdate||sun.shadow.needsUpdate)){
      sun.updateMatrixWorld()
      sun.target.updateMatrixWorld()
      sun.shadow.updateMatrices(sun)
      shadow=sun.shadow.getFrustum()
    }
    for(const filter of filters)filter(shadow)
    subject.value.copy(player)
    subject.value.y+=1
    subject.value.applyMatrix4(camera.matrixWorldInverse)
  }
  function replace(key:number,trees?:Tree[]){
    for(const [id,set] of edit)set(key,trees?.filter(t=>t.kind+(t.seed&1)===id))
  }
  return Object.assign(render,{replace})
}
