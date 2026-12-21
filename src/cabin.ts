import * as T from 'three'
import type {Environment} from './environment'
import type {Fire} from './survival/sim'

type V = [number, number, number]
const vec = (a: V) => new T.Vector3(...a)
const tau = Math.PI * 2
const bark = 0x654331, heart = 0xbc8657, iron = 0x363536, stone = 0x897969
const up = new T.Vector3(0,1,0)


// Brush-strokes run along the grain. Timber UVs are scaled in metres so short shakes
// and long wall logs have a similar grain width. The tint is supplied per beam.
let timberMap: T.DataTexture | undefined
function grain() {
  if(timberMap) return timberMap
  const size=192, data=new Uint8Array(size*size*4)
  for(let i=0;i<size*size;i++){
    const x=(i%size)*tau/size, y=Math.floor(i/size)*tau/size
    const t=y+.062*Math.sin(x+3*y)+.011*Math.sin(3*x-7*y)
    const cut=Math.sin(17*t+x)+.66*Math.sin(25*t-x)+.84*Math.sin(42*t+3*x)
    const v=214+12*Math.sin(4*t+x)+10*cut+(cut>1.3 ? 11 : 0)-(cut< -1.55 ? 49:0)
    data.set([Math.min(v,255),Math.min(v,255),Math.min(v,255),255],i*4)
  }
  const map=new T.DataTexture(data,size,size)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=true
  timberMap=map
  return map
}

// The fixed joinery, deck and loose bundles share the same weather uniforms.
// Keep the masks in model space so they stay registered to the carpentry.
const precipitation={value:new T.Vector2()}
export function timberWeather(e:Environment){
  precipitation.value.set(e.snow,e.wetness)
}
type Exposure='house'|'open'|'deck'|'bundle'|'bench'|'warm'
const masks:Record<Exposure,string>={
  open:'',
  warm:'catchment=0.; wet*=.19;',
  bench:`
    catchment*=.38+.57*smoothstep(.08,.91,abs(q.x));
    catchment*=.5+.5*smoothstep(-.22,.14,q.z);
  `,
  deck:`
    float edge=abs(q.z+.065*sin(2.4*q.x));
    float pressed=1.-smoothstep(.24,.93,edge);
    catchment*=1.-.54*pressed*(1.-smoothstep(.02,.16,q.y));
    if(q.y<-.02) catchment*=.24;
  `,
  bundle:`
    float cord=1.-smoothstep(.042,.068,abs(abs(q.x)-.31));
    catchment*=.76*(1.-cord)*smoothstep(.13,.37,q.y);
  `,
  house:`
    float roof=step(5.34-.735*abs(q.x),q.y);
    float sheltered=(1.-roof)*(1.-smoothstep(0.,.29,max(abs(q.x)-3.39,abs(q.z)-2.84)));
    float hot=1.-smoothstep(.54,1.08,max(abs(q.x-2.),abs(q.z+1.18)));
    catchment*=(1.-sheltered)*(1.-hot*roof);
    catchment*=mix(1.,.42,roof);
    if(q.z>2.9 && q.y<.6) catchment*=.35+.65*smoothstep(.45,1.23,abs(q.x+.2));
    wet*=1.-.88*sheltered;
  `
}

function finishTimber(mat:T.MeshLambertMaterial,exposure:Exposure){
  mat.customProgramCacheKey=()=> 'joinery-'+exposure
  mat.onBeforeCompile=shader=>{
    shader.uniforms.precipitation=precipitation
    shader.vertexShader='varying vec4 woodSurface;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      woodSurface=vec4(position,normal.y);
    `)
    shader.fragmentShader='varying vec4 woodSurface; uniform vec2 precipitation;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 q=woodSurface.xyz;
        float catchment=smoothstep(.22,.85,woodSurface.w);
        float wet=precipitation.y*(.28+.72*catchment);
        ${masks[exposure]}
        float coverage=0.;
        if(precipitation.x>0. && catchment>0.){
          vec2 p=q.xz+q.y*vec2(.31,-.25);
          float speckle=texture2D(map,p*.23).r-.83;
          float depth=precipitation.x*catchment+.085*sin(8.*p.x+5.*p.y)
            +.075*cos(17.*p.y-4.*p.x)+speckle*.63;
          coverage=smoothstep(.12,.66,depth)*smoothstep(0.,.22,precipitation.x*catchment);
        }
        wet*=1.-coverage;
        diffuseColor.rgb*=mix(vec3(1.),vec3(.54,.61,.67),wet);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.843,.93),coverage);
      `)
      .replace('#include <opaque_fragment>',`
        // Cool reflected sky catches the wet planes at shallow viewing angles.
        float sheen=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        outgoingLight+=wet*(.08+.27*sheen*sheen)*reflectedLight.indirectDiffuse.b*vec3(.6,.84,1.);
        #include <opaque_fragment>
      `)
  }
}

// Batch each static construction, including the orientation and wear of individual timbers.
export class Joinery {
  seed = 3428
  p: number[] = []
  c: number[] = []
  uv: number[] = []
  r() { this.seed = Math.imul(this.seed, 16807) >>> 0; return this.seed / 4294967296 }
  face(a:T.Vector3,b:T.Vector3,c:T.Vector3,d:T.Vector3,color:T.Color, wood=false) {
    const corners=c===d ? [a,b,c] : [a,b,c,a,c,d]
    if(wood) {
      const x=this.p.length*.0113%1, y=this.p.length*.00817%1
      const u=x+a.distanceTo(d)*.58, v=y+a.distanceTo(b)*1.55
      this.uv.push(x,y,x,v,u,v,x,y,u,v,u,y)
    } else for(let i=0;i<corners.length;i++) this.uv.push(0,0)
    for (const v of corners) {
      this.p.push(v.x,v.y,v.z)
      this.c.push(color.r,color.g,color.b)
    }
  }
  // Local y follows the length. Walls, handrails and logs all use these hewn sections.
  beam(a:V,b:V,w:number,h:number,color:number, sides=4, roll=0, ends=color, rough=0.03) {
    const v=vec(b).sub(vec(a)).normalize()
    const u=(Math.abs(v.y)>.999 ? new T.Vector3(1,0,0) : up.clone().cross(v).normalize()).applyAxisAngle(v,roll)
    const t=v.clone().cross(u)
    const col = new T.Color(color).multiplyScalar(.8+.36*this.r())
    const ring=(p:V)=>Array.from({length:sides},(_,i)=>{
      const theta = (i+.5)*tau/sides, mod=(1+rough*(this.r()-.5))*(sides===4 ? .70711 : .5)
      return vec(p).addScaledVector(u,Math.cos(theta)*w*mod).addScaledVector(t,Math.sin(theta)*h*mod)
    })
    const base=ring(a), tip=ring(b)
    const endcol=color===ends ? col : new T.Color(ends).multiplyScalar(.82+.36*this.r())
    for(let i=0;i<sides;i++) {
      const j=(i+1)%sides
      this.face(base[i],base[j],tip[j],tip[i],col.clone().multiplyScalar(1-.12*this.r()),true)
      if(i>0&&j>0){
        this.face(base[0],base[j],base[i],base[i],endcol)
        this.face(tip[0],tip[i],tip[j],tip[j],endcol)
      }
    }
  }
  rock(x:number,y:number,z:number,w:number,h:number,d:number, color=stone) {
    const c=new T.Color(color).multiplyScalar(.66+.64*this.r())
    let ring:T.Vector3[]=[]
    for(const level of [-.5,.2,.5]) {
      const radius=level===.5 ? .43 : .57
      const next=Array.from({length:8},(_,i)=>{
        const theta=(i+.5)*tau/8
        const notch=radius*(.91+.18*this.r())
        return new T.Vector3(x+w*notch*Math.cos(theta), y+h*(level+.12*(this.r()-.5)),z+d*notch*Math.sin(theta))
      })
      if(ring.length)for(let i=0;i<8;i++){
        const j=(i+1)%8
        this.face(ring[j],ring[i],next[i],next[j],c.clone().multiplyScalar(level===.5 ? .98 : .77))
      }
      ring=next
    }
    for(let i=1;i<7;i++)this.face(ring[0],ring[i+1],ring[i],ring[i],c)
  }
  add(parent:T.Group, unlit=false, exposure:Exposure='open') {
    const g=new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.c,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.computeVertexNormals()
    const mat=unlit ? new T.MeshBasicMaterial({vertexColors:true}) : new T.MeshLambertMaterial({vertexColors:true,map:grain(),color:new T.Color(1.18,1.18,1.18)})
    if(mat instanceof T.MeshLambertMaterial)finishTimber(mat,exposure)
    const mesh=new T.Mesh(g,mat)
    mesh.receiveShadow=mesh.castShadow=!unlit
    parent.add(mesh)
    return mesh
  }
}

// Hang the bent ash frames on a pair of wall pegs. The tips turn away
// from the wall and the rawhide web stretches between the curved rails.
function snowshoes(m:Joinery) {
  for(const side of [-1,1]){
    const x=2.77+side*.162
    const top=2.52+side*.076
    m.beam([x,top-.04,2.4],[x,top-.04,2.664],.052,.054,bark,6,0,heart)
    const rail=(d:number,t:number):V=>{
      const width=.157*Math.sin(.5*Math.PI*Math.min(1,t*1.77))**1.85*Math.sqrt(1-Math.pow(t,8))
      return [x+d*width+side*(1-t)*.053,top-1.49*(1-t),2.544+.095*t**10]
    }
    for(const d of [-1,1]){
      for(let i=0;i<12;i++)
        m.beam(rail(d,i/12),rail(d,(i+1)/12),.034,.038,0xe2ac69,5)
      for(let i=0;i<7;i++)
        m.beam(rail(d,.26+i*.088),rail(-d,.388+i*.088),.013,.013,0xd19855)
    }
    for(const t of [.12,.45,.73])m.beam(rail(-1,t),rail(1,t),.036,.042,t===.12?0x804023:0xc18046)
    m.beam(rail(-1,.61),[x,top-.61,2.64],.042,.073,0x69381c)
    m.beam([x,top-.61,2.64],rail(1,.61),.042,.073,0x69381c)
  }
}

// Staved pail, two dark hoops and a bent bail against the porch jamb.
function pail(m:Joinery,x:number,y:number,z:number){
  const point=(t:number,r:number,h:number):V=>[x+Math.cos(t)*r,y+h,z+Math.sin(t)*r]
  m.beam([x,y,z],[x,y+.06,z],.34,.34,0x493021,12)
  for(let i=0;i<12;i++){
    const a=i*tau/12,b=(i+1)*tau/12
    m.beam(point(a,.166,0),point(a,.204,.418+.013*m.r()),.096,.027,0xb27a45,4,0,heart)
    for(const h of [.082,.341]){
      const r=.19+h*.093
      m.beam(point(a,r,h),point(b,r,h),.019,.047,iron)
    }
    const grip=(t:number):V=>[x+.228*Math.cos(t),y+.363+.24*Math.sin(t),z-.045*Math.sin(t)]
    m.beam(grip(a*.5),grip(b*.5),.02,.02,iron)
  }
}

function house(parent:T.Group,survival:boolean) {
  const m=new Joinery(), lights=new Joinery(), growth=new Joinery()
  const pole=(x:number,y:number,z:number,top:number,w:number,c=bark)=>m.beam([x,y,z],[x,top,z],w,w,c)
  const bar=(x:number,y:number,z:number,width:number,h:number,c=bark)=>m.beam([x-width/2,y,z],[x+width/2,y,z],h,h,c)
  for(const s of [-1,1]){
    for(let i=0;i<10;i++) m.rock(-2.79+i*.62,.13,2.29*s,.81,.44,.53)
    for(let i=0;i<8;i++) m.rock(3*s,.13,-2.08+i*.59,.55,.42,.72)
    for(let i=0;i<12;i++){
      const y=.44+i*.225
      const e=3.22+.13*m.r(), f=2.5+.13*m.r()
      m.beam([-e,y,2.3*s],[e,y,2.3*s],.3,.263,0x885236,9,0,heart,.065)
      m.beam([3*s,y+.106,-f],[3*s,y+.106,f],.3,.27,0x7c4930,9,0,heart,.06)
    }
    // Vertical siding on the gable with a king post and angled braces.
    for(let i=-12;i<=12;i++){
      const x=i*.244
      pole(x,3,2.3*s,5.33-Math.abs(x)*.737,.247,0x925c3d)
    }
    bar(0,3,2.49*s,6.53,.18,0x4f3024)
    pole(0,3,2.48*s,5.27,.21)
    for(const side of [-1,1]){
      m.beam([0,3,2.48*s],[side*1.72,4,2.48*s],.16,.16,bark)
      m.beam([0,5.36,2.84*s],[side*3.54,2.76,2.84*s],.2,.21,0x533425)
    }
    for(let i=0;i<8;i++){
      const z=i*.77-2.68
      m.beam([0,5.3,z],[s*3.51,2.72,z],.18,.19,bark)
    }
    // Overlapping split cedar shakes, irregular but laid in courses. Moss gathers at the eaves.
    const slope=(x:number)=>5.46-x*.735
    m.beam([0,5.4,0],[s*3.55,2.79,0],5.9,.13,0x452c24)
    for(let i=0;i<12;i++){
      const x=i*.293
      for(let j=0;j<18;j++){
        const z=-2.8+j*.33+(.06*(i%2))
        const end=x+.37+.095*m.r()
        const moss=(.49*Math.sin(z*4+x*3)+.3*Math.sin(z*7-x*2)+m.r()>.98&&i>=7)
        const c=moss?0x6c5538:[0x7a4a38,0x754733,0x694232,0x83503b,0x70432f][Math.floor(m.r()*5)]
        m.beam([s*x,slope(x),z],[s*end,slope(end)+.076,z+.014*(m.r()-.5)],.324,.083,c,4,.06*(m.r()-.5))
        if(moss){
          // Feather the edges of each patch into the lower shake. Keep a few gaps
          // open between clumps of moss, even in the densest part of the patch.
          for(let tuft=0;tuft<11;tuft++) {
            const dx=.32+(growth.r()-.5)*.25
            const d=z+(growth.r()-.5)*.305
            const w=.04+.133*growth.r()
            const pt=(a:number,b:number)=> new T.Vector3(
              s*(x+a),slope(x+a)+.078+.171*a+.012*growth.r(),d+b)
            const tint=new T.Color(growth.r()<.28 ? 0x99a447 : 0x717e3d).multiplyScalar(.55+.51*growth.r())
            growth.face(pt(dx-w*.46,0),pt(dx,s*w*.56),pt(dx+w*.51,-s*w*.28),pt(dx-w*.27,-s*w*.61),tint)
          }
        }
        if(m.r()>.46){
          const q=z+.21*(m.r()-.5)
          m.beam([s*(x+.15),slope(x+.15)+.08,q],[s*(end-.02),slope(end-.02)+.127,q],.02,.008,moss?0x715839:0x99644b)
        }
      }
    }
    m.beam([s*.12,5.495,-3.07],[s*.12,5.495,3.07],.35,.1,0x492c21,4,-s*.64)
    // Glass, deep reveals, wood trim and mullions. Frames wrap onto both side walls.
    function window(at:number,front:boolean) {
      const p=(a:number,y:number,d:number):V=>front ? [a+at,y,s*d] : [s*(d+.7),y,a+at]
      const rod=(a:number,y:number,b:number,y2:number,d:number,w:number,c:number)=>m.beam(p(a,y,d),p(b,y2,d),w,w,c)
      m.beam(p(-.62,1.85,2.45),p(.62,1.85,2.45),.08,1.24,0x40271e)
      const panes=lights.c.length
      lights.beam(p(-.52,1.85,2.52),p(.52,1.85,2.52),.05,1.04,0xffc564,4,0,0xffc564,0)
      for(let i=panes;i<lights.c.length;i+=3){
        const q=lights.p[i+1]>1.85
        lights.c[i]=1
        lights.c[i+1]=q?.31:.77
        lights.c[i+2]=q?.037:.25
      }
      for(const k of [-1,1]) {
        rod(k*.56,1.26,k*.56,2.45,2.57,.108,0xaf7544)
        rod(-.67,1.85+.58*k,.67,1.85+.58*k,2.57,.135,heart)
      }
      rod(0,1.33,0,2.4,2.57,.05,bark)
      rod(-.54,1.85,.54,1.85,2.57,.05,bark)
    }
    window(-1.95,true)
    window(1.78,true)
    window(.66,false)
    // The walk's original piles remain fixed. In survival, two skids and
    // stakes keep the actual wood supply off the wet earth under the eaves.
    if(survival){
      if(s===1){
        for(const x of [3.27,3.68]){
          m.beam([x,.065,-2.06],[x,.065,-.12],.093,.125,bark,5)
          for(const z of [-2.03,-.15])m.beam([x,-.032,z],[x,.75+.14*m.r(),z],.089,.09,0x815634,6,0,heart)
        }
        for(const z of [-2.03,-.15])m.beam([3.19,.64,z],[3.75,.64,z],.073,.087,heart)
      }
    }else for(let j=0;j<5;j++) for(let k=0;k<9-j;k++){
      const z=-1.8+.205*k+j*.105
      m.beam([3.12*s,.13+j*.174,z],[s*(3.69+.12*m.r()),.13+j*.174,z+.04*m.r()],.201,.2,bark,7,0,heart,.13)
    }
  }
  // A hanging oil lamp by the entrance and a small loft vent.
  m.beam([-.245,3.905,2.62],[.245,3.905,2.62],.244,.65,0x342219)
  for(let i=0;i<4;i++) bar(0,3.61+i*.155,2.75,.55,.083,0x996749)
  bar(0,4.26,2.75,.63,.11,bark)
  m.beam([.86,2.43,2.4],[.86,2.43,2.86],.058,.061,iron)
  pole(.86,2.24,2.79,2.45,.037,iron)
  pole(.86,2.18,2.79,2.26,.28,iron)
  pole(.86,1.78,2.79,1.86,.28,iron)
  const lantern=survival?new Joinery():lights
  lantern.beam([.86,1.84,2.79],[.86,2.19,2.79],.23,.23,0xffdb74)
  for(const u of [-1,1])for(const v of [-1,1])pole(.86+u*.11,1.82,2.79+.11*v,2.22,.026,iron)
  for(let i=0;i<6;i++)pole(-.69+.191*i,.36,2.48,2.56,.19,0xae6f3c)
  bar(-.2,2.635,2.5,1.64,.19)
  for(const x of [-.9,.56])pole(x,.34,2.51,2.6,.18)
  for(const y of [.78,2.15])bar(-.48,y,2.6,.61,.061,iron)
  pole(.23,1.2,2.63,1.41,.065,iron)
  for(let j=0;j<6;j++)m.beam([-1.55,.285,2.51+j*.193],[1.22,.285,2.51+j*.193],.18,.14,heart)
  m.beam([-1.51,.184,3.35],[1.2,.184,3.35],.19,.127,bark)
  for(const x of [-1.35,1.03])for(const z of [2.53,3.46]){
    m.beam([x,.35,z],[x,.36,z],.048,.048,iron,7)
  }
  for(const x of [-1.35,1.03])pole(x,-.07,3.4,.28,.2)
  m.beam([-1.36,.09,3.74],[1,.09,3.74],.46,.165,0x92603b)
  // Dry-stone chimney and cap.
  pole(2,1.6,-1.18,5.82,.81,0x534945)
  for(let i=0;i<11;i++){
    const y=3.35+i*.239
    for(const s of [-1,1])for(const k of [-1,1]){
      m.rock(2+s*.244,y,-1.18+k*.252,.645,.286,.66,i%4===0 ? 0x948478 : stone)
    }
  }
  bar(2,5.97,-1.18,1.25,.18,0x504a47)
  m.beam([1.38,5.94,-1.18],[2.62,5.94,-1.18],1.2,.18,0x706258)
  m.beam([1.6,6.04,-1.18],[2.4,6.04,-1.18],.77,.02,0x24211e)
  snowshoes(m)
  pail(m,-1.237,.353,2.96)
  // Forged strap hinge tips and a thumb latch.
  for(const y of [.78,2.15]){
    m.beam([-.186,y,2.61],[-.186,y,2.648],.116,.116,iron,5)
    for(const x of [-.7,-.395])m.beam([x,y,2.621],[x,y,2.65],.034,.034,0x928878,6)
  }
  m.beam([.23,1.34,2.65],[.424,1.378,2.68],.043,.05,iron)
  m.add(parent,false,'house')
  growth.add(parent,false,'house')
  if(survival)lantern.add(parent,true)
  return lights.add(parent,true)
}

// Reveal the cut pieces from the bottom up in a single draw. The end grain
// faces the yard, with a little variation in how far each split projects.
function woodpile(parent:T.Group){
  const m=new Joinery(),count=[0]
  for(let tier=0;tier<8;tier++)for(let piece=0;piece<8-tier;piece++){
    const z=-1.09+.218*(3.5-piece-.5*tier)
    const y=.23+.181*tier+.006*m.r()
    m.beam([3.13,y,z],[3.77+.084*m.r(),y,z+.015*m.r()],.211,.216,
      piece%3?bark:0x855431,7,.54*m.r(),piece%2?0xd29b66:0xdab077,.097)
    count.push(m.p.length/3)
  }
  const pile=m.add(parent,false,'house')
  return (woods:number)=>{
    pile.visible=woods>0
    pile.geometry.setDrawRange(0,count[Math.min(count.length-1,Math.max(0,Math.floor(woods)))])
  }
}

// The lower envelope sits inside the cedar decking. As the pack thickens,
// high spots crest the shakes first. Two extra rows turn the lip back under
// the eaves so the overhang has a real edge and casts a shadow.
function snowRoof(parent:T.Group){
  const nx=38,nz=32, stride=nx*2+1
  const topology:number[]=[], colors:number[]=[]
  const profile:Array<{
    x:number,z:number,base:number,depth:number,gate:number,dx:number,dz:number,rim:number,curl:number
  }>=[]
  const {sin,cos,abs,max,min}=Math
  const smooth=T.MathUtils.smoothstep
  for(let j=-nz;j<=nz;j++) for(let i=-nx;i<=nx;i++){
    const u=T.MathUtils.clamp(i/(nx-2),-1,1),v=T.MathUtils.clamp(j/(nz-2),-1,1)
    const x=u*3.48,z=v*2.85
    const rim=max(0,abs(i)-nx+2,abs(j)-nz+2)
    const scallop=.5+.26*sin(6*z+2*x)+.17*sin(14*x-10*z)+.07*cos(25*z+13*x)
    const wave=.5+.23*sin(x*2.1+z*2.8)+.16*sin(x*4.7-z*4.2)+.1*cos(3*x+9*z)
    const heat=1-smooth(max(abs(x-2),abs(z+1.18)),.47,1.08)
    const drift=.062*wave+.036*scallop+.026*sin(z*1.72)
    const cold=.94-.89*heat
    const ridge=1-smooth(abs(x),0,.5)
    const depth=(.27+drift+.063*ridge)*cold
    const k=profile.length
    const shade=(rim===2?.48:rim===1?.84:1)*(.87+.13*wave-.23*heat)
    colors.push(shade*.79,shade*.87,shade*.97)
    profile.push({
      x,z,base:5.435-.735*abs(x),depth,
      gate:.136-.49*wave+.1*cos(x*5.4-z*3.3),
      dx:u*smooth(abs(u),.87,1)*(.177+.119*scallop),
      dz:v*smooth(abs(v),.87,1)*(.178+.117*scallop),
      rim, curl:.045+.083*scallop
    })
    if(i<nx&&j<nz)topology.push(k,k+stride,k+1,k+1,k+stride,k+stride+1)
  }
  const g=new T.BufferGeometry()
  const pos=new T.BufferAttribute(new Float32Array(profile.length*3),3).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',pos)
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(topology)
  g.boundingSphere=new T.Sphere(new T.Vector3(0,4.35,0),5.45)
  const blanket=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}))
  blanket.castShadow=blanket.receiveShadow=true
  blanket.visible=false
  parent.add(blanket)
  let previous=-1
  return (snow:number)=>{
    blanket.visible=snow>.006
    if(!blanket.visible||abs(snow-previous)<.002)return
    previous=snow
    for(let i=0;i<profile.length;i++){
      const a=profile[i]
      const amount=min(1,max(0,snow-a.gate)/(1-a.gate))*smooth(snow,0,.205)
      const lip=smooth(amount,.3,.93)
      const x=a.x+a.dx*lip
      const y=a.base+a.depth*amount-.735*abs(a.dx)*lip-a.curl*lip*a.rim
      // Tuck the last row back beneath the shingles.
      if(a.rim===2)pos.setXYZ(i,a.x,a.base,a.z)
      else pos.setXYZ(i,x,y,a.z+a.dz*lip)
    }
    pos.needsUpdate=true
    g.computeVertexNormals()
  }
}

// A few streams gather in the low points between the shingles. The strings
// break into droplets as gravity accelerates them away from the drip edge.
function runoff(parent:T.Group){
  const count=38
  const g=new T.BufferGeometry()
  const pos=new T.BufferAttribute(new Float32Array(count*6),3).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',pos)
  g.boundingSphere=new T.Sphere(new T.Vector3(0,1.5,0),6)
  const water=new T.LineBasicMaterial({transparent:true,depthWrite:false})
  const drips=new T.LineSegments(g,water)
  drips.visible=false
  parent.add(drips)
  return (t:number,e:Environment)=>{
    drips.visible=e.rain>.025
    if(!drips.visible)return
    const drops=Math.ceil(count*Math.sqrt(e.rain))
    g.setDrawRange(0,drops*2)
    water.opacity=.39*e.rain+.09
    water.color.setRGB(.43,.59,.68).multiplyScalar(1-.77*e.dusk+e.flash)
    for(let i=0;i<drops;i++){
      const phase=(t*(.86+.31*Math.sin(i*11.7))+i*.618)%1
      const x=(i%2?-1:1)*(3.637+.035*Math.sin(i))
      const z=((i*7)%18-8.5)*.33+.032*Math.sin(11*i)
      for(let j=0;j<2;j++){
        const f=Math.max(0,phase-.032*j)
        pos.setXYZ(2*i+j,x+.81*e.windX*f*f,2.87*(1-f*f),z+.81*e.windZ*f*f)
      }
    }
    pos.needsUpdate=true
  }
}

export function hearth(parent:T.Group,survival:boolean) {
  const m=new Joinery(), coals=new Joinery()
  for(let i=0;i<15;i++){
    const theta=i*tau/15
    const radius=.705+.085*m.r()
    m.rock(radius*Math.cos(theta),.09,radius*Math.sin(theta),.29+.145*m.r(),.184+.183*m.r(),.258+.153*m.r(),0x716562)
  }
  m.beam([0,-.05,0],[0,.04,0],1.49,1.49,0x322520,14)
  for(let i=0;i<19;i++){
    const theta=i*tau/19,d=.5*m.r()
    coals.rock(Math.cos(theta)*d,.075,Math.sin(theta)*d,.17,.08,.15,0xff4d13)
  }
  for(let i=0;i<7;i++){
    const theta=i*tau/7
    // A low bed of charred wood leaves room for the pot and lets the first
    // small flames show through while starting the fire.
    const top=survival ? .23+.11*m.r() : .43+.16*m.r()
    m.beam([.57*Math.cos(theta),.1,.57*Math.sin(theta)],[.1*Math.cos(theta),top,.1*Math.sin(theta)],.16,.16,0x482317,7,0,heart,.26)
  }
  m.add(parent,false,'warm')
  const bed=coals.add(parent,true)

  // Curling tongues of fire, hot core rising into tips of red-orange.
  const fire=new T.BufferGeometry()
  const coords:number[]=[],colors:number[]=[],indices:number[]=[]
  const tongues=Array.from({length:15},(_,i)=>{
    const theta=i*tau/15, dist=.25*Math.sqrt(m.r())
    const offset=coords.length/3
    for(let k=0;k<=4;k++)for(let j=0;j<5;j++){
      const idx=offset+k*5+j,next=offset+k*5+(j+1)%5
      coords.push(0,0,0)
      const hot = dist<.17
      const color=new T.Color((hot?[0xff8321,0xfff7ba,0xffda51,0xff971c,0xff731a]:[0xff4720,0xffa620,0xff8d17,0xff6915,0xe63c17])[k])
      colors.push(color.r,color.g,color.b)
      if(k<4)indices.push(idx,idx+5,next,next,idx+5,next+5)
    }
    return {x:dist*Math.cos(theta),z:dist*Math.sin(theta),h:.72+m.r()*.47-dist,offset,phase:tau*m.r()}
  })
  const pos=new T.Float32BufferAttribute(coords,3).setUsage(T.DynamicDrawUsage)
  fire.setAttribute('position',pos);fire.setAttribute('color',new T.Float32BufferAttribute(colors,3));fire.setIndex(indices)
  fire.boundingSphere=new T.Sphere(new T.Vector3(0,.5,0),1.5)
  const flames=new T.Mesh(fire,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  parent.add(flames)
  const sparks=new T.BufferGeometry()
  const dust=new T.BufferAttribute(new Float32Array(36),3).setUsage(T.DynamicDrawUsage)
  const heat=new T.BufferAttribute(new Float32Array(48),4).setUsage(T.DynamicDrawUsage)
  sparks.setAttribute('position',dust)
  sparks.setAttribute('color',heat)
  sparks.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),3)
  const embers=new T.Points(sparks,new T.PointsMaterial({
    size:2,vertexColors:true,sizeAttenuation:false,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending
  }))
  // Additive sprites must fade into haze. Mixing in fog RGB would leave
  // glowing dots beyond the visible cabin during storms.
  embers.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`
      #ifdef USE_FOG
        gl_FragColor.a*=1.-smoothstep(fogNear,fogFar,vFogDepth);
      #endif
    `)
  }
  parent.add(embers)
  const light=new T.PointLight(0xff812d,2.8,7,1.5)
  const coalTint=new T.Color(0xff812d),flameTint=new T.Color(0xff993e)
  parent.add(light)
  return (t:number,night:number,e:Environment,camp?:Fire)=>{
    const strength=camp?Math.sqrt(camp.intensity):1
    const heatLight=camp ? .91*camp.intensity+.09*camp.embers : 1
    flames.visible=embers.visible=strength>0
    bed.visible=camp?camp.embers>0:true
    bed.material.color.setScalar(camp?camp.embers*(.46+.54*strength):1)
    // A low, broad pool catches the bench and the traveler's clothes. Keep the
    // source near the tips so the inner stones still read against the flames.
    const pulse=1+.044*Math.sin(6.1*t)+.029*Math.sin(9.3*t+.75*Math.sin(2*t))+.018*Math.sin(17.1*t)
    light.color.copy(coalTint).lerp(flameTint,night)
    light.intensity=(2.8+11.6*night)*pulse*heatLight
    light.distance=2+(5+1.8*night)*strength
    light.position.set(.05*night*Math.sin(t*3.6),.36+(.54+night*(.17+.36*(pulse-1)))*strength,.039*night*Math.cos(t*4.2))
    if(!strength)return pulse
    flames.scale.set(.77+.23*strength,strength,.77+.23*strength)
    flames.position.y=.135*(1-strength)
    sparks.setDrawRange(0,Math.ceil(12*strength))
    for(const {x,z,h,offset,phase} of tongues) {
      const f=t*8+phase
      for(let k=0;k<=4;k++){
        const p=k/4
        const r=.139*(1-p)*(k===0?.6:1)
        const drift=p*p*(.38*e.windX+.11*Math.cos(6*t+phase+p))
        for(let j=0;j<5;j++){
          const theta=j*tau/5
          pos.setXYZ(offset+k*5+j,x+drift+r*Math.cos(theta), .135+p*h*(1-.16*e.wind)*(1+Math.sin(f)*.18+Math.sin(f*1.51)*.09),z+r*Math.sin(theta)+Math.sin(f+p)*.065*p+.38*e.windZ*p*p)
        }
      }
    }
    for(let i=0;i<12;i++){
      const p=(t*(.45+.165*Math.cos(i*3))+i/12)%1
      dust.setXYZ(i,Math.sin(i)*.27+.12*Math.cos(t*6+i)+p*p*1.8*e.windX,
        .2+p*(1.45+.64*Math.sin(i))*(1-.14*e.wind)*strength,
        .24*Math.cos(i*17)+Math.sin(t*5+i)*.09+p*p*1.8*e.windZ)
      const glow=T.MathUtils.smoothstep(p,0,.18)*(1-T.MathUtils.smoothstep(p,.56,1))
      heat.setXYZW(i,1,.63-.5*p,.064-.055*p,glow)
    }
    pos.needsUpdate=dust.needsUpdate=heat.needsUpdate=true
    return pulse
  }
}

// One batch for the two smoke plumes and one for the small halos around
// the light sources. World-space diameters keep both effects stable at zoom.
export function motes(scene:T.Scene,count:number,additive:boolean) {
  const plane=new T.PlaneGeometry(1,1)
  const g=new T.InstancedBufferGeometry()
  g.setIndex(plane.index)
  g.setAttribute('position',plane.attributes.position)
  const centers=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
  const tints=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
  g.setAttribute('centerSize',centers)
  g.setAttribute('tint',tints)
  g.instanceCount=count
  const mat=new T.ShaderMaterial({
    fog:true,uniforms:T.UniformsUtils.clone(T.UniformsLib.fog),
    transparent:true,depthWrite:false,blending:additive?T.AdditiveBlending:T.NormalBlending,
    vertexShader:`
      uniform float fogNear,fogFar;
      attribute vec4 centerSize;
      attribute vec4 tint;
      varying vec2 offset;
      varying vec4 pigment;
      void main() {
        vec4 p=modelViewMatrix*vec4(centerSize.xyz,1.);
        p.xy+=position.xy*centerSize.w;
        gl_Position=projectionMatrix*p;
        offset=position.xy*2.;
        pigment=tint;
        pigment.a*=1.-smoothstep(fogNear,fogFar,-p.z);
      }`,
    fragmentShader:`
      varying vec2 offset;
      varying vec4 pigment;
      void main(){
        float mask=clamp(1.-dot(offset,offset),0.,1.);
        mask*=mask;
        gl_FragColor=vec4(pigment.rgb,pigment.a*mask*mask);
      }`
  })
  const mesh=new T.Mesh(g,mat)
  mesh.renderOrder=additive?3:2
  scene.add(mesh)
  return {centers,tints,mesh,finish(){
    centers.needsUpdate=tints.needsUpdate=true
  }}
}

function smoke(scene:T.Scene,lodge:T.Group,pit:T.Group) {
  const plume=motes(scene,20,false),halo=motes(scene,5,true)
  const center=lodge.position.clone().lerp(pit.position,.5)
  for(const layer of [plume,halo]){
    layer.mesh.geometry.boundingSphere=new T.Sphere(center.clone(),center.distanceTo(lodge.position)+12)
  }
  const sources=[
    [-1.95,1.9,2.83,2.65,.135],[1.78,1.9,2.83,2.65,.135],
    [3.46,1.9,.66,2.1,.11],[.86,2.08,3.02,1.3,.32]
  ]
  return (t:number,night:number,pulse:number,e:Environment,houseHeat:number,campHeat:number)=>{
    const base=lodge.position, camp=pit.position
    plume.mesh.visible=houseHeat+campHeat>0
    if(plume.mesh.visible)for(let i=0;i<12;i++){
      const p=(i/12+t*.163)%1
      plume.centers.setXYZW(i,base.x+2+p*p*7.9*e.windX+p*.3*Math.sin(t*2+p*11),base.y+6.1+p*(4.2-1.8*e.wind),
        base.z-1.18+p*.48*Math.sin(p*8+t)+p*p*7.9*e.windZ,.96+3.65*p)
      const fade=T.MathUtils.smoothstep(p,0,.06)*Math.pow(1-p,1.42)
      plume.tints.setXYZW(i,.93-.48*night,.87-.4*night,.79-.25*night,.34*fade*houseHeat)
    }
    if(plume.mesh.visible)for(let i=0;i<8;i++){
      const p=(i/8+t*.39)%1
      plume.centers.setXYZW(i+12,camp.x+.1+(p+p*p)*2.1*e.windX+.12*Math.sin(t*3+p*10),
        camp.y+.25+.41*campHeat+(2.44-.95*e.wind)*p,camp.z+.15*Math.sin(p*14+t*2)+(p+p*p)*2.1*e.windZ,.57+1.5*p)
      const warm=night*(1-p)**2
      plume.tints.setXYZW(i+12,.59-.32*night+.72*warm,.53-.25*night+.19*warm,
        .46-.14*night,.107*Math.sin(p*Math.PI)*(1-p*.7)*campHeat)
    }
    if(plume.mesh.visible)plume.finish()
    halo.mesh.visible=night>.001
    if(!halo.mesh.visible)return
    for(let i=0;i<sources.length;i++){
      const [x,y,z,size,alpha]=sources[i]
      halo.centers.setXYZW(i,base.x+x,base.y+y,base.z+z,size)
      halo.tints.setXYZW(i,1,.56,.18,alpha*night*(i===3?1:houseHeat))
    }
    halo.centers.setXYZW(4,camp.x+.14,camp.y+.28+.55*campHeat,camp.z+.18,2.74*pulse*campHeat)
    halo.tints.setXYZW(4,1,.39,.076,night*.22*pulse*campHeat)
    halo.finish()
  }
}

function yard(parent:T.Group) {
  const m=new Joinery()
  // Rough-hewn bench, low to the ground, stands clear of the trail.
  for(const x of [-.81,.81])m.beam([x,-.06,.05],[x,.39,-.05],.32,.32,bark,8)
  m.beam([-1.1,.43,0],[1.14,.43,0],.45,.17,0x98623a)
  for(const x of [-.8,.8])for(const z of [-.095,.095]){
    m.beam([x,.482,z],[x,.521,z],.054,.054,iron,6)
  }
  m.beam([-1.095,.514,.081],[-.41,.514,.09],.026,.008,0x805234)
  m.beam([.215,.514,-.156],[1.084,.514,-.129],.022,.008,0xb27e4b)
  // A short folded wool blanket hangs over one end of the seat.
  const colors=[0x9d9275,0x596966,0xb8a887,0x89432b,0xb8a887,0xb8a887,0xb8a887,0x9d9275]
  for(let i=0;i<colors.length;i++){
    const x=-.893+i*.073,c=colors[i]
    const height=.541+.009*Math.sin(i*2.4)
    m.beam([x,height,-.178],[x,height,.24],.076,.04,c)
    m.beam([x,height,.224],[x,.31+.017*Math.cos(i),.277],.075,.031,c)
  }
  m.add(parent,false,'bench')
}
function block(parent:T.Group,survival:boolean) {
  const m=new Joinery()
  const top=survival ? .433 : .516
  m.beam([0,-.06,0],[0,top-.006,0],.71,.69,0x503223,11,0,heart,.175)
  m.beam([0,top-.009,0],[0,top,0],.54,.56,0xd69b68,10)
  if(!survival){
    m.beam([-.03,.6,0],[.36,1.34,.18],.07,.073,heart,7)
    m.beam([-.23,.52,0],[.1,.67,.035],.11,.17,iron)
    m.beam([-.22,.504,0],[-.12,.69,0],.123,.08,0xa9a49a)
  }
  for(let i=0;i<15;i++){
    const t=tau*m.r(),r=.4+.5*m.r()
    const x=Math.cos(t)*r,z=Math.sin(t)*r
    m.beam([x,.015,z],[x+.12*Math.cos(t*3),.018,z+.117*Math.sin(t*3)],.045,.031,heart)
  }
  m.add(parent)
}

// Additional footprints to bake into the terrain albedo. Width and depth are radii.
export const cabinShadows:[number,number,number,number][]=[
  [-.28,-1.55,.76,.76],[-4.17,-.91,2.63,1.55],
  [-.59,-5.09,.89,1.78],[-7.41,-5.09,.89,1.78],
  [3.6,3.39,1.73,.74],[2.82,3.62,.55,.47],[4.38,3.16,.55,.47],
]

function radiance(f?:Fire){
  return f ? .88*Math.sqrt(f.intensity)+.12*f.embers : 1
}

export function cabin(scene:T.Scene,survival=false) {
  const building=new T.Group()
  building.position.set(-4,0,-4)
  const glow=house(building,survival)
  const stack=survival?woodpile(building):undefined
  const cover=snowRoof(building),drip=runoff(building)
  // Share a source between the lantern and the neighboring pane. These short
  // range lights also illuminate passing characters, without extra shadow maps.
  const lamp=new T.PointLight(0xff932e,.28,4,1.5)
  const west=new T.PointLight(0xffad55,0,4.9,1.7)
  const east=new T.PointLight(0xffa451,0,4.3,1.7)
  west.position.set(-1.95,1.85,3.29)
  east.position.set(3.97,1.85,.66)
  building.add(lamp,west,east)
  scene.add(building)

  const pit=new T.Group(), bench=new T.Group(), stump=new T.Group()
  pit.position.set(3,0,1.7)
  bench.position.set(3.6,0,3.39)
  bench.rotation.y=.29
  stump.position.set(-.28,0,-1.55)
  scene.add(pit,bench,stump)
  yard(bench)
  block(stump,survival)
  const flame=hearth(pit,survival)
  const plume=smoke(scene,building,pit)
  const obstacles=[
    {x:-4,z:-4,w:6.4,d:5},
    {x:-4.17,z:-.91,w:2.69,d:1.2},
    survival?{x:-.53,z:-5.09,w:.74,d:2}:{x:-4,z:-5.09,w:7.46,d:2},
    {x:-.28,z:-1.55,w:.61,d:.61},
    {x:3,z:1.7,w:1.42,d:1.42},
  ]
  // Keep the bench legs solid, allowing the sitter's root just under
  // the front edge of the seat, as in the bench clip.
  if(survival)obstacles.push(
    {x:2.85,z:3.62,w:.70,d:.40},{x:3.6,z:3.53,w:.8,d:.18},{x:4.35,z:3.18,w:.70,d:.4})
  else obstacles.push({x:3.07,z:3.55,w:1.15,d:.51},{x:4.13,z:3.23,w:1.15,d:.51})
  return {building,obstacles,update:(t:number,e:Environment,camp?:Fire,hearthFire?:Fire,woods=0)=>{
    stack?.(woods)
    timberWeather(e)
    cover(e.snow)
    drip(t,e)
    const night=T.MathUtils.smoothstep(e.dusk+.15*e.cloud+.075*e.snowfall,.06,.96)
    const pulse=flame(t,night,e,camp)
    const home=radiance(hearthFire),outside=radiance(camp)
    plume(t,night,pulse,e,home,outside)
    lamp.position.set(.86+.19*night,2.01,2.97+.4*night)
    lamp.distance=4+1.68*night
    lamp.intensity=.28+6.92*night*(1+.023*Math.sin(t*4.2)+.012*Math.sin(t*8.9))
    const firelight=home*night*(1+.018*Math.sin(t*2.3)+.007*Math.sin(t*7.19))
    west.intensity=3.64*firelight
    east.intensity=3.18*firelight
    glow.material.color.setRGB(1,.89-.044*night,.75-.27*night).multiplyScalar(.24-.18*night+(.76+.18*night)*home)
  }}
}

export function firewood() {
  const bundle=new T.Group()
  const m=new Joinery()
  for(let i=0;i<3;i++){
    const z=i===2?0:(i-.5)*.225,y=i===2?.306:.116
    m.beam([-.556-m.r()*.09,y,z],[.51+m.r()*.15,y,z],.24,.23,0x9f5329,7,.15,0xffce83,.2)
    m.beam([-.54,y+.068,z],[.492,y+.068,z],.169,.063,0xe5a453,4,.03)
  }
  for(const s of [-1,1]){
    const x=s*.31
    for(const side of [-1,1])m.beam([x,.088,.237*side],[x,.44,.065*side],.091,.05,0xffc544)
    m.beam([x,.437,-.073],[x,.437,.073],.091,.05,0xffc544)
  }
  m.add(bundle,false,'bundle')
  bundle.rotation.y=.58
  return bundle
}

export function bridge(length:number,width:number) {
  const span=new T.Group(),m=new Joinery()
  const count=Math.ceil(length/.317), plank=length/count
  const half=length/2
  for(let i=0;i<count;i++){
    const x=-half+(i+.5)*plank
    m.beam([x,-.069,-width/2-.06*m.r()],[x+.02*m.r(),-.067,width/2+.102*m.r()],plank-.014,.132,0x9c6b43,4,.023*(m.r()-.5))
    for(const s of [-1,1]){
      const z=s*(width/2-.23)
      m.beam([x,-.012,z],[x,.012,z],.041,.041,iron,6)
      if(m.r()>.4)m.beam([x+.07,.004,z],[x+.065,.004,z*.37],.012,.009,0x784a33)
    }
  }
  const n=Math.ceil(length/2.34)
  for(const side of [-1,1]){
    const z=side*(width/2-.076)
    m.beam([-half,-.26,z*.8],[half,-.26,z*.8],.32,.34,bark,8,0,heart)
    for(let i=0;i<=n;i++){
      const x=-half+.13+i*(length-.26)/n
      m.beam([x,-1.82,z],[x,1.02+m.r()*.08,z],.198,.202,bark,8,0,heart)
      for(const y of [.7,.75,.8,.97])m.beam([x,y,z],[x,y+.056,z],.224,.223,0xb08753,8)
    }
    m.beam([-half,.89,z],[half,.89,z],.148,.16,0x8d5e36,7,0,heart)
    m.beam([-half,.42,z],[half,.42,z],.096,.094,0x74452e)
  }
  m.add(span,false,'deck')
  return span
}

// A scrap of ochre cloth knotted onto a forked sapling. Keep a consistent
// color and wind direction along the route, but vary the torn edges.
export function waymarks(scene:T.Scene,sites:number[][],ground:(x:number,z:number)=>number){
  const stakes=new Joinery(),root=new T.Group()
  const ribbons:{mesh:T.Mesh<T.PlaneGeometry>,span:number,droop:number}[]=[]
  const cloth=new T.MeshLambertMaterial({color:0xcc5725,side:T.DoubleSide})
  for(const [x,z,s] of sites){
    const y=ground(x,z),h=y+(1.8+.37*stakes.r())*s
    const lean=(stakes.r()-.44)*.49*s
    const fork:V=[x+lean*.22,y+(h-y)*.68,z-.035]
    const knot:V=[x+lean,h-.21*s,z-.095]
    stakes.beam([x,y-.17,z],fork,.158*s,.137*s,bark,7,.16,bark,.29)
    stakes.beam(fork,knot,.125*s,.107*s,0x74523a,6,.23,bark,.25)
    stakes.beam(knot,[x+lean+.035,h,z-.12],.107*s,.09*s,bark,6,.11,heart,.28)
    stakes.beam(fork,[fork[0]-.18*s,fork[1]+(.17+.17*stakes.r())*s,z+.078],.067*s,.073*s,bark,6,.16,heart,.19)
    for(let n=0;n<3;n++){
      const k=h-(.17+n*.046)*s
      stakes.beam([x+lean,k,z-.095],[x+lean,k-.057*s,z-.095],.173*s,.15*s,n===1?0xe6813b:0xa94223,7,.37,0x873e19,.24)
    }
    const clothStrip=new T.Mesh(new T.PlaneGeometry(1,1,12,2),cloth)
    clothStrip.position.set(x+lean,h-.16*s,z-.095)
    clothStrip.scale.setScalar(s)
    root.add(clothStrip)
    ribbons.push({mesh:clothStrip,span:.51+.32*stakes.r(),droop:.42+.24*stakes.r()})
    clothStrip.castShadow=true
  }
  stakes.add(root);scene.add(root)
  return (time:number,e:Environment)=>{
    const azimuth=Math.atan2(-e.windZ,e.windX)
    const lift=T.MathUtils.smoothstep(e.wind,0,.8)
    cloth.color.setHex(0xcc5725).multiplyScalar(1-.22*e.wetness)
    ribbons.forEach(({mesh,span,droop},i)=>{
      const g=mesh.geometry
      mesh.rotation.y=azimuth
      const p=g.attributes.position
      for(let j=0;j<p.count;j++){
        const t=j%13/12,f=Math.floor(j/13)/2
        const wind=Math.sin(3.4*time+i-8*t+1.1*e.wind*Math.sin(5.1*time+i))
        const length=t*(span-.12*f+.076*Math.cos(f*tau))*(.31+.89*lift)
        p.setXYZ(j,length,(.014+.093*e.wind)*t*wind-droop*t*(1.4-1.14*lift)-.2*f*(1-.34*t),
          -.07*t+t*(.034+.14*e.wind)*wind+.026*f)
      }
      p.needsUpdate=true;g.computeVertexNormals()
    })
  }
}

// Short pieces of buried timber shore up the steepest turns. Alternate
// with partly exposed stone, leaving gaps of bare earth between repairs.
export function trailWork(scene:T.Scene,trail:number[][],ground:(x:number,z:number)=>number){
  const m=new Joinery(),root=new T.Group()
  for(let i=1;i<trail.length;i++){
    const [x,z]=trail[i-1],dx=trail[i][0]-x,dz=trail[i][1]-z,l=Math.hypot(dx,dz)
    if((ground(x+dx,z+dz)-ground(x,z))/l<.34)continue
    const n=Math.ceil(l/.83)
    for(let j=0;j<n;j++){
      if(j>0&&j<n-1&&m.r()<.17)continue
      const t=(j+.33+.34*m.r())/n, a=x+dx*t,b=z+dz*t
      const yaw=Math.atan2(dz,dx)+.38*(m.r()-.5)
      const pt=(r:number,h:number):V=>{
        const u=a-r*Math.sin(yaw),v=b+r*Math.cos(yaw)
        return [u,ground(u,v)+h,v]
      }
      const left=-.48-m.r()*.43,right=.41+m.r()*.42
      if(m.r()<.35){
        for(let r=left;r<right;r+=.39){
          const [u,y,v]=pt(r,-.05)
          m.rock(u,y,v,.34+.15*m.r(),.176,.31+.19*m.r(),0x95826a)
        }
      } else {
        const bend=.045*(m.r()-.5),diameter=.15+m.r()*.045
        for(const edge of [left,right]){
          const buried=-.026-.065*m.r()
          m.beam(pt(0,-.045+bend),pt(edge,buried),diameter,.142,0x826141,7,.2,heart,.28)
          if(m.r()<.54){
            const r=edge*.88
            m.beam(pt(r,-.16),pt(r,.064),.082,.073,bark,6,0,heart,.24)
          }
        }
      }
    }
  }
  m.add(root);scene.add(root)
}
