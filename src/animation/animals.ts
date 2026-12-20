import * as T from 'three'
import type {Clip,V} from './types'
import {fixed,ball,rod,type Builder} from './models'
import {mix} from './motion'

const {sin,cos,PI,abs,min,max,sqrt}=Math
const smooth=T.MathUtils.smoothstep
const hue=(tint:number)=>new T.Color(tint)
const paint=new T.MeshLambertMaterial({vertexColors:true})
const oat=0xffebc3,soot=0x302323,espresso=0x4c3124,sand=0xd49f6a
type Dye=(along:number,across:number)=>T.Color
// Cross sections are parallel to the ground normal, with the two radii
// measured up from the resting side and out towards the belly.
type Section=[number,number,number,number,number]
const doe:Section[]=[
  [-.443,.153,0,0,0],[-.422,.155,0,.075,.094],[-.381,.161,0,.126,.155],
  [-.312,.164,0,.159,.198],[-.21,.164,0,.164,.202],[-.122,.158,0,.156,.19],
  [-.04,.16,0,.158,.207],[.075,.172,0,.172,.226],[.182,.175,0,.175,.227],
  [.265,.166,0,.161,.213],[.338,.157,-.029,.147,.182],[.411,.144,-.076,.134,.151],
  [.486,.126,-.124,.117,.126],[.568,.11,-.161,.101,.11],[.62,.102,-.165,.093,.098],
  [.683,.109,-.155,.102,.111],[.75,.11,-.147,.092,.103],[.789,.096,-.134,.076,.081],
  [.857,.076,-.103,.051,.062],[.902,.071,-.077,.045,.052],[.925,.07,-.068,.033,.038],
  [.938,.072,-.066,0,0]]
const snowshoe:Section[]=[
  [-.174,.08,0,0,0],[-.163,.08,0,.043,.053],[-.143,.082,0,.066,.075],
  [-.109,.086,0,.082,.094],[-.065,.086,0,.086,.096],[-.014,.083,0,.083,.091],
  [.039,.078,0,.076,.084],[.084,.076,0,.07,.076],[.117,.077,-.012,.058,.06],
  [.148,.075,-.024,.066,.067],[.18,.071,-.017,.067,.064],
  [.208,.062,-.009,.054,.047],[.237,.059,.006,.031,.031],
  [.249,.062,.012,.015,.017],[.251,.061,.014,0,0]]

// The processing gestures follow the same profiles as the visible flank.
export function backHeight(hare:boolean,x:number,z:number){
  const path=hare?snowshoe:doe
  const i=path.findIndex(s=>s[0]>x)
  if(i<=0)return 0
  const a=path[i-1],b=path[i],t=(x-a[0])/(b[0]-a[0])
  const v=(z-mix(a[2],b[2],t))/mix(a[4],b[4],t)
  return mix(a[1],b[1],t)+mix(a[3],b[3],t)*sqrt(max(0,1-v*v))
}

// Stitch an open sheet or a closed tube, sharing normals across the seam.
function skin(g:T.Group,n:number,rows:number,wrap:boolean,sample:(i:number,j:number)=>[V,T.Color]){
  const xyz:number[]=[],rgb:number[]=[],faces:number[]=[]
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
    const [p,c]=sample(i,j)
    xyz.push(...p);rgb.push(c.r,c.g,c.b)
    if(j+1===rows||(!wrap&&i+1===n))continue
    const a=j*n+i,b=j*n+(i+1)%n
    faces.push(a,b,a+n,b,b+n,a+n)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(faces);geo.computeVertexNormals()
  g.add(new T.Mesh(geo,paint))
}

function loft(g:T.Group,path:Section[],dye:Dye|number,n=16){
  skin(g,n,path.length,true,(i,j)=>{
    const [x,y,z,h,w]=path[j],a=path[max(0,j-1)],b=path[min(path.length-1,j+1)]
    const angle=path===doe||path===snowshoe?0:Math.atan2(b[2]-a[2],b[0]-a[0])
    const phase=2*PI*i/n,v=sin(phase),u=j/(path.length-1)
    const tint=typeof dye==='number'?hue(dye):dye(u,v)
    return [[x-w*v*sin(angle),y+h*cos(phase),z+w*v*cos(angle)],
      tint.multiplyScalar(1+.043*sin(31*u+phase*5)+.028*cos(47*u-phase*3))]
  })
}

function pelage(base:number,shadow:number,light:number,edge=.6):Dye{
  return (u,v)=>hue(base).lerp(hue(shadow),smooth(-v,.1,1))
    .lerp(hue(light),smooth(v+.055*sin(u*29),edge-.13,edge+.12))
}

// Short, tapered tufts on the shoulders and haunches break up the coat.
function ticking(g:T.Group,small:boolean){
  const scale=small?.39:1
  for(let i=0;i<32;i++){
    const x=scale*((i%3===0?.206:-.228)+.091*sin(3.67*i))
    const z=scale*(-.067+.067*cos(2.77*i)+.026*sin(i))
    const vertex=(u:number,v:number):V=>{
      const a=x+scale*u,b=z+scale*v
      return [a,backHeight(small,a,b)+.0012*scale,b]
    }
    rod(g,i%2?small?0xe5b879:0xd48a49:small?0x82593b:0x85401f,
      vertex(.005,0),vertex(-.02-.015*sin(i),-.008*cos(i)),.0045*scale,.0002)
  }
}

// Leaf-shaped outer ears, dark tips and a softly cupped lining.
function ear(g:T.Group,a:V,b:V,w:number,base:number){
  const path=(inset:number):Section[]=>[0,.17,.32,.52,.72,.89,1].map(k=>{
    const f=inset?.15+.68*k:k
    const r=w*sqrt(sin(PI*k))*(.73+.53*k)
    return [mix(a[0],b[0],f),mix(a[1],b[1],f)+inset*w*.36,
      mix(a[2],b[2],f),r*(inset?.18:.4),r*(inset?.64:1)]
  })
  loft(g,path(0),u=>hue(base).lerp(hue(espresso),smooth(u,.6,.92)),12)
  loft(g,path(1),(u,v)=>hue(0xa56048).lerp(hue(0xf2c299),smooth(abs(v),.55,.88)),12)
}

function eyelid(g:T.Group,x:number,y:number,z:number,w:number){
  ball(g,0xd8a370,[x,y,z],[w*1.28,w*.27,w*.58],[0,-.18,0])
  const line=(t:number):V=>[x+w*t,y+w*(.27-.09*t*t),z+w*(.23+.18*t-.27*t*t)]
  for(let i=-3;i<3;i++)rod(g,soot,line(i/3),line((i+1)/3),w*.107,w*.09)
  rod(g,soot,line(-.98),[x-1.27*w,y+.1*w,z-.39*w],w*.115,.0004)
}

const hare=fixed(g=>{
  const fur=0xb48053
  // The winter-white feet and tail remain pale in a summer coat.
  ball(g,0xf2dfbe,[-.176,.081,-.022],[.055,.044,.042])
  loft(g,snowshoe,pelage(fur,0x614633,oat,.54),28)
  ticking(g,true)
  for(const high of [false,true]){
    const y=high?.071:.024,x=high?-.17:-.132
    loft(g,[
      [-.105,high?.112:.053,-.061,0,0],[-.097,high?.126:.046,-.016,.046,.058],
      [-.073,high?.126:.049,.052,.047,.058],[-.066,high?.115:.049,.084,.031,.035],
      [-.079,high?.106:.046,.112,0,0]],pelage(0xb88252,0x795234,0xe6ba83))
    loft(g,[[-.048,high?.115:.044,.082,0,0],[-.065,high?.11:.044,.088,.026,.029],
      [x+.033,y+.013,.112,.02,.023],[x,y,.129,.018,.018],
      [x-.009,y,.137,0,0]],u=>hue(0xb98156).lerp(hue(0xe9cd96),smooth(u,.45,.83)))
    loft(g,[[x+.016,y,.109,0,0],[x,y,.124,.019,.018],
      [x-.005,y-.004,.155,.018,.019],[x+.003,y-.008,.207,.014,.022],
      [x+.008,y-.009,.225,.009,.015],[x+.01,y-.009,.229,0,0]],pelage(0xf4dcb4,0xcbab83,oat))
    const shoulder=high?.106:.043,foot=high?.055:.017,dx=high?0:.036
    loft(g,[[.089,shoulder,-.02,0,0],[.079,shoulder,.034,.032,.033],
      [.075+dx*.4,foot+.019,.085,.019,.022],[.098+dx,foot,.129,.014,.014],
      [.132+dx,foot,.162,.012,.017],[.148+dx,foot,.172,0,0]],
      u=>hue(fur).lerp(hue(oat),smooth(u,.29,.71)))
  }
  ear(g,[.15,.06,-.047],[.112,.026,-.18],.023,0x8d5a37)
  ear(g,[.157,.096,-.044],[.017,.122,-.15],.026,0xab7347)
  ball(g,0xf4dab7,[.214,.085,.015],[.034,.027,.029])
  ball(g,espresso,[.248,.064,.004],[.011,.014,.009])
  eyelid(g,.19,.136,-.028,.014)
  for(let j=0;j<3;j++)rod(g,0xf7e5bf,[.23,.105,.009+j*.006],[.245-j*.019,.132,.044+j*.007],.00095,.00025)
})


function hoof(g:T.Group,x:number,y:number,z:number){
  // Cloven toes with a dark seam and ochre band along the coronet.
  for(const sign of [-1,1]){
    const h=y+.016*sign
    loft(g,[[x-.013,h,z-.036,0,0],[x,h,z-.019,.016,.029],
      [x+.016,h,z+.015,.015,.026],[x+.049,h,z+.046,.011,.014],
      [x+.065,h,z+.052,0,0]],u=>hue(0x916244).lerp(hue(soot),smooth(u,.22,.42)),10)
  }
  ball(g,espresso,[x-.036,y+.01,z-.033],[.015,.014,.016])
}

const deer=fixed(g=>{
  const rust=0xb5612e
  const stocking=(u:number,v:number)=>hue(0xa55124).lerp(hue(sand),smooth(u,.24,.75))
    .lerp(hue(oat),smooth(abs(v+.8),.025,.32)*.3*smooth(u,.29,.9))
  const coat=pelage(rust,0x663720,0xfde4b8,.65)
  loft(g,doe,(u,v)=>coat(u,v)
    .lerp(hue(0xf8d59b),smooth(u,.49,.72)*smooth(v,.23,.59))
    .lerp(hue(oat),smooth(u,.81,.96)*smooth(v,-.44,.35)),36)
  ticking(g,false)
  // White-tailed doe. Sweep the brush back with the pale underside visible.
  loft(g,[[-.336,.161,-.133,0,0],[-.413,.142,-.139,.042,.052],
    [-.488,.118,-.102,.053,.065],[-.551,.085,-.052,.034,.044],
    [-.608,.063,-.012,0,0]],(u,v)=>hue(oat).lerp(hue(0x6a361c),smooth(v,.47,.64)))
  for(const high of [false,true]){
    const hip=high?.228:.085,foot=high?.091:.034
    const hock=high?-.34:-.265,ankle=high?-.315:-.18
    // Hindquarters taper to the stifle, then fold back at the hock.
    loft(g,[[-.344,hip,-.135,0,0],[-.307,hip,-.068,.079,.102],
      [-.26,hip,.027,.085,.136],[-.212,hip,.129,.077,.105],
      [-.17,hip-.02,.208,.058,.071],[-.166,hip-.027,.25,0,0]],
      pelage(0xb5602e,0x90512d,0xe1a15f,.64),22)
    loft(g,[[-.152,hip-.02,.151,0,0],[-.179,hip-.025,.211,.057,.068],
      [hock+.068,foot+.036,.318,.039,.055],[hock+.01,foot+.018,.393,.03,.042],
      [hock,foot+.015,.439,.029,.032],[ankle-.018,foot,.57,.021,.023],
      [ankle,foot,.648,.027,.031],[ankle+.018,foot,.69,.02,.022],
      [ankle+.02,foot,.716,0,0]],stocking)
    hoof(g,ankle+.016,foot,.691)
    const dx=high?-.04:.054,shin=high?.083:.033
    const wrist=high?.281:.418
    loft(g,[[.288,hip,-.136,0,0],[.272,hip,-.047,.071,.074],
      [.257,hip,.035,.081,.091],[.22,hip,.128,.071,.066],
      [.197+dx,hip-.01,.208,.052,.063],[.229+dx,shin+.051,.307,.039,.046],
      [.284+dx,shin+.021,.408,.028,.032],[wrist,shin,.568,.019,.022],
      [wrist+.017,shin,.641,.024,.03],[wrist+.044,shin,.688,.02,.024],
      [wrist+.063,shin,.704,0,0]],stocking)
    hoof(g,wrist+.042,shin,.686)
  }
  ear(g,[.685,.072,-.203],[.661,.035,-.369],.046,0x8a4726)
  ear(g,[.701,.138,-.198],[.48,.158,-.339],.054,0xb16837)
  eyelid(g,.747,.201,-.168,.034)
  ball(g,soot,[.922,.079,-.083],[.031,.044,.027],[0,-.43,0])
  ball(g,0x78554a,[.926,.118,-.092],[.014,.006,.009])
  rod(g,0x694126,[.918,.104,-.054],[.868,.11,-.071],.003,.001)
})

const pelt=fixed(g=>{
  // Broad leg corners and a narrow neck left on a dressed hide.
  for(const top of [true,false]){
    skin(g,25,49,false,(i,j)=>{
      const u=j/48,v=(top?1:-1)*(i/12-1),x=2*u-1
      const fringe=sin(7*v+j)*.0026+.003*sin(17*u+7*v)
      const foot=Math.exp(-((abs(x)-.77)**2)*51)
      const hem=min(1-abs(x),1-abs(v))
      const spine=abs(v)+.064*sin(31*u+4*v)+.027*sin(13*i-4*j)
      const color=top?hue(0xb96937).lerp(hue(0x673a26),1-smooth(spine,0,.43))
        .lerp(hue(0xeec894),smooth(spine,.6,1)):hue(0xcd995e)
      const y=.004+.003*cos(12*u+4*v)+Number(top)*.01*smooth(hem,0,.07)
      return [[.335*x*(1-.21*abs(v)**3*abs(x)**9)+fringe,y,
        v*(.13+.053*foot-.054*abs(x)**12)+fringe],
        color.multiplyScalar(.96+.077*cos(17*i+.4*j)+.029*sin(j*3-i))]
    })
  }
})
const roll=fixed(g=>{
  const rounds:Section[]=Array.from({length:35},(_,i)=>{
    const x=.33*(i/17-1)
    const belt=smooth(abs(abs(x)-.2),.024,.076)
    const r=.086+(.009+.001*cos(44*x))*belt*(1-smooth(abs(x),.286,.33))
    return [x,0,0,r,r]
  })
  loft(g,rounds,(u,v)=>hue(0xa95d31).lerp(hue(sand),smooth(v,.43,.97))
    .lerp(hue(espresso),smooth(abs(u-.5),.42,.51)),20)
  for(const side of [-1,1]){
    const x=side*.2
    rod(g,espresso,[x-.016,0,0],[x+.016,0,0],.096)
    rod(g,sand,[x-.003,0,0],[x+.003,0,0],.097)
    const end=side*.331
    rod(g,0xe0b27d,[side*.329,0,0],[end,0,0],.093)
    const spiral=(i:number):V=>[end,cos(i*.37)*i*.00134,sin(i*.37)*i*.00134]
    for(let i=0;i<61;i++)rod(g,0x814730,spiral(i),spiral(i+1),.0042)
    rod(g,0xe3b17a,[x,.055,.074],[x+.024,.005,.101],.007,.005)
  }
})
export const actions:Clip[]=[]
export const props:Record<string,Builder>={hare,deer,pelt,'pelt-roll':roll}
