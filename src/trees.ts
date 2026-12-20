import * as T from 'three'

export type Tree = {
  x:number; y:number; z:number
  kind: 'pine' | 'fir' | 'birch' | 'aspen' | 'snag'
  height:number; seed:number
}

const V = T.Vector3
const radial = (a:number, r:number, y=0) => new V(Math.cos(a)*r,y,Math.sin(a)*r)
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
  function vertex(p:T.Vector3,n:T.Vector3,c:T.Color,tile:number,u:number,v:number) {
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
  function frond(p:T.Vector3,a:number,reach:number,rise:number,width:number,light:number,roll:number) {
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
        const tint=c.clone().multiplyScalar((.52+.72*t)*(1+d*.1))
        vertex(edge,n,tint,tile,(d+1)*.5,t)
      }
      if(j<2)idx.push(k,k+1,k+2,k+1,k+3,k+2)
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
    for(let i=0;i<15;i++){
      const a=i*2.4+rand()*.87,t=i/15
      const p=stem(2.3+5.62*t+rand()*.42)
      const q=p.clone().add(radial(a,(.75+rand()*.58)*(1-t*.43),.77+rand()*.8))
      wood(p,q,.086,.039,5,.85)
      for(let j=-1;j<=1;j++) {
        const b=a+j*.87+rand()*.33
        const leaf=q.clone().add(radial(b,.55+rand()*.48,.34+rand()*.71))
        wood(q,leaf,.045,.01,4)
        frond(q,b,1.88,.48+rand()*.55,1.95,.86+t*.53+rand()*.27,rand()*.68-.34)
        frond(leaf.clone().add(new V(0,-.23,0)),b+1.69,1.52,.71,1.71,.93+t*.48+rand()*.37,rand()*.9-.45)
        frond(leaf.clone().add(new V(0,.36,0)),b-1.35,1.19,.36,1.47,.95+t*.52+rand()*.24,.17)
      }
    }
  }
  const geo=new T.BufferGeometry()
  for(const [k,values,size] of [['position',pos,3],['normal',norm,3],['color',color,3],['uv',uv,2]] as const)
    geo.setAttribute(k,new T.Float32BufferAttribute(values,size))
  geo.setIndex(idx)
  return geo
}

export function forest(scene:T.Scene,trees:Tree[]) {
  const clock={value:0}, subject={value:new V()}
  const mat=new T.MeshLambertMaterial({
    vertexColors:true,side:T.DoubleSide,map:botanicalAtlas(),alphaTest:.41,alphaToCoverage:true,
    // Preserve framebuffer alpha. Coverage has already resolved opacity.
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.ZeroFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor
  })
  mat.onBeforeCompile=(s,renderer)=>{
    s.uniforms.useCoverage={value:!!renderer.getContext().getContextAttributes()?.antialias}
    s.uniforms.windTime=clock
    s.uniforms.eyeSubject=subject
    s.vertexShader='uniform float windTime; varying vec3 toSubject; uniform vec3 eyeSubject;\n'+s.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 base=instanceMatrix[3].xyz;
        float phase=base.x*.8+base.z*.48+position.y*.33;
        transformed.x+=pow(max(0.,position.y*.1),2.)*(.095*sin(windTime*1.1+phase)+.032*cos(phase*2.6+windTime*2.15));
      `).replace('#include <project_vertex>',`
        #include <project_vertex>
        toSubject=mvPosition.xyz-eyeSubject;
      `)
    s.fragmentShader='uniform bool useCoverage; varying vec3 toSubject;\n'+s.fragmentShader
      .replace('#include <alphatest_fragment>',`
        // Use the same subpixel mask across layers to open a sightline through
        // multiple crowns. Without MSAA, fall back to stable screen dithering.
        if(diffuseColor.a < alphaTest) discard;
        float front=smoothstep(-.24,.45,toSubject.z);
        float distanceFromPlayer=length(toSubject.xy*vec2(.98,1.08));
        float visibility=1.-front*(1.-smoothstep(1.26,3.28,distanceFromPlayer));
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
  const batches=new Map<string,Tree[]>()
  for(const tree of trees) {
    const key=[tree.kind,Math.floor(tree.x/18),Math.floor(tree.z/18)].join(':')
    if(!batches.has(key))batches.set(key,[])
    batches.get(key)!.push(tree)
  }
  const shapes=new Map<string,T.BufferGeometry>()
  const dummy=new T.Object3D()
  for(const batch of batches.values()) {
    const first=batch[0]
    const variant=first.seed&1
    const id=first.kind+variant
    if(!shapes.has(id))shapes.set(id,specimen(first.kind,723+variant*21))
    const group=new T.InstancedMesh(shapes.get(id)!,mat,batch.length)
    batch.forEach((tree,i)=>{
      const rand=random(tree.seed*127)
      const s=tree.height*.1
      dummy.position.set(tree.x,tree.y,tree.z)
      dummy.scale.set(s*(.89+.27*rand()),s,s*(.89+.34*rand()))
      dummy.rotation.y=rand()*6.28
      dummy.updateMatrix()
      group.setMatrixAt(i,dummy.matrix)
      const light=.84+.36*rand()
      group.setColorAt(i,new T.Color(.83+rand()*.43,1,.82+rand()*.41).multiplyScalar(light))
    })
    group.castShadow=group.receiveShadow=true
    scene.add(group)
  }
  return (timeSeconds:number,player:T.Vector3,camera:T.OrthographicCamera)=>{
    clock.value=timeSeconds
    subject.value.copy(player)
    subject.value.y+=1
    subject.value.applyMatrix4(camera.matrixWorldInverse)
  }
}
