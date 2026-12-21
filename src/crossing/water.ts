import * as T from 'three'
import { Joinery,bridge } from '../cabin'
import type { Environment } from '../environment'
import { rng } from '../land'
import { rocks,type Rock } from '../rocks'
import { brushField,waterGLSL,waterGrid } from '../water'
import { bank,bridgeZ,deck,flats,floodsAt,fordZ,ground,halfWidth,lake,logZ,narrowsZ,riverX,span,waterY } from './land'
import { lodge } from './southern'

const {min,max,abs,hypot}=Math
type Obstacle={x:number,z:number,rx:number,rz:number,top:number}

// Both posts are scored at the same height. The upper edge of the red ochre
// band is the last thing to slip beneath the water when the ford closes.
function gauges(scene:T.Scene,obstacles:Obstacle[],crossing:number){
  const group=new T.Group(),wood=new Joinery(),mark=waterY(floodsAt)
  for(const side of [-1,1]){
    const x=2.50*side,z=crossing-1.38,top=1.19+side*.075
    const band=(lo:number,hi:number,d:number,color:number)=>{
      wood.beam([x,lo,z],[x,hi,z],d,d,color,7,.1,color,.05)
    }
    band(ground(x,z)-.32,mark-.21,.292,0x4e3729)
    band(mark-.21,top,.29,0x866042)
    band(mark-.19,mark+.028,.327,0x42291e)
    band(mark-.155,mark,.36,0xe44d22)
    for(const h of [mark-.36,mark+.145,mark+.268])
      band(h,h+.046,.31,0xeac084)
    for(let i=0;i<3;i++)
      band(top-.24+i*.044,top-.198+i*.044,.326,0xbb9054)
    wood.beam([x,top-.08,z],[x+.012*side,top+.023,z+.015],.286,.288,0x785437,7,.14,0xd8ae70,.18)
    obstacles.push({x,z,rx:.16,rz:.16,top})
  }
  group.name='Ford gauges'
  wood.add(group)
  scene.add(group)
}

// Leave the footpath through the middle of the gravel bar clear. Some stones
// emerge only at low water. Others remain exposed, breaking the current.
function shoals(scene:T.Scene,obstacles:Obstacle[]){
  const random=rng(1683),beds:Rock[]=[]
  function stone(x:number,z:number,r:number,height:number){
    const y=ground(x,z)-.03,rx=r*(.7+random()*.42),rz=r*(.82+random()*.56)
    const h=max(.065,height-y)
    beds.push({x,y,z,rx,rz,h,wet:true,seed:Math.floor(random()*65535)})
    if(r>.265)obstacles.push({x,z,rx,rz,top:y+h})
  }
  function sill(crossing:number){
    for(const sign of [-1,1]){
      for(let i=0;i<11;i++){
        const x=i*.57-2.85+random()*.19
        const z=crossing+sign*(.93+random()*.39)
        const r=.125+random()*.195
        stone(x,z,r,waterY(.03+random()*.31))
      }
      for(let i=0;i<22;i++){
        const x=random()*6.3-3.15,z=crossing+sign*random()*.9
        stone(x,z,.06+random()*.12,waterY(0)-.055+random()*.056)
      }
    }
  }
  sill(fordZ)
  for(let i=0;i<40;i++){
    const z=-46+random()*79
    if(abs(z-fordZ)<2.5||abs(z-bridgeZ)<2.1)continue
    const side=random()>.5?1:-1
    const x=riverX(z)+side*(.21+.55*random())*halfWidth(z)
    const size=.32+random()*.58
    stone(x,z,size,waterY(.24+random()*.97))
    for(let j=1;j<5;j++){
      const u=x+side*(random()-.5)*size*1.8,v=z+size*j*.56
      if(bank(u,v)<-.31&&abs(v-fordZ)>1.9)stone(u,v,size*(.16+random()*.37),waterY(random()*.74))
    }
  }
  sill(narrowsZ)
  // Broken reefs reach into Long Lake from opposite banks. The flattened
  // bars below the landing all but disappear in a spring spate. Keep both
  // fishing pools open and even the largest block inside the waterline.
  for(const [side,z0,size,count] of [
    [-1,-106,.76,3],[1,-100,.9,3],[1,-89,1.3,4],[-1,-82,.92,4],
    [-1,-75,1.83,9],[1,-71,1.58,6],[-1,-56,1.26,4],[1,-51,1.42,4],
    [1,36,.62,6],[1,42,.41,4],[1,57,.48,4],[-1,66,.73,5],
    [1,logZ-4,.94,4],[-1,logZ+5,1.15,4],[1,94,1.23,4],[-1,104,.85,4]
  ]){
    const reach=.27+.32*random()
    for(let i=0;i<count;i++){
      const z=z0+size*((random()-.5)*2.26+.12*i)
      const r=size*(i===0?1:.19+.69*random())
      const x=riverX(z)+side*(halfWidth(z)-1.32*r-size*(reach*i+random()*.39))
      const crown=r*(.46+.49*random())*(1-.59*flats(z))
      stone(x,z,r,crown)
    }
  }
  return rocks(scene,beds)
}

const vertex=/* glsl */`
  #include <begin_vertex>
  f=field;
  f.x=surfaceY-field.x;
  f.z+=smoothstep(.015,.23,surfaceY-shore.x);
  basin=shore.yz;
  float wave=sin(position.x*1.8+position.z*3.6-discharge*3.9);
  // Long fetch across the lake. Through the reeds even a gust dies down.
  float swell=sin(position.x*.6+position.z*.83-seconds*1.21)*(.29+roughnessWind);
  wave=mix(wave,swell,basin.x)*(1.-.72*basin.y);
  // Keep the reading on the posts steady right at the closure threshold.
  wave*=smoothstep(.17,.54,f.z);
  transformed.y=surfaceY+(.012+.031*runoff)*wave*smoothstep(.02,.28,f.x)*(1.-.52*freeze);
  pos=transformed;
`

const fragment=/* glsl */`
  vec2 p=pos.xz;
  float slack=basin.x+basin.y;
  float bar=p.y-(p.y<(ford+narrows)*.5?narrows:ford);
  float shift=brush(.13*(p+vec2(.04*seconds,-.46*discharge)-windDrift))-.5;
  // The flow follows the bend of the channel while the sky stays in view space.
  vec2 flow=vec2(f.w+.43*shift,p.y-discharge);
  float streak=brush(flow*vec2(.31,.058));
  float wash=brush(flow*.19+.1*shift);
  vec2 horizon=vec2(p.x-.45*p.y,p.y+.45*p.x);
  vec2 chop=horizon+vec2(0.,shift*(.27+.4*roughnessWind)-seconds*.17)-windDrift;
  float wave=brush(chop*vec2(.14,.79)+vec2(-.019*seconds,0.));
  float reverseWave=brush(horizon*vec2(.18,.56)+vec2(0.,seconds*.085));
  // Blend samples rather than varying the phase of the current by
  // position. This avoids stretching after hours in the same watershed.
  streak=mix(streak,reverseWave,slack);
  wash=mix(wash,wave*.63+reverseWave*.37,slack);
  float depth=smoothstep(0.,.95,max(0.,f.x)*(1.+.3*shift));
  vec3 color=mix(vec3(.133,.404,.347),vec3(.023,.255,.256),smoothstep(0.,.56,depth));
  color=mix(color,vec3(.015,.134,.196),smoothstep(.41,1.,depth));
  // Blue water over deep stone, tea-coloured edges over the sedge beds.
  color=mix(color,vec3(.014,.109,.197),basin.x*depth);
  color=mix(color,mix(vec3(.164,.213,.087),vec3(.047,.117,.089),depth),basin.y);
  color*=.83+.34*streak+.41*shift;
  color=mix(color,vec3(.079,.147,.166),overcast*.26+runoff*.12);
  float sky=smoothstep(.37,.76,wave*.38+wash*.42+reverseWave*.2);
  float openWater=smoothstep(.35,6.5,f.y+shift*.95);
  sky*=1.+basin.x*(.76*openWater-.22)-.43*basin.y;
  color+=skyColor*sky*(.77+.23*depth);
  float facet=mix(reverseWave,wave,.56+.23*lightArc.x);
  float flash=smoothstep(.62+.038*lightArc.y,.755,facet)*(1.-.83*overcast);
  // The rocks cast short broken wakes. Ripples grow into whitewater on the
  // lee side of the shallow shelf as the current rises.
  float curl=f.z+.21*shift+.09*(reverseWave-.5);
  float eddy=(1.-smoothstep(.0,.53,curl))*smoothstep(.25,.82,wash);
  float ripple=smoothstep(.62,1.,sin(curl*25.-discharge*3.9))*eddy*smoothstep(.21,.59,wave);
  float rim=1.-smoothstep(.005,.084,min(f.x,curl)+.16*shift);
  float foam=ripple+eddy*.19+rim*smoothstep(.33,.73,wave)*.66;
  float shoal=1.-smoothstep(.13,1.37,abs(bar-1.17+shift*.96));
  float spray=smoothstep(.46,.72,wash*.45+wave*.34+streak*.21);
  foam+=shoal*(.05+1.09*runoff)*spray;
  foam+=smoothstep(.64,.75,streak)*smoothstep(.48,.71,wash)*(.26+.68*runoff);
  foam*=1.-slack*.71;
  float wake=length((p-steps)*vec2(1.,.88));
  foam+=wading*(1.-smoothstep(.13,.62,wake))*(.32+.28*sin(27.*wake-8.*seconds));
  if(rainfall>.01)foam=max(foam,.73*rainRings(p));
  foam=clamp(foam,0.,1.);
  color=mix(color,foamColor,max(foam,.77*flash));
  float alpha=min(.992,.33+.67*smoothstep(.0,.52,f.x)+foam+flash);
  if(freeze>.001){
    // Leave the fast channel at the crossing open even in a cold winter.
    float inshore=max(0.,f.y)/max(.1,abs(f.w)+f.y);
    float grainIce=brush(p*.27);
    float shallows=1.-smoothstep(1.37,3.12,abs(bar));
    float boundary=clamp(.09+inshore*(1.08-.31*slack)+(.5-grainIce)*.33+shallows*.96,.05,1.1);
    float ice=smoothstep(boundary,boundary+.07,freeze);
    vec3 crust=mix(vec3(.132,.332,.385),vec3(.5,.689,.721),grainIce);
    crust+=.13*(1.-smoothstep(.003,.015,abs(grainIce-.53)));
    crust=mix(crust,vec3(.784,.853,.911),smoothstep(.28,.82,snowpack+.3-grainIce));
    color=mix(color,crust,ice);
    flash*=1.-ice;
    sky*=1.-ice;
    alpha=mix(alpha,.995,ice);
  }
  diffuseColor=vec4(color,alpha);
  totalEmissiveRadiance+=color*mix(.06,.018,twilight)+glintColor*flash+skyColor*sky*(.055+.095*twilight);
`

const channel=waterGLSL+/* glsl */`
  uniform float surfaceY,ford,narrows,wading;
  uniform vec2 steps;
  varying vec2 basin;
`

// Store the shore and wake fields on a fixed strip. Water level, opacity,
// exposed stone crowns and stream speed then change without rebuilding meshes.
function* reaches(scene:T.Scene,obstacles:Obstacle[],material:T.Material){
  for(let a=-161;a<150;a+=12){
    yield .28+.72*(a+161)/312
    const nearby=obstacles.filter(o=>o.z>=a-6&&o.z<=a+18)
    const shore:number[]=[]
    const geometry=waterGrid(48,64,(u,v)=>{
      // Concentrate vertices near the two banks as the lake widens. Leave
      // the same number on each row to avoid cracks at the ends of tiles.
      const z=a+12*v,w=halfWidth(z)+.45,q=u*2-1
      const lateral=q*w+q*(1-q*q)*max(0,w-6.5)*.5,x=riverX(z)+lateral
      let wake=1.5,top=1
      for(const o of nearby){
        const dx=(x-o.x)/o.rx,dz=(z-o.z)/o.rz
        const dist=(hypot(dx,dz*(dz>0?.61:1))-.71)*min(o.rx,o.rz)
        if(dist<wake){wake=dist;top=o.top}
      }
      shore.push(top,lake(z),flats(z))
      return [x,0,z,ground(x,z),-bank(x,z),wake,lateral]
    })
    geometry.setAttribute('shore',new T.Float32BufferAttribute(shore,3))
    const sheet=new T.Mesh(geometry,material)
    sheet.receiveShadow=true
    sheet.renderOrder=-3
    scene.add(sheet)
  }
}

export function* crossingWater(scene:T.Scene){
  const obstacles:Obstacle[]=[{...lodge,rx:2.81,rz:3.19,top:2.1}]
  gauges(scene,obstacles,fordZ)
  gauges(scene,obstacles,narrowsZ)
  const stone=shoals(scene,obstacles)
  yield .18
  const road=bridge(span,2.47)
  road.position.set(0,deck,bridgeZ)
  scene.add(road)
  const n=Math.ceil(span/2.34)
  for(let i=0;i<=n;i++){
    const x=-span/2+.13+i*(span-.26)/n
    for(const side of [-1,1])
      obstacles.push({x,z:bridgeZ+side*1.16,top:deck,rx:.12,rz:.12})
  }
  const u={
    grain:{value:brushField()},seconds:{value:0},twilight:{value:0},ford:{value:fordZ},narrows:{value:narrowsZ},
    surfaceY:{value:0},runoff:{value:0},freeze:{value:0},snowpack:{value:0},rainfall:{value:0},
    discharge:{value:0},roughnessWind:{value:0},overcast:{value:0},wading:{value:0},
    steps:{value:new T.Vector2()},windDrift:{value:new T.Vector2()},lightArc:{value:new T.Vector2()},
    skyColor:{value:new T.Vector3()},glintColor:{value:new T.Vector3()},foamColor:{value:new T.Vector3()}
  }
  const material=new T.MeshLambertMaterial({transparent:true,depthWrite:true})
  material.customProgramCacheKey=()=>'high-water'
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,u)
    s.vertexShader=channel+'attribute vec4 field; attribute vec3 shore;\n'+s.vertexShader.replace('#include <begin_vertex>',vertex)
    s.fragmentShader=channel+s.fragmentShader.replace('#include <color_fragment>',fragment)
  }
  yield* reaches(scene,obstacles,material)
  let last=0,wake=0
  return (t:number,e:Environment,level:number,player:T.Vector3)=>{
    const dt=max(0,min(.25,t-last))
    last=t
    stone(e)
    const {daylight:day,golden:gold,dusk,moon,wind}=e
    const cloud=min(1,e.cloud+.25*e.fog)
    u.seconds.value=t;u.twilight.value=dusk
    u.surfaceY.value=waterY(level)
    u.runoff.value=level
    u.freeze.value=e.ice
    u.snowpack.value=e.snow
    u.rainfall.value=e.rain
    u.roughnessWind.value=wind
    u.overcast.value=cloud
    u.windDrift.value.x+=e.windX*dt*.52
    u.windDrift.value.y+=e.windZ*dt*.52
    u.discharge.value+=dt*(.54+level*1.99)
    const prev=u.steps.value
    if(hypot(prev.x-player.x,prev.y-player.z)>.007)wake=1
    else wake=max(0,wake-1.6*dt)
    prev.set(player.x,player.z)
    u.wading.value=player.y<u.surfaceY.value?wake:0
    u.lightArc.value.set(e.sunX*(1-2*moon),abs(e.sunY))
    u.skyColor.value.set(.052+.017*day+.34*gold,.058+.061*day+.071*gold+.024*moon,.135+.076*moon-.053*gold)
      .multiplyScalar(1-.73*cloud).addScalar(.105*cloud+.45*e.flash)
    u.glintColor.value.set(.054+.43*day+.49*gold+.046*moon,.073+.37*day+.11*gold+.092*moon,.117+.23*day-.073*gold+.172*moon)
      .multiplyScalar(1-.79*cloud+e.flash*1.8)
    u.foamColor.value.set(.81-.23*dusk+.13*gold,.95-.15*dusk-.117*gold,.91+.073*dusk-.19*gold)
  }
}
