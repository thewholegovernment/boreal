// The same yaw as the portage sketch. The calligrapher's offsets are in
// paper units. Every symbol, trail and bank stays in ground coordinates.
import {routes,stops} from '../high/roads'
import {lanes} from './atlasLanes'
import {channel,width,bank,ponds,islands,meadow,scar,vale,deep,fen,bridges} from '../high/land'
import {roads,type Line} from '../crossing/roads'
import type {Camp} from '../survival/camp'
import {rng} from '../land'

type Pair=[number,number]
const plates:[number,number,number][]=[[0,0,.213],[-55,-490,.34],[10,465,.34],[343,968,4.3]]
const captions:Record<string,Pair>[]=[
  {
    'Mirror Ponds':[171,119],'Slate Falls':[438,98],'Long Lake':[390,157],
    'Old Burn':[188,179],'Three Sisters':[516,196],Portage:[261,212],
    'White Meadow':[130,225],'Birch Vale':[469,287],
    'Fir Cathedral':[111,335],'Beaver Flats':[394,321],'Sawyers’ Bridge':[399,369],
    Alderwick:[223,421]
  },{
    'Mirror Ponds':[171,191],'Slate Falls':[431,143],'Long Lake':[376,225],
    'Old Burn':[93,247],'Three Sisters':[533,295],Portage:[197,326],
    'White Meadow':[104,398],'Wintering Post':[381,378]
  },{
    Portage:[319,96],'Wintering Post':[495,115],
    'White Meadow':[137,137],'Birch Vale':[532,237],
    'Fir Cathedral':[114,284],'Beaver Flats':[446,266],'Sawyers’ Bridge':[456,332],
    Alderwick:[271,411]
  },{}
]
export const shows=(page:number,name:string)=>name in captions[page]||page===3&&name==='Alderwick'

const engravings:Record<string,string>={
  Portage:'M-6 8V-10H9L14 -6L9 -3H-6M-9 8H-2M-3 -7H7M-8 -11H-4',
  'Wintering Post':'M-16 5V-5L-8 -13L9 -13L16 -5V5H-16M-8 -13L-1 -5V5M-1 -5H16M2 -2H14M2 1H14M-11 5V-2H-6V5M4 -13V-18H8V-13',
  'Beaver Flats':'M-14 2H13L6 -4L0 -7L-8 -4ZM-11 1L0 -4L7 1M-5 -4L1 -1M-17 6H-4M-1 6H11M-10 9H0M16 4Q18 -6 16 -10M16 3L22 -6M17 1L13 -4',
  'Old Burn':'M-13 4V-9M-13 -2L-18 -6M-13 -6L-10 -10M-3 5L-4 -16M-4 -6L2 -11M-4 -10L-8 -14M8 5L9 -7M8 0L14 -5M9 -1L5 -6M-15 6L14 5',
  'Three Sisters':'M-33 8L-20 -12L-11 -3L-3 -23L9 -6L16 -15L30 7L9 6L-3 8L-23 7ZM-3 -22L-6 -6L-9 1M-3 -14L3 -4M-4 -9L2 2M-6 -5L-1 4M-20 -10L-22 0M-19 -7L-14 0M-21 -3L-16 4M16 -12L14 -2M17 -8L23 2M15 -5L20 4M-14 3L-10 -4M6 0L10 -6M-27 11L-10 12M-2 11H16',
  'Fir Cathedral':'M-15 5L-10 -5L-14 -3L-8 -16L-3 -3L-6 -4L-2 5ZM-8 5V8M-7 1L-2 -11L-5 -10L1 -23L7 -10L4 -12L9 2ZM1 3V7M5 6L10 -4L7 -3L12 -14L17 -2L14 -4L19 6ZM12 6V8M-13 9L18 8',
  'Slate Falls':'M-15 -8H8Q14 -8 14 4M-10 -8L-13 0M-4 -6L-6 4M1 -5L0 1M6 -8V4M10 -5L11 1M-18 6Q-15 0 -10 4Q-7 3 -4 6Q0 4 3 7Q5 3 10 4Q15 2 17 6M-14 10L9 9',
  Alderwick:'M-24 4V-6L-16 -13L-4 -13L1 -7V4ZM-15 -13L-10 -6V4M-10 -6H1M-20 4V-2H-16V4M-8 -3H-5M-8 0H-5M-9 -13V-18H-6V-13M-4 4V-4L5 -14H17L24 -5V4ZM5 -14L11 -5V4M11 -5H24M1 4V-2H5V4M14 -2H20M14 1H21M-29 7L27 6M-13 10L6 9M-11 -20Q-6 -20 -1 -24T10 -25M-4 -20L8 -23'
}
const mark=(xy:string,d:string,scale=1)=>`<path transform="translate(${xy}) scale(${scale})" d="${d}" fill="#f7e8c3" stroke="#513723" stroke-width="1.7"/>`
const waterNames=['Mirror Ponds','Long Lake','Beaver Flats','Slate Falls']

export function plate(map:HTMLElement,page:number,rose:string,camps:Camp[],flood:boolean,choose:(name:string)=>void){
  const [cx,cz,s]=plates[page],rand=rng(906),town=page===3
  const point=(x:number,z:number):Pair=>[
    316+s*(.91355*(x-cx)-.40674*(z-cz)),237+s*.716*(.40674*(x-cx)+.91355*(z-cz))]
  const numbers=([x,y]:Pair)=>x.toFixed(1)+' '+y.toFixed(1)
  const coord=(x:number,z:number)=>numbers(point(x,z))
  const line=(v:Line)=>'M'+v.map(p=>coord(...p)).join('L')
  const edge=(sign:number)=>{
    const v:Line=[]
    for(let z=town?800:-1200;z<=(town?1150:1200);z+=town?1:5)v.push([channel(z)+sign*width(z),z])
    return v
  }
  const shoreline=([x,z,a,b]:number[])=>{
    const v:Line=[]
    for(let i=0;i<40;i++){
      const t=i*Math.PI/20
      v.push([x+a*Math.cos(t),z+b*Math.sin(t)])
    }
    return line(v)+'Z'
  }
  const water=line([...edge(-1),...edge(1).reverse()])+'Z'+(town?'':ponds.map(shoreline).join(''))
  const land=town?'':islands.map(shoreline).join('')
  const bounds=line([[-1000,-1200],[1000,-1200],[1000,1200],[-1000,1200]])+'Z'
  const lines=(kind:string)=>routes.filter(route=>route.kind===kind).map(r=>line(r.line)).join('')
  const trace=lines('trace'),trail=lines('trail'),road=lines('road')
  let trees='',slopes='',captionsInk='',features='',closed=''
  // Sparse hachures face away from each crown, with broken cross strokes
  // along the shadow edge of each spur.
  for(const [x,z,a,b] of [[558,-407,297,165],[267,-238,146,94],[731,-762,260,105],
    [-620,688,233,170],[-187,-1006,150,224],[110,-969,140,164],[-810,-225,132,230]]){
    if(town)break
    for(let i=0;i<115;i++){
      const angle=i*2*Math.PI/115,u=a*Math.cos(angle),v=b*Math.sin(angle)-u*.44
      const r=.41+.11*Math.cos(5*angle)+rand()*.13,t=r+.09+rand()*.43
      slopes+='M'+coord(x+r*u,z+r*v)+'L'+coord(x+t*u,z+t*v)
    }
  }
  for(let i=0;i<135;i++){
    const x=town?252+rand()*180:rand()*1950-975,z=town?868+rand()*200:rand()*2350-1175
    if(town?x>292&&x<399:meadow(x,z)>.5||Math.hypot(x-350,z-980)<142||Math.hypot(x-566,z+400)<240)continue
    const leaf=town?'fir':vale(x,z)>.4?'broadleaf':scar(x,z)>.42?'snag':fen(x,z)>.5?'reed':'fir'
    const n=4+rand()*7+(town?0:deep(x,z)*5)
    for(let j=0;j<n;j++){
      const u=x+(rand()-.5)*(town?10:160),v=z+(rand()-.5)*(town?7:92)
      const [a,b]=point(u,v)
      if(a<0||a>632||b<0||b>474||Math.hypot(a-76,b-78)<53||bank(u,v)*s<7)continue
      trees+=`<use href="#${leaf}" transform="translate(${numbers([a,b])}) scale(${((.6+rand()*.55)*(page?1.1:.87)).toFixed(2)})"/>`
    }
  }
  for(const [name,[x,y]] of Object.entries(captions[page])){
    const [u,v]=point(...stops[name])
    const d=engravings[name]
    const tint=waterNames.includes(name)
    features+=name==='Sawyers’ Bridge'?'':d?mark(numbers([u,v]),d,page?1:.85):
      `<circle cx="${u}" cy="${v}" r="4" fill="#f5dfb0" stroke="#543820" stroke-width="2"/>`
    const size=name==='Alderwick'?25:21
    const length=name.length*size*.54
    captionsInk+=`<g data-stop="${name}" fill="${tint?'#1e4849':'#362310'}" transform="translate(${x} ${y})">
      <rect fill="transparent" stroke="none" x="${-length/2}" y="-16" width="${length}" height="32"/>
      <text y="6" font-size="${size}" font-style="${tint?'italic':'normal'}">${name}</text></g>`
  }
  if(!town)for(const [x,z] of bridges){
    const size=page?1:.8
    features+=`<g transform="translate(${coord(x,z)}) rotate(18) scale(${size})">
       <path d="M-13 -4H13V4H-13ZM-13 0H13M-10 -4V4M10 -4V4" fill="#f2d296" stroke="#513723"/></g>`
  }
  for(const c of camps)if(c.region==='crossing')
    features+=mark(coord(c.x,c.z),'M-9 4L-3 -8L5 -6L10 4H-9ZM-3 -8L3 4M-3 -4L-5 4',.86)
  if(flood)for(const [x,z] of [[0,-94],[0,1],[(202+124)/2,516]])
    closed+=`<path transform="translate(${coord(x,z)})" d="M-5 -5L5 5M-5 5L5 -5"/>`
  const metres=town?25:page?250:500,bar=s*metres
  map.innerHTML=`<svg class="chart-ink" viewBox="0 0 632 474" role="img" aria-label="High Water · ${['basin','north','south','Alderwick'][page]}">
    <defs>
      <clipPath id="district"><path d="${bounds}"/></clipPath>
      <clipPath id="current"><path d="${water}"/></clipPath>
      <path id="fir" fill="#516341" stroke="#465339" stroke-width=".7" d="M0 4V-13M-3 -6L0 -13L4 -6L1 -8L5 -2L2 -3L6 1L0 0L-6 1L-2 -4L-5 -1L-1 -7Z"/>
      <path id="broadleaf" fill="#879050" stroke="#515c30" d="M0 4V-2M-3 0Q-8 -4 -4 -7Q-2 -15 3 -10Q8 -7 4 -1Z"/>
      <path id="snag" stroke="#553a23" stroke-width="1.35" d="M0 2L-1 -11M0 -3L-5 -8M-1 -6L3 -10"/>
      <path id="reed" stroke="#556b37" stroke-width="1.3" d="M-5 1H5M-1 0L-3 -4M1 0L4 -5M0 0V-7"/>
      <pattern id="ripples" width="39" height="14" patternUnits="userSpaceOnUse" stroke="#f0e8c3" stroke-width="1">
        <path d="M2 5q4 -1 8 0t9 0M30 4l6 -1M13 11l12 -1M8 10l2 0"/>
      </pattern>
    </defs>
    <path d="${bounds}" fill="#a88d48" fill-opacity=".06" stroke="#876434" stroke-width=".8" stroke-dasharray="6 5" stroke-opacity=".5"/>
    <g clip-path="url(#district)">
      <path d="${slopes}" stroke="#754c2c" stroke-width="1.12" opacity=".46"/>
      <g opacity=".53">${trees}</g>
      <path d="${water}" stroke="#467165" stroke-width="9" opacity=".22"/>
      <path d="${water}" stroke="#345a55" fill="${flood?'#6a908e':'#83a699'}" stroke-width="2"/>
      <g clip-path="url(#current)">
        <path d="${water}" stroke="#f8e9bd" stroke-width="4" fill="url(#ripples)" opacity=".88"/>
        <path d="${land}" stroke="#375e54" fill="#d8cb92" stroke-width="1.3"/>
      </g>
      <g stroke="#f4e5bf" stroke-width="5"><path d="${trace+trail}"/><path d="${road}" stroke-width="7"/></g>
      <g stroke="#624025" stroke-width="2"><path d="${trace}" stroke-dasharray="1 6"/>
        <path d="${trail}" stroke-dasharray="6 4"/><path d="${roads.map(line).join('')}" opacity=".7" stroke-width="1.2"/></g>
      <path d="${road}" stroke="#86623e" stroke-width="3.5"/>
      <path class="atlas-route" stroke="#f9e1ac" stroke-width="6"/>
      <path class="atlas-route" stroke="#a0371e" stroke-width="4"/>
    </g>
    ${town?lanes(coord,line):''}
    ${features}
    <g stroke="#952915" stroke-width="3">${closed}</g>
    <g class="atlas-pin" stroke="#962c16" stroke-width="2" fill="none">
      <path d="M-19 8Q-21 0 -19 -8M19 8Q21 0 19 -8"/>
    </g>
    <g class="atlas-captions" stroke="#f3e5bc" stroke-width="5.6" paint-order="stroke">${captionsInk}</g>
    <g transform="translate(-12 -6)">${rose}</g>
    <g transform="translate(${602-bar} 437)" stroke="#583f27" stroke-width="1.6">
      <path d="M0 -5V3H${bar}V-5M0 -1H${bar/2}V3H0Z" fill="#644129"/>
      <text x="${bar/2}" y="-8" stroke="#f2e3bc" stroke-width="4" paint-order="stroke" font-size="19" fill="#593619">${metres} m</text>
    </g>
  </svg>`
  const labels=map.querySelectorAll<SVGGElement>('[data-stop]')
  for(const label of labels)label.onclick=()=>choose(label.dataset.stop!)
  const pin=map.querySelector('.atlas-pin')!
  return {select(name:string,journey?:Line){
    for(const label of labels)label.classList.toggle('chosen',name===label.dataset.stop)
    for(const path of map.querySelectorAll('.atlas-route'))path.setAttribute('d',journey?line(journey):'')
    const high=name==='Three Sisters'||name==='Alderwick'
    pin.setAttribute('transform',`translate(${coord(...stops[name])}) scale(${high&&!town?1.58:.95})`)
  }}
}
