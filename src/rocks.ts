import * as THREE from 'three'
import type {Environment} from './environment'

/** Axis-aligned footprint in metres. The top is y+h, the skirt goes below y. */
export type Rock = {x:number,y:number,z:number,rx:number,rz:number,h:number,wet?:boolean,seed:number}

function random(seed:number) {
  return () => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0
    return seed/4294967296
  }
}

// Small periodic fields. Each octave wraps before interpolation so the same
// grain can run across several blocks without a seam or an atlas boundary.
function patina() {
  const rng = random(5201), size = 256
  const data = new Uint8Array(size*size*4)
  for (let channel=0;channel<4;channel++) {
    const field = new Float32Array(size*size)
    let total = 0
    const base = [4,8,16,32][channel]
    for (let n=base; n<=size; n*=2) {
      const values = Float32Array.from({length:n*n},rng)
      const amp = Math.pow(base/n,.7)
      total += amp
      for (let i=0; i<field.length; i++) {
        const x = (i%size)*n/size, y = Math.floor(i/size)*n/size
        const a = Math.floor(x), b = Math.floor(y), c = (a+1)%n
        const row = b*n, next = (b+1)%n*n
        const u = x-a, v = y-b
        const low = values[row+a]*(1-u)+values[row+c]*u
        const high = values[next+a]*(1-u)+values[next+c]*u
        field[i] += (low*(1-v)+high*v)*amp
      }
    }
    for (let i=0; i<field.length; i++) data[4*i+channel] = field[i]*255/total
  }
  const tex = new THREE.DataTexture(data,size,size)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.minFilter = THREE.LinearMipMapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.generateMipmaps = tex.needsUpdate = true
  return tex
}

export function stone() {
  const grain = patina()
  const season = {value:new THREE.Vector4(0,0,0,0)}
  const ice = {value:0}
  const mat = new THREE.MeshLambertMaterial({vertexColors:true})
  mat.onBeforeCompile = shader => {
    shader.uniforms.patina = { value: grain }
    shader.uniforms.stoneSeason = season
    shader.uniforms.stoneIce = ice
    const varyings = 'varying vec3 vStone; varying vec4 vWeather;\n'
    shader.vertexShader = varyings + 'attribute vec4 weather;\n' +
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vStone = position;
        vWeather = weather;
      `)
    shader.fragmentShader = varyings + `
      uniform sampler2D patina;
      uniform vec4 stoneSeason; // snow, wetness, winter, spring
      uniform float stoneIce;
    ` +
      shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        // Two oblique projections keep the growth boundary continuous over
        // hard creases and across changes in the rock's direction.
        vec4 a = texture2D(patina, (vStone.xz + vStone.y*vec2(.78,.54))*.203);
        vec4 b = texture2D(patina, (vStone.zy + vStone.x*vec2(.62,-.47))*.32);
        float bedding = dot(vStone, vec3(.13,1.,.049)) + a.r*.18 + b.g*.045;
        vec4 strata = texture2D(patina, vec2(dot(vStone.xz,vec2(.085,-.12)),bedding*.75));
        float seams = smoothstep(.56,.73,strata.r);
        float grain = dot(a.bg+b.ba-1.,vec2(.28,.16));
        vec3 rock = diffuseColor.rgb * (.87 + .35*strata.g - .28*seams + grain);
        float damp = 1.-smoothstep(.08,.47,vWeather.z + .46*(b.r-.5) + .21*(a.g-.5));
        rock *= mix(vec3(1.),vec3(.42,.52,.6),damp*vWeather.y);
        float growth = dot(a,vec4(.52,.19,.13,.11))+dot(b,vec4(.18,.12,.12,.1))-.735;
        float lichen = smoothstep(.605,.72,b.a*.42+a.b*.58);
        rock = mix(rock,vec3(.46,.48,.31),lichen*.48);
        float coverage = smoothstep(.53,.64,growth + vWeather.x + .049*stoneSeason.w);
        vec3 moss = mix(vec3(.064,.107,.05),vec3(.32,.38,.11),
                        smoothstep(.30,.76,.61*a.g+.39*b.b));
        moss *= mix(vec3(1.),vec3(.77,1.09,.91),stoneSeason.w);
        moss = mix(moss,vec3(.155,.132,.095),.74*stoneSeason.z);
        // The wet edge freezes against the base of shoreline rocks first.
        float rind = stoneIce*damp*smoothstep(.45,.9,vWeather.y);
        vec3 surface = mix(rock,moss,coverage*.9);
        surface *= mix(vec3(1.),vec3(.60,.66,.74),stoneSeason.y);
        surface = mix(surface,vec3(.28,.43,.49),.72*rind);
        diffuseColor.rgb = surface*vWeather.w;
      `).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        // Project onto world up. Broken edges catch snow later than flat caps.
        float upward = dot(normal,viewMatrix[1].xyz);
        float shelf = upward + .55*growth + .16*(vWeather.w-.97);
        float powder = smoothstep(.0,.18,stoneSeason.x)
            * smoothstep(.93,1.16,shelf+.73*stoneSeason.x);
        vec3 drift = vec3(.81,.87,.93)*(.95+.55*grain+.09*upward);
        diffuseColor.rgb = mix(diffuseColor.rgb,drift,powder);
      `).replace('#include <opaque_fragment>',`
        // Keep the reflected sky and directional glints under the same
        // lighting and shadow terms as the stone. Snow and moss mute them.
        float glaze = max(rind,stoneSeason.y)*(1.-powder)*(1.-.78*coverage);
        float rim = 1.-clamp(normal.z,0.,1.);
        outgoingLight += reflectedLight.indirectDiffuse*glaze*vec3(.36,.58,.89)*(.32+rim*rim);
        #if NUM_DIR_LIGHTS > 0
          vec3 reflected = reflect(vec3(0.,0.,-1.),normal);
          float highlight = dot(reflected,directionalLights[0].direction) + .21*grain;
          outgoingLight += reflectedLight.directDiffuse*glaze*1.47*smoothstep(.79,.995,highlight);
        #endif
        #include <opaque_fragment>
      `)
  }
  function update(e:Environment) {
    season.value.set(e.snow,e.wetness,e.winter,e.spring)
    ice.value = e.ice
  }
  mat.userData.rock=true
  return {material:mat,update,grain}
}

type Ring = THREE.Vector2[]
type Layer = [number,number,number] // height, radius, cavity light
type Batch = {positions:number[],normals:number[],colors:number[],weather:number[],blocker:number[]}
const ringCenter = (ring:Ring) =>
  ring.reduce((v,p) => v.add(p),new THREE.Vector2()).divideScalar(ring.length)

// Score the largest ledges along a shared family of joints. The two sides
// open slightly as they weather, keeping the fracture legible even at noon.
function fracture(ring:Ring, angle:number, offset:number) {
  const axis = new THREE.Vector2(Math.cos(angle), Math.sin(angle))
  const cut = ringCenter(ring).dot(axis) + offset
  const halves:Ring[] = [[],[]]
  for (let i=0; i<ring.length; i++) {
    const p = ring[i], q = ring[(i+1)%ring.length]
    const u = p.dot(axis)-cut, v = q.dot(axis)-cut
    halves[u<0 ? 0 : 1].push(p)
    if (u*v<0) {
      const joint = p.clone().lerp(q,u/(u-v))
      halves[0].push(joint)
      halves[1].push(joint)
    }
  }
  return halves
}

// A formation can fit its local vertices to the slope before computing
// lighting normals. Free-standing boulders retain their original outline.
export function shape(rock:Rock, batch:Batch,fit?:(point:THREE.Vector3)=>void) {
  const {x,y,z,rx,rz,h,wet,seed} = rock
  const rng = random(seed ^ Math.imul(seed,7133471))
  const size = Math.max(rx,rz,h*.72)
  const small = size<.46, ledge = size>1.38
  const cliff = ledge && h>Math.max(rx,rz)*1.26
  const n = (small ? 6 : ledge ? 11 : 7) + Math.floor(rng()*(small ? 3 : 5))
  const offset = rng()*6.28
  // Cut back a corner along a fault plane and vary joint orientation.
  const fault = offset + 1.2
  const ring:Ring = []
  for(let i=0; i<n; i++) {
    const angle = offset + (i+.67*(rng()-.5))*Math.PI*2/n
    const radius = Math.min(.82+.18*rng(),.66 / Math.max(.1,Math.cos(angle-fault)))
    ring.push(new THREE.Vector2(Math.cos(angle),Math.sin(angle)).multiplyScalar(radius))
  }
  // Keep the contact footprint in the placement ellipse.
  const joint = (rng()<.5 ? -.4 : 1) + .68*rng() + (rng()<.5 ? Math.PI : 0)
  const split = cliff ? rng()<.23 : ledge || (!small && !wet && rng()<.25)
  const blocks = split ? fracture(ring,joint,.07+rng()*.28) : [ring]
  if (!cliff && size>2.8) blocks.push(...fracture(blocks.shift()!,joint+1.4+rng()*.55,.08))
  const base = new THREE.Color(0x66727a).lerp(new THREE.Color(0x988c7a),rng()*.85)
    .multiplyScalar((wet ? .72 : .93) + rng()*.3)
  const moss = rng()*.23 + (wet ? .045 : .13)

  for (const block of blocks) {
    if (block.length<3) continue
    const count = block.length, center = ringCenter(block)
    const colors = base.clone().multiplyScalar(.86+.21*rng())
    const rise = blocks.length === 1 || block === blocks[0] ? 1 : .52+rng()*.43
    const round = wet ? .27 : rng()*.22
    const crown = .71+rng()*.18-round*.84
    const layers:Layer[] = [[-.63,.91,.38],[.06,1.05,.77]]
    if (cliff) {
      // Eroded bedding planes divide the escarpment into ledges. Keep the
      // bevel width in metres to avoid tapered, spire-like cliff faces.
      const beds = 1 + Math.floor(h*(.22+.44*rng()))
      for (let i=1; i<beds; i++) {
        const line = (i + .63*(rng()-.5))/beds
        const inset = (.04+rng()*.095)/h
        layers.push([line-inset,.94+.12*rng(),.97],[line,.8+rng()*.14,.65],
                    [line+inset,.98+.15*rng(),.91])
      }
      layers.push([1-.31/h,1.01,.99],[1,.83,1.07])
    } else {
      if (ledge && rng() < .66) {
        const line = .17 + rng()*(crown-.32)
        layers.push([line,.91,.93],[line+.045,.86,.58],[line+.085,1,.97])
      }
      if (!small) layers.push([crown,.77+.21*rng(),.98])
      layers.push([1,small ? .23+.43*rng() : .58+.19*rng()-round,1.07])
    }
    const points:THREE.Vector3[] = []
    const normals:THREE.Vector3[] = []
    const faces:{indices:number[],normal:THREE.Vector3}[] = []
    const cavity:number[] = []
    const slope = cliff ? (.085+.22*rng())*rx/h : -.18+rng()*.46
    const pitch = cliff ? (.26*rng()-.09)*rz/h : -.21+rng()*.47
    const lean = new THREE.Vector2(rng()-.5,rng()-.5).multiplyScalar(split ? .078 : ledge ? .23 : .49)
    const chips = block.map(()=>rng()*(cliff ? .04 : .11))
    for (const [height,width,ao] of layers) {
      for (let i=0;i<count;i++) {
        const p = block[i]
        const radius = width*(.96+.06*rng()) - (height===1 ? chips[i] : 0)
        const local = center.clone().lerp(p,radius)
          .addScaledVector(lean,Math.max(0,height))
        local.clampLength(0,1)
        const roughness = cliff ? .15/h : height>crown ? .09 : .031
        const elevation = height - slope*local.x - pitch*local.y + (rng()-.5)*roughness
        points.push(new THREE.Vector3(local.x*rx, elevation, local.y*rz))
        cavity.push(ao)
      }
    }
    const top = Math.max(...points.map(p=>p.y))
    const scale = rise*h/top
    for (const p of points) {
      p.y *= p.y < 0 ? h : scale
      fit?.(p)
      normals.push(new THREE.Vector3())
    }
    const face = (i:number,j:number,k:number) => {
      const normal = new THREE.Vector3().subVectors(points[j],points[i])
        .cross(new THREE.Vector3().subVectors(points[k],points[i])).normalize()
      faces.push({indices:[i,j,k],normal})
      for (const v of [i,j,k]) normals[v].add(normal)
    }
    const last = (layers.length-1)*count
    for (let row=0;row<last;row+=count) {
      for (let i=0;i<count;i++) {
        const left = row+i, right = row+(i+1)%count
        face(left,left+count,right)
        face(right,left+count,right+count)
      }
    }
    for (let i=1;i<count-1;i++) face(last,last+i+1,last+i)
    for (const n of normals) n.normalize()
    const normal = new THREE.Vector3()
    for (const triangle of faces) {
      for (const i of triangle.indices) {
        const p = points[i], smooth = normals[i]
        normal.copy(triangle.normal).lerp(smooth, wet ? .72 : .43).normalize()
        batch.positions.push(x+p.x,y+p.y,z+p.z)
        batch.normals.push(normal.x,normal.y,normal.z)
        batch.colors.push(colors.r,colors.g,colors.b)
        const growth = moss+.34*smooth.y + .063*smooth.x + .089*p.y/h
        batch.blocker.push(h>1.35&&Math.min(rx,rz)>.48?1:0)
        batch.weather.push(growth, wet ? 1 : .32,p.y/h,cavity[i])
      }
    }
  }
}

/** Rock bodies share a single material. Split batches preserve frustum culling. */
export function rocks(scene:THREE.Object3D,placements:Rock[]) {
  const build=rockGroups(scene,placements)
  for(;;){
    const step=build.next()
    if(step.done)return step.value
  }
}

export function* rockGroups(scene:THREE.Object3D,placements:Rock[]) {
  const {material,update} = stone()
  const batches = new Map<string,Rock[]>()
  for (const p of placements) {
    const key = Math.floor(p.x/14)+','+Math.floor(p.z/14)
    if (!batches.has(key)) batches.set(key,[])
    batches.get(key)!.push(p)
  }
  let done=0
  for (const group of batches.values()) {
    yield done++/batches.size
    const batch:Batch = {positions:[],normals:[],colors:[],weather:[],blocker:[]}
    for (const p of group) shape(p,batch)
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(batch.positions,3))
    geometry.setAttribute('normal',new THREE.Float32BufferAttribute(batch.normals,3))
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(batch.colors,3))
    geometry.setAttribute('blocker',new THREE.Uint8BufferAttribute(batch.blocker,1))
    geometry.setAttribute('weather',new THREE.Float32BufferAttribute(batch.weather,4))
    const mesh = new THREE.Mesh(geometry,material)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.name = 'Jointed bedrock'
    scene.add(mesh)
  }
  return update
}
