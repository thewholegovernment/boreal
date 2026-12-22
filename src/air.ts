import type {Environment} from './environment'
import * as T from 'three'
import {rng} from './land'

// Sparse pollen in the near field. Fades in before crossing the view.
export function air(scene:T.Scene){
  const r=rng(7235),count=235,points=new Float32Array(count*3)
  for(let i=0;i<points.length;i++)points[i]=r()*47
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(points,3))
  const uniforms={clock:{value:0},focus:{value:new T.Vector3()},dusk:{value:0},sunX:{value:0},light:{value:1}}
  const dust=new T.Points(g,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float clock,light;
      uniform vec3 focus;
      varying float strength;
      void main(){
        vec3 drift=vec3(.21*clock,sin(position.x+.64*clock)*.43-.08*clock,.3*sin(.5*clock+position.z));
        vec3 p=mod(position+drift-focus,vec3(32.,12.,32.))-vec3(16.,6.,16.);
        strength=light*(.5+.45*sin(clock*1.1+position.y))*smoothstep(-1.,2.,p.y)*(1.-smoothstep(4.,6.,p.y))*(1.-smoothstep(10.,16.,length(p.xz)));
        gl_PointSize=1.75+sin(position.z)*.91;
        gl_Position=projectionMatrix*viewMatrix*vec4(p+focus,1.);
      }`,
    fragmentShader:`
      varying float strength;
      void main(){gl_FragColor=vec4(1.,.84,.44,strength*(1.-smoothstep(.12,.5,length(gl_PointCoord-.5))));}
    `
  }))
  dust.frustumCulled=false;scene.add(dust)
  // A single translucent wash for soft edge shading and warm grazing light.
  const wash=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:false,uniforms,
    vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=vec4(p,0.,1.);}`,
    fragmentShader:`
      uniform float dusk,sunX;
      varying vec2 p;
      void main(){
        float edge=smoothstep(.53,1.59,length(p*vec2(.91,1.04)));
        float sun=pow(max(.0,dot(p,vec2(sunX*.83,.54))),2.)*(1.-dusk);
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        gl_FragColor=vec4(mix(vec3(.026,.096,.125),vec3(1.,.86,.57),smoothstep(.12,.94,sun)),
          .23*edge+.018*grain);
      }`
  }))
  wash.renderOrder=60;wash.frustumCulled=false;scene.add(wash)
  return (t:number,center:T.Vector3,e:Environment)=>{
    uniforms.focus.value.copy(center);uniforms.clock.value=t
    uniforms.sunX.value=e.sunX
    uniforms.light.value=(.16+.84*e.daylight)*(1-e.winter)*(1-e.cloud)*(1-e.rain)*(1-e.snowfall)
    dust.visible=uniforms.light.value>.09
    uniforms.dusk.value=Math.max(e.dusk,e.cloud)
  }
}

// Cut a local sightline through a solid obstruction only in front of the player.
export function cutaway(objects:T.Object3D[]){
  const eye={value:new T.Vector3()}
  const seen=new Set<T.Material>()
  for(const obj of objects)obj.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    const m:T.Material=o.material
    if(seen.has(m))return
    const rock=!!m.userData.rock
    if(!rock){
      const g=o.geometry
      if(!g.boundingBox)g.computeBoundingBox()
      const size=g.boundingBox!.getSize(new T.Vector3())
      if(size.y<1.4||Math.max(size.x,size.z)<.7) return
    }
    seen.add(m)
    const prepare=m.onBeforeCompile,key=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>key+(rock?'-cliff':'-building')
    m.onBeforeCompile=(shader,renderer)=>{
      prepare.call(m,shader,renderer)
      shader.uniforms.subject=eye
      shader.vertexShader=(rock?'attribute float blocker;':'')+'varying vec3 separation;uniform vec3 subject;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        separation=mvPosition.xyz-subject;
        ${rock?'if(blocker<.5)separation.z=-20.;':''}
      `)
      shader.fragmentShader='varying vec3 separation;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        float fade=smoothstep(.1,.55,separation.z)*(1.-smoothstep(.37,.67,length(separation.xy*vec2(1.,.61))));
        if(fade>fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;
      `)
    }
  })
  return (p:T.Vector3,camera:T.Camera)=>{
    eye.value.copy(p);eye.value.y+=1
    eye.value.applyMatrix4(camera.matrixWorldInverse)
  }
}
