import {bank,halfWidth,riverX,floodsAt} from '../crossing/land'
import {portage,circuits,type Line} from '../crossing/roads'
import {rng} from '../land'
import {fibres} from './book'
import {icon} from './icons'
import './chart.css'
import {atlas} from './atlas'
import type {Day} from '../survival/day'

// One folded sketch and five enlargements. Drawing from the same banks and
// centrelines as the ground keeps both sides of a crossing in register.
const places={
  home:[-26,2,'Cabin trail'],fork:[-11,1,'Fork cache'],bridge:[0,-18,'Bridge'],ford:[0,1,'Ford'],
  hut:[11,-14,'Lean-to'],boat:[8,6,'Canoe landing'],narrows:[0,-94,'Narrows'],lake:[0,-65,'South bay'],
  post:[76,-38,'Wintering post'],sisters:[46,-12,'Lower stair'],vale:[55,18,'Birch path'],
  lodge:[-14,44,'Beaver lodge'],flats:[0,48,'Upper flats'],log:[0,79,'Log bridge'],
  meadow:[-68,28,'Meadow gate'],burn:[-74,-52,'Burn edge']
} as const
type Place=keyof typeof places
type View={
  title:string
  note:string
  centre:[number,number,number]
  labels:[Place,number,number][]
}
const views:View[]=[
  {title:'The river country',centre:[0,-6,2.6],
    note:'The ochre sign east of home leads here. Plan longer walks on the regional map.',
    labels:[['home',-62,-17],['bridge',-52,-29],['ford',-42,26],['lake',-103,0],['narrows',73,-8],
      ['post',-8,-36],['sisters',7,29],['vale',46,33],['flats',-115,10],['log',-75,24],['meadow',-9,36],['burn',-9,-37]]},
  {title:'At the fork',centre:[-4,-8,10],
    note:'Leave weight in the west cache. The rising path leads to the bridge. On the far bank, the lean-to has a bedroll and a fire ring.',
    labels:[['home',18,-32],['fork',-35,33],['bridge',16,-34],['ford',-18,47],['hut',63,-5],['boat',42,34]]},
  {title:'Long Lake',centre:[0,-60,5.6],
    note:'Walk either shore to the Narrows. If rain closes the Narrows, retrace your bank to the bridge. Climb east past the nets for the post.',
    labels:[['narrows',79,-12],['lake',0,0],['bridge',-65,-15],['hut',67,-10]]},
  {title:'Wintering post',centre:[45,-22,4.6],
    note:'Take the windy ridge or the longer birch path. Five charges of powder and ball were left at the post.',
    labels:[['post',23,-35],['sisters',-23,-41],['vale',0,38],['ford',-29,32],['hut',31,-32],['boat',41,38]]},
  {title:'Beaver flats',centre:[0,46,5],
    note:'From the canoe head downstream. Cross on the logs. Come back along the west bank past the beaver lodge.',
    labels:[['lodge',-75,-15],['flats',103,6],['log',-79,20],['boat',82,-32],['fork',-66,29]]},
  {title:'Old Burn',centre:[-52,-18,4.5],
    note:'West of the cabin trail, turn north at the meadow. Look for hare tracks near the ruined chimney. Follow the lake shore back.',
    labels:[['home',-42,-30],['burn',3,-40],['meadow',0,36],['lake',-115,-3],['bridge',-56,-20]]}
]

const stamps:Partial<Record<Place,string>>={
  home:'M-12 9L-11 -7L-16 -10L-10 -14L8 -12L10 -8L-8 -8L-9 9M-14 10L-5 9M-8 -4Q2 -6 10 0M5 -5L11 0L5 1',
  fork:'M-10 -6H10V6H-10ZM-10 -6Q-7 -11 2 -10T10 -6M-9 -2H9M0 -3V0M-7 -5V6M7 -6V6',
  boat:'M-19 -5Q-3 0 18 -6Q14 8 -3 6Q-10 6 -19 -5ZM-15 -1L14 -2M-8 1L-6 4M-4 1L-2 5M-9 -6L5 -10',
  hut:'M-14 -2L-8 -12L7 -11L14 -3L-14 -2ZM-11 -1V7H12V-2M-6 -8L5 -8M-9 -5L4 -5M-7 6L9 0M-5 7L10 2M2 7L10 4',
  post:'M-18 6V-7L-8 -17L-4 -13V-21H1V-16L11 -15L19 -7V5L-3 8L-18 6M-9 -7L19 -7M-7 -5V7M-15 5V-4L-11 -5V6M-5 -4L17 -5M-5 -1L17 -2M-5 2L17 1M-5 5L17 4M-4 -13L-1 -9M2 -13L5 -9M6 -13L9 -9M10 -13L13 -9M-22 9L20 7',
  sisters:'M-23 8L-14 -11L-6 1L1 -20L11 -5L15 -11L24 6L13 8H-23M1 -19L0 -4L-3 3M1 -12L8 -2M1 -7L7 3M-13 -6L-14 4M14 -7L19 2M14 -3L17 4M-8 5H5',
  lodge:'M-16 5Q-10 -11 -1 -9T15 4L-16 5M-15 4L-1 -8M-9 3L-7 -7M-5 2L3 -7M-9 -2L7 5M-2 -6L10 1M1 3L7 -3M-17 9H3M7 8H14',
  burn:'M-15 6L-15 -13M-15 -5L-22 -11M-15 -8L-10 -14M-3 9L-4 -21M-4 1L-9 -5M-4 -7L5 -16M-4 -13L-9 -17M12 6L13 -9M12 -1L18 -8M12 1L8 -4M-20 9L17 7'
}

function rose(){
  let ticks='',rays=''
  for(let i=0;i<48;i++)ticks+='<path transform="rotate('+i*7.5+')" d="M0 -36v'+(i%3?2:5)+'"/>'
  for(let i=7;i>=0;i--){
    const h=i%2?28:43
    rays+='<path fill="'+(i?'#503925':'#9c432c')+'" transform="rotate('+i*45+')" d="M0 -'+h+'L5 0L0 -6L-5 0ZM0 -'+(h-6)+'V-7L3 0Z" fill-rule="evenodd"/>'
  }
  return `<g transform="translate(76 78) rotate(24)" stroke="#63422a" stroke-width="1">
    <circle r="37"/><circle r="30"/>${ticks}${rays}<circle r="5" fill="#f0deb5"/><circle r="2"/>
    <text y="-48" stroke="none" fill="#82341d" font-size="20">N</text></g>`
}

function sketch(view:View,flood:boolean){
  const [cx,cz,s]=view.centre,rand=rng(7163)
  // Match the camera yaw. Leave a little more room vertically for ink.
  const point=(x:number,z:number)=>[
    316+s*(.91355*(x-cx)-.40674*(z-cz)),237+s*.716*(.40674*(x-cx)+.91355*(z-cz))]
  const coord=(x:number,z:number)=>point(x,z).map(n=>n.toFixed(1)).join(' ')
  const line=(list:Line)=>'M'+list.map(([x,z])=>coord(x,z)).join('L')
  const edge=(side:number)=>{
    const points:Line=[]
    for(let z=-172;z<=172;z++)points.push([riverX(z)+side*halfWidth(z),z])
    return points
  }
  const channel=line([...edge(-1),...edge(1).reverse()])+'Z'
  // A little rounding at each bend for a single continuous pen stroke.
  function trail(points:Line){
    const between=(a:number,b:number)=>coord(points[a][0]*.82+points[b][0]*.18,points[a][1]*.82+points[b][1]*.18)
    let d='M'+coord(...points[0])
    for(let i=1;i<points.length-1;i++)
      d+='L'+between(i,i-1)+'Q'+coord(...points[i])+' '+between(i,i+1)
    return d+'L'+coord(...points[points.length-1])
  }
  const road=portage.map(trail).join('')+trail(circuits.ridge)+trail(circuits.vale)
  const trace=Object.entries(circuits).filter(([k])=>k!=='ridge'&&k!=='vale').map(([,path])=>trail(path)).join('')
  let forest='',marks='',ripples='',slopes=''
  // Hatch the granite spine and the three outlying shoulders.
  for(const [x,z,rx,rz] of [[49,-14,21,10],[57,48,16,15],[62,-72,23,18],[-54,-21,15,27]]){
    const n=Math.round(s*(rx+rz)*.67)
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n,u=rx*Math.cos(a),v=rz*Math.sin(a)-(x===49?u*.46:0)
      const r=.54+.08*Math.sin(3*a)+rand()*.1,h=r+.05+rand()*.31
      slopes+='M'+coord(x+r*u,z+r*v)+'L'+coord(x+h*u,z+h*v)
    }
  }
  // Small clumps of engraved boughs between the inked trails.
  for(let i=0;i<84;i++){
    const x=cx+(rand()-.5)*680/s,z=cz+(rand()-.5)*740/s
    if(bank(x,z)<6||Object.values(places).some(([u,v])=>Math.hypot(x-u,z-v)*s<50))continue
    for(let k=0;k<3+i%5;k++){
      const u=x+45*(rand()-.5)/s,v=z+28*(rand()-.5)/s
      const [px,py]=point(u,v)
      if(view===views[0]&&Math.hypot(px-76,py-78)<62)continue
      if(bank(u,v)*s>7)forest+=`<use href="#chart-fir" transform="translate(${coord(u,v)}) scale(${.57+.64*rand()})"/>`
    }
  }
  for(let i=0;i<240;i++){
    const x=rand()*630,y=rand()*472
    ripples+='M'+x.toFixed(1)+' '+y.toFixed(1)+'q5 -1 8 0t9 0'
  }
  for(const [name,d] of Object.entries(stamps)){
    const [x,z]=places[name as Place]
    const [u,v]=point(x,z)
    if(u<22||u>610||v<24||v>450)continue
    const size=Math.min(1.34,.42+s*.15)
    marks+=`<path transform="translate(${coord(x,z)}) scale(${size})" d="${d}" fill="#f2deaf" stroke="#4d321e" stroke-width="1.85"/>`
  }
  for(const name of ['ford','narrows','bridge','log'] as const){
    const [x,z]=places[name],wet=name==='ford'||name==='narrows',width=s*(name==='log'?4.5:5.4)
    const d=wet&&flood?'M-8 -8L8 8M-8 8L8 -8':wet?'M-'+width+' 0H'+width:
      'M-'+width+' -4H'+width+'V4H-'+width+'ZM-'+width+' 0H'+width
    marks+=`<g transform="translate(${coord(x,z)}) rotate(18)">
      <path d="${d}" stroke="#f5e5be" stroke-width="6"/>
      <path d="${d}" stroke="${wet?'#9a311a':'#533b22'}" stroke-width="${wet?3.5:2}" ${wet&&!flood?'stroke-dasharray="1 5"':''}/></g>`
  }
  const names=view.labels.map(([id,dx,dy])=>{
    const [x,z,text]=places[id]
    const water=id==='lake'||id==='flats'
    return `<text transform="translate(${coord(x,z)})" x="${dx}" y="${dy+6}" fill="${water?'#20495a':'#352312'}" font-style="${water?'italic':'normal'}">${text}</text>`
  }).join('')
  return `<svg class="chart-ink" viewBox="0 0 632 474" role="img" aria-label="High Water · ${view.title}">
    <defs>
      <clipPath id="chart-channel"><path d="${channel}"/></clipPath>
      <path id="chart-fir" d="M0 4L0 -12M-4 -6L0 -13L4 -6L1 -7L6 -2L2 -3L7 1L-1 0L-6 2L-2 -3L-5 -1L-1 -7Z" fill="#636c45" stroke="#34401e" stroke-width=".8"/>
    </defs>
    <path d="${slopes}" stroke="#84653a" stroke-width="1.25" opacity=".38"/>
    <g opacity=".49">${forest}</g>
    <path d="${channel}" stroke="#547e76" stroke-width="11" opacity=".23"/>
    <path d="${channel}" stroke="#395e54" fill="${flood?'#789793':'#92aca0'}" stroke-width="2"/>
    <g clip-path="url(#chart-channel)" stroke="#efe3bb" opacity=".85">
      <path d="${channel}" stroke-width="6"/><path d="${ripples}"/>
    </g>
    <path d="${trace+road}" stroke="#f0dcae" stroke-width="6" opacity=".8"/>
    <path d="${trace}" stroke="#694835" stroke-width="2.2" stroke-dasharray="4 5"/>
    <path d="${road}" stroke="#a14829" stroke-width="3.2"/>
    ${marks}
    <g class="chart-labels" stroke="#f2e3bc" stroke-width="5" paint-order="stroke" font-size="21">${names}</g>
    ${view===views[0]?rose():''}
  </svg>`
}

export function riverChart(el:HTMLElement,day:Day,back:()=>void,close:()=>void){
  const sheet=document.createElement('section')
  sheet.style.setProperty('--fibres',fibres())
  el.append(sheet)
  let update:()=>void
  const regional=()=>{update=atlas(sheet,day,rose(),local,back,close)}
  const local=()=>{update=sketchbook(sheet,day,regional,back)}
  if(day.away)regional()
  else local()
  return ()=>update()
}

function sketchbook(sheet:HTMLElement,day:Day,regional:()=>void,back:()=>void){
  let flood=false
  sheet.className='river-chart'
  sheet.innerHTML=`<div class="chart-map"></div><div class="chart-edge">
    <h2>High Water</h2>
    <div class="chart-reading"></div><p></p>
    <div class="chart-notes" aria-live="polite"><h3></h3><p></p></div>
    <div class="chart-turn"><button data-prev aria-label="Previous sketch">${icon('left')}</button><span></span>
      <button data-next aria-label="Next sketch">${icon('right')}</button></div>
    <button data-basin>Regional map ${icon('right')}</button>
    </div><button class="chart-close" aria-label="Close sketch">${icon('close')}</button>`
  sheet.querySelector<HTMLButtonElement>('[data-basin]')!.onclick=regional
  let page=0
  function turn(step:number){
    page=(page+step+views.length)%views.length
    const view=views[page]
    sheet.querySelector('.chart-map')!.innerHTML=sketch(view,flood)
    sheet.querySelector('h3')!.textContent=view.title
    sheet.querySelector('.chart-notes p')!.textContent=view.note
    sheet.querySelector('.chart-turn span')!.textContent=(page+1)+'  /  '+views.length
  }
  sheet.querySelector<HTMLButtonElement>('[data-prev]')!.onclick=()=>turn(-1)
  sheet.querySelector<HTMLButtonElement>('[data-next]')!.onclick=()=>turn(1)
  sheet.querySelector<HTMLButtonElement>('.chart-close')!.onclick=back
  const reading=sheet.querySelector('.chart-reading')!
  function update(){
    const {level}=day.reach
    flood=level>=floodsAt
    const text=flood?'Fords flooded':level>=.36?'Deep fords':'Fords open'
    if(text===reading.textContent)return
    reading.textContent=text
    reading.classList.toggle('flood',flood)
    reading.nextElementSibling!.textContent=flood?'Use the timber bridge or the log bridge downstream.':'Only cross when you can see the red bands.'
    turn(0)
  }
  update()
  return update
}
