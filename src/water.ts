import * as T from 'three'
import type { Environment } from './environment'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { ground, bank, riverX, riverWidth, level, brooks, brookZ, brookWidth, waterLevel, smooth } from './land'

type Stone = { x: number; z: number; rx: number; rz: number }
const lip = -24.6, toe = -23.4, impact = -22.55
const { sin, cos, min, sqrt } = Math

// A periodic brush field shared between the water, plunging ribbons and spray.
// Construct it once here instead of evaluating several octaves of noise per pixel.
function brushField() {
  const size = 256, data = new Uint8Array(size * size)
  let seed = 522
  const smooth = (t: number) => t * t * (3 - 2 * t)
  for (let n = 8, gain = 138; n <= 128; n *= 2, gain *= .46) {
    const grid = Float32Array.from({ length: n * n }, () => ((seed = Math.imul(48271, seed) >>> 0) / 4294967296))
    for (let i = 0; i < data.length; i++) {
      const x = (i % size) * n / size, z = Math.floor(i / size) * n / size
      const x0 = x | 0, x1 = (x0 + 1) % n, z0 = (z | 0) * n, z1 = (z0 + n) % grid.length
      const u = smooth(x - x0), v = smooth(z - (z | 0))
      data[i] += gain * ((grid[z0+x0]*(1-u) + grid[z0+x1]*u)*(1-v) + (grid[z1+x0]*(1-u) + grid[z1+x1]*u)*v)
    }
  }
  const texture = new T.DataTexture(data, size, size, T.RedFormat)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipMapLinearFilter
  texture.generateMipmaps = texture.needsUpdate = true
  return texture
}

// Shared indexed strip construction. The fall uses arc length along each jet
// in place of depth and bank distance.
function grid(w: number, h: number, sample: (u: number, v: number) => number[]) {
  const positions: number[] = [], field: number[] = [], index: number[] = []
  for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) {
    const [x,y,z,a,b,c,d] = sample(i / w, j / h)
    positions.push(x, y, z)
    field.push(a,b,c,d)
    if (j < h && i < w) {
      const k = j * (w+1) + i
      index.push(k,k+w+1,k+1, k+1,k+w+1,k+w+2)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('field', new T.Float32BufferAttribute(field,4))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}

export const rainRings = /* glsl */`
  // Short-lived expanding circles on open water. Each staggered impact
  // stays within its cell so a rain shower needs no particle buffers.
  float rainRings(vec2 p) {
    vec2 q=mat2(1.42,-.92,.92,1.42)*p;
    vec2 cell=floor(q);
    vec3 h=fract(vec3(cell.xyx)*vec3(.1031,.11369,.13787));
    h+=dot(h,h.yzx+19.19);
    float cycle=seconds*1.82+fract((h.x+h.y)*h.z);
    float age=fract(cycle);
    h=fract(h+floor(cycle)*vec3(.701,.832,.515));
    vec2 r=fract(q)-(.29+.42*h.xy);
    float radius=length(r);
    float ring=1.-smoothstep(.019,.059,abs(radius-.213*age));
    float pin=1.-smoothstep(.0,.071,radius);
    float strength=(1.-age)*smoothstep(.0,.095,age);
    return (ring+pin*(1.-age))*strength*smoothstep(h.z,h.z+.19,rainfall*1.15);
  }
`

const declarations = /* glsl */`
  uniform sampler2D grain;
  uniform float seconds;
  uniform float twilight;
  uniform float tributary;
  uniform vec2 lightArc;
  uniform vec3 glintColor;
  uniform vec3 skyColor;
  uniform vec3 foamColor;
  uniform vec2 source;
  uniform vec2 windDrift;
  uniform vec2 gust;
  uniform float roughnessWind;
  uniform float runoff;
  uniform float freeze;
  uniform float snowpack;
  uniform float rainfall;
  uniform float overcast;
  uniform float discharge;
  varying vec3 pos;
  varying vec4 f;
  float brush(vec2 p) {return texture2D(grain, p).r;}

  ${rainRings}
`

const current = /* glsl */`
  vec2 p = pos.xz;
  float t = seconds;
  vec2 lane = vec2(f.w,mix(p.y,p.x,tributary));
  float still = smoothstep(4.,11.,f.y);
  float drift = mix(.78,.19,still);
  float shift = brush((p+vec2(t*.04,-t*.42)-windDrift)*.13) - .5;
  vec2 flow = lane + vec2(shift*.45,-discharge*drift);
  float bands = brush(flow*vec2(.26,.049));
  float wash = brush(flow*.17 + shift*.1);
  // Shallow edges pick up reflected greens, the quiet pool reflects more sky.
  float depth = smoothstep(.0,1.1,f.x*.55+f.y*.27+shift*.28);
  depth = min(depth,max(.0,f.x*1.9)); // reveal the gravel bed of shallow fords
  vec3 albedo = mix(vec3(.225,.47,.33),vec3(.035,.305,.292),smoothstep(.0,.48,depth));
  albedo = mix(albedo,vec3(.015,.16,.211),smoothstep(.45,1.,depth));
  albedo *= .79 + .35*bands + .42*shift;
  vec2 horizon = vec2(p.x-.45*p.y,p.y+.45*p.x);
  vec2 chop = horizon + vec2(0.,shift*(.25+.38*roughnessWind) - t*.17)-windDrift;
  float wave = brush(chop*vec2(.14,.8) + vec2(-t*.019,0.));
  float wave2 = brush(horizon*vec2(.18,.56)+vec2(.0,t*.085));
  float sky = smoothstep(.35,.74,wave*.38+wash*.42+wave2*.2);
  // The prevailing ripple patterns stay anchored as the sun crosses the sky.
  // Weight the two facets facing east or west instead of rotating the surface.
  float facet = mix(wave2,wave,.56+.23*lightArc.x);
  float reflection = sky*(.77+.23*depth+.21*still);
  albedo += skyColor*reflection;
  float streak = smoothstep(.627,.74,bands+shift*.18) * smoothstep(.5,.79,wash) * (.5+wave);
  albedo += vec3(.122,.16,.14)*streak*(1.+runoff);
  albedo = mix(albedo,vec3(.1,.188,.207),overcast*.24);
  albedo += vec3(.063,.087,.09)*(wave-.33)*roughnessWind;

  // Broken rings at the foot of the drop and around midstream boulders.
  vec2 plunge = p-source;
  plunge.x = max(0.,abs(plunge.x)-1.06);
  float d = length(plunge)+shift*.55+(wash-.5)*.32;
  float bore = (1.-smoothstep(.27,2.7,d))*smoothstep(-.85,.0,plunge.y);
  float mist = smoothstep(.78,1.32,bore*.87+wash+wave*.26) * bore;
  float ring = smoothstep(.77,1.,sin(d*12.-t*6.4)) * bore * smoothstep(.34,.58,wave);
  float spill = smoothstep(-3.67,-2.0,plunge.y+.65*shift) * (1.-smoothstep(-1.9,-1.12,plunge.y));
  float ripple = f.z+.21*shift+.09*(wave2-.5);
  float curl = (1.-smoothstep(.0,.68,ripple))*smoothstep(.25,.82,wash);
  float eddy = smoothstep(.62,1.,sin(ripple*27.-t*3.7)) * curl * smoothstep(.21,.59,wave);
  float froth = max(1.-smoothstep(.045,.19,ripple),1.-smoothstep(.01,.14,f.y+shift*.22));
  float foam = clamp(froth*smoothstep(.27,.69,wave)*.7 + eddy + ring + mist*.91 + curl*.28 + spill*smoothstep(.26,.81,bands)*.76,0.,1.);
  foam = min(1.,foam*(1.+.48*runoff));
  if (rainfall>.01) foam=max(foam,.76*rainRings(p));
  float flash = smoothstep(.605+.038*lightArc.y,.743,facet)*(1.-.83*overcast);
  albedo = mix(albedo,foamColor,max(foam,flash*.75));
  float opacityWater=min(.994,.41+.64*smoothstep(.0,.65,depth)+foam+flash);
  if(freeze>.001){
    // Compare distance from the wet bank with the local half-width.
    // The leading edge breaks into floes while the plunge pool stays open.
    float reach=max(.0,f.y)/max(.1,abs(f.w)+f.y);
    float shelves=brush(p*.067);
    float rime=brush(p*.27);
    float threshold=clamp(reach*.75+.115+(.5-shelves)*.44+(.5-rime)*.29,.026,.924);
    float currentHeat=1.-smoothstep(2.,4.1,length((p-source+vec2(.0,1.05))*vec2(.87,1.)));
    float sheet=smoothstep(threshold,threshold+.061,freeze)*(1.-currentHeat);
    float line=1.-smoothstep(.003,.016,abs(rime-.53));
    float rim=4.*sheet*(1.-sheet);
    float gleam=brush(horizon*vec2(.062,.48));
    vec3 iceColor=mix(vec3(.105,.3,.399),vec3(.41,.666,.731),shelves*.73+gleam*.36);
    iceColor+=vec3(.12,.15,.16)*(line*.79+rim);
    // Broken snow cover leaves strips of blue ice and fine pressure seams.
    float cover=smoothstep(.33,.81,snowpack*.83-rime*.89+.49*shelves);
    iceColor=mix(iceColor,vec3(.76,.84,.89)*(.84+.23*gleam),cover);
    albedo=mix(albedo,iceColor,sheet);
    flash*=1.-sheet;
    reflection=mix(reflection,.23*gleam,sheet);
    opacityWater=mix(opacityWater,.994,sheet);
  }
  diffuseColor = vec4(albedo,opacityWater);
  totalEmissiveRadiance += albedo*mix(.06,.018,twilight)
    + glintColor*flash + skyColor*reflection*(.055+.095*twilight);
`

const cascade = /* glsl */`
  float k = f.x;
  vec2 uv = vec2(pos.x,k*1.7-discharge*1.21);
  float veil = brush(uv*vec2(.48,.6));
  float jet = brush(uv*vec2(1.23,.36) + veil*.08);
  float droplets = brush(uv*vec2(.87,1.3) + jet*.14);
  float white = smoothstep(.29,.83,jet*.54+veil*.37+droplets*.13)
    + .27*smoothstep(.6,.86,droplets+k*.07);
  float rim = min(f.y,1.-f.y);
  float broken = smoothstep(.025,.17,rim+jet*.11-.067);
  float coverage = mix(.77,1.,white)*broken;
  if(coverage<.04) discard;
  float edgeLight = smoothstep(.24,.94,.5+(f.y-.5)*lightArc.x);
  vec3 waterColor = mix(vec3(.038,.279,.288),foamColor,white);
  waterColor += vec3(.23,.25,.26)*smoothstep(.71,.97,k+veil*.08);
  waterColor += vec3(.08,.13,.11)*smoothstep(.52,.65,veil)*max(.0,.83-k);
  diffuseColor = vec4(waterColor,coverage);
  totalEmissiveRadiance += waterColor*mix(.22,.034,twilight)
    + glintColor*white*(.07+.23*edgeLight)*(.9-k*.45);
`

export function waterPaint(x:number,impact:number) {
  const uniforms = {
    seconds: {value: 0}, twilight: {value: 0}, grain: {value: brushField()},
    source: {value: new T.Vector2(x, impact)},
    windDrift: {value:new T.Vector2()}, gust: {value:new T.Vector2()},
    roughnessWind: {value:0}, runoff: {value:0}, discharge:{value:0},
    freeze: {value:0}, snowpack: {value:0}, rainfall: {value:0}, overcast: {value:0},
    lightArc: {value: new T.Vector2()}, glintColor: {value: new T.Vector3()},
    skyColor: {value: new T.Vector3()}, foamColor: {value: new T.Vector3()}
  }
  function material(fall: boolean, east=false) {
    const mat = new T.MeshLambertMaterial({transparent:true, depthWrite:true, fog:true})
    mat.customProgramCacheKey = () => fall ? 'cascade' : east ? 'tributary' : 'current'
    mat.onBeforeCompile = shader => {
      Object.assign(shader.uniforms,uniforms,{tributary:{value:east?1:0}})
      shader.vertexShader = declarations + 'attribute vec4 field;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', /* glsl */`
          #include <begin_vertex>
          transformed.y += runoff*.072;
          pos = position;
          f = field;
          ${fall ? `
            transformed.xz += gust*.17*f.x*f.x;
            transformed.x += .054*f.x*sin(pos.x*4.7+f.x*18.-seconds*5.);
            transformed.z += .077*f.x*cos(pos.x*6.+f.x*19.-seconds*5.);
            transformed.y += .06*(1.-f.x)*sin(pos.x*4.6+f.x*10.-seconds*3.8);
          ` : `
            float waveHeight=(.018+.022*roughnessWind)*(1.-freeze);
            transformed.y += waveHeight*sin(pos.x*2.3+pos.z*3.4-seconds*2.)*smoothstep(.0,.6,f.y);
          `}
        `)
      shader.fragmentShader = declarations + shader.fragmentShader.replace('#include <color_fragment>',fall ? cascade : current)
    }
    return mat
  }
  let previous=0, extraFlow=0
  const update=(timeSeconds:number,e:Environment) => {
    const { daylight:day, golden:gold, moon, dusk, sunX, sunY }=e
    // Accumulate phase instead of multiplying elapsed time by a changing
    // current speed. This prevents visible jumps when wind or melt changes.
    const dt=Math.max(0,Math.min(.25,timeSeconds-previous))
    previous=timeSeconds
    const drift=uniforms.windDrift.value
    drift.x+=dt*e.windX*.52
    drift.y+=dt*e.windZ*.52
    uniforms.gust.value.set(e.windX,e.windZ)
    uniforms.roughnessWind.value=e.wind
    uniforms.freeze.value=e.ice
    uniforms.snowpack.value=min(1,e.snow+.06*e.snowfall)
    uniforms.rainfall.value=e.rain
    const runoff=min(1,e.spring+.13*e.wetness)
    uniforms.runoff.value=runoff
    extraFlow+=runoff*dt*.38
    uniforms.discharge.value=timeSeconds+extraFlow
    const cloud=min(1,e.cloud+.25*e.fog)
    uniforms.overcast.value=cloud
    uniforms.seconds.value=timeSeconds
    uniforms.twilight.value=dusk
    // Compute the linear-light palette once per frame, shared by all reaches.
    // Moonlight arrives from the opposite side of the sky.
    uniforms.lightArc.value.set(sunX*(1-2*moon),Math.abs(sunY))
    uniforms.skyColor.value.set(.052+.017*day+.34*gold, .058+.061*day+.071*gold+.024*moon, .135+.076*moon-.053*gold)
    uniforms.glintColor.value.set(.054+.43*day+.49*gold+.046*moon, .073+.37*day+.11*gold+.092*moon, .117+.23*day-.073*gold+.172*moon)
    uniforms.foamColor.value.set(.81-.23*dusk+.13*gold,.95-.15*dusk-.117*gold,.91+.073*dusk-.19*gold)
    const tint=uniforms.skyColor.value.multiplyScalar(1-.73*cloud)
    tint.x+=.091*cloud+.41*e.flash
    tint.y+=.112*cloud+.49*e.flash
    tint.z+=.132*cloud+.62*e.flash
    uniforms.glintColor.value.multiplyScalar(1-.79*cloud+e.flash*1.8)
  }
  return {material,uniforms,update}
}

export function water(scene: T.Scene, stones: Stone[] = []) {
  const x = riverX(lip), base = level(impact), top = level(lip)
  const {material,uniforms,update}=waterPaint(x,impact)
  const surface = material(false), falling = material(true)
  const add = (geo:T.BufferGeometry, mat:T.Material, order:number) => {
    const mesh = new T.Mesh(geo,mat)
    mesh.receiveShadow = true
    mesh.renderOrder = order
    scene.add(mesh)
  }
  // Split into reaches so the camera can cull upstream and downstream.
  const knots = [-104,-94,-79,-65,-53,-37,lip,toe,-5,15,35,55,77,92,104]
  for (let i=1; i<knots.length; i++) {
    const a=knots[i-1], b=knots[i]
    const nearby = stones.filter(s => s.z+s.rz+2 > a && s.z-s.rz-2 < b)
    // Only the broad pool needs extra lateral samples. Keep shorelines
    // and boulder wakes legible without tessellating the entire riverbed.
    const columns = a===toe ? 48 : a>=-94 && b<=-53 ? 72 : 24
    add(grid(columns,Math.ceil((b-a)*5),(u,v) => {
      const z=a+(b-a)*v, y=level(z), lateral=(u*2-1)*(riverWidth(z)+.36), x=riverX(z)+lateral
      let dist=1.5
      for(const rock of nearby){
        const dx=(x-rock.x)/rock.rx, dz=(z-rock.z)/rock.rz
        // A narrow trailing wake stretches the rings downstream.
        const wake=dz>0 ? .76 : 1
        dist=min(dist,(sqrt(dx*dx+dz*dz*wake)-1)*min(rock.rx,rock.rz))
      }
      return [x,y,z,y-ground(x,z),-bank(x,z),dist,lateral]
    }),surface,-3)
  }
  const branch = material(false,true)
  for(const brook of brooks) {
    // The first short reach closes the spring bowl. Flow coordinates turn
    // with the brook. Sink the last few centimetres under the main sheet.
    const first=brook.start-brookWidth(brook.start,brook)-.4
    for(let a=first; a<brook.end; a+=18) {
      const b=min(a+18,brook.end)
      const nearby=stones.filter(s=>s.x+s.rx+2>a && s.x-s.rx-2<b && Math.abs(s.z-brook.z)<10)
      add(grid(16,Math.ceil((b-a)*4),(u,v)=>{
        const x=a+(b-a)*v, at=Math.max(brook.start,x)
        const width=brookWidth(at,brook)+.4
        const lateral=(u*2-1)*sqrt(Math.max(.01,width*width-(x-at)**2))
        const z=brookZ(at,brook)-lateral
        const y=waterLevel(x,z)-.042*smooth(0,1,x-riverX(z)+riverWidth(z)+.36)
        let dist=1.5
        for(const rock of nearby){
          const dx=(x-rock.x)/rock.rx, dz=(z-rock.z)/rock.rz
          dist=min(dist,(sqrt(dx*dx*(dx>0?.76:1)+dz*dz)-1)*min(rock.rx,rock.rz))
        }
        return [x,y,z,y-ground(x,z),-bank(x,z),dist,lateral]
      }),branch,-2)
    }
  }
  // Jets leave the lip together, then separate into tapered flumes. Project
  // the turbulent streams farther out than the quiet silvery filaments.
  const width = riverWidth(lip), jets:T.BufferGeometry[] = []
  for(const [c,w,reach] of [[-.74,.11,1.67],[-.46,.21,2.14],[-.18,.21,1.94],[.09,.27,2.38],[.42,.11,2.04],[.68,.18,1.79],[.88,.065,2.06]]){
    jets.push(grid(14,28,(u,v) => {
      const phase = c*22+u*3
      const lateral = c*(1+.15*v) + .055*sin(5*v+3*c) + (2*u-1)*w*(1-.2*v+.23*sin(v*5+c*7))
      return [x+width*lateral,top+.03-(top-base+.14)*v*v,
        lip+v*(reach+.14*sin(phase)+.04*cos(phase*4))+.16*sin(c*8.)*(1-v),v,u,0,0]
    }))
  }
  add(mergeGeometries(jets),falling,-2)
  const mist = spray(x,base,impact,uniforms)
  mist.renderOrder=-1
  scene.add(mist)
  return update
}

// Instanced camera-facing quads. A dense scatter of short ballistic droplets
// and a few much slower, diffusing puffs share the same emitter.
export function spray(x:number,y:number,z:number,uniforms:Record<string,T.IUniform>) {
  const mat = new T.ShaderMaterial({
    // Clone Three's fog bindings only. Keep the live water uniforms shared.
    uniforms: {...T.UniformsUtils.clone(T.UniformsLib.fog), ...uniforms},
    fog:true, transparent:true, depthWrite:false,
    vertexShader:/* glsl */`
      #include <fog_pars_vertex>
      uniform float seconds;
      uniform vec2 gust;
      uniform float runoff;
      varying vec2 corner;
      varying vec3 seed;
      void main(){
        float id = float(gl_InstanceID)+1.;
        float phase = fract(id*.618033);
        float haze = step(id,30.);
        float age = fract(phase+seconds*mix(1.48,.46,haze));
        float radius = mix(.017+.024*fract(id*.321),.35+age*.92,haze);
        vec3 p = vec3(3.83*(fract(id*.153)-.5),.08,.33*sin(id*19.));
        p.xz += gust*age*(.31+haze*.86);
        p.y += runoff*.072;
        p.x += age*(.46*sin(id*7.)+haze*.22);
        p.y += mix(age*(1.-age)*(1.3+phase*2.6),age*1.43,haze);
        p.z += age*(.54+.59*fract(id*.713));
        vec4 mvPosition = modelViewMatrix*vec4(p,1.);
        mvPosition.xy += position.xy*radius;
        corner = position.xy;
        seed = vec3(id,age,haze);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader:/* glsl */`
      #include <fog_pars_fragment>
      uniform float twilight;
      uniform sampler2D grain;
      uniform vec3 foamColor;
      uniform vec3 glintColor;
      varying vec2 corner;
      varying vec3 seed;
      void main(){
        float fleck = texture2D(grain,corner*.17+seed.x*.123+seed.y*.04).r;
        float opacity = (1.-smoothstep(.1,1.,length(corner)))*sin(3.14159*seed.y);
        opacity *= mix(.95,.22*fleck,seed.z);
        vec3 light = foamColor*mix(.91,.10,twilight)+.31*glintColor;
        gl_FragColor = vec4(light,opacity);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `
  })
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(2,2),mat,164)
  mesh.position.set(x,y,z)
  mesh.boundingSphere = new T.Sphere(new T.Vector3(),5)
  return mesh
}

// The crossing has its own depth and flow model but shares the painted grain,
// strip builder and rainfall with the home watershed.
export { brushField, grid as waterGrid, declarations as waterGLSL }
