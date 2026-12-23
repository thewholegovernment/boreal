import {houses,villageRoads} from '../high/villageRoads'
import type {Line} from '../crossing/roads'

// Surveyed footprints share the same data as the settlement. Lot engravings
// are in metres, building names in paper units so the type stays horizontal.
export function lanes(coord:(x:number,z:number)=>string,line:(xy:Line)=>string){
  const buildings=houses.map(([use,x,z,w,d,,,,gable])=>{
    const [a,b]=gable?[d,w]:[w,d]
    const colour=use==='inn'?'#9b4127':use==='store'?'#3c624d':'#9f7952'
    let roof=''
    for(let k=-a/2+.6;k<a/2;k+=.82)roof+=`M${k} 0v${b/2}`
    return `<g transform="translate(${x} ${z}) rotate(${gable?90:0})">
      <rect x="${-a/2}" y="${-b/2}" width="${a}" height="${b}" fill="${colour}"/>
      <path d="M${-a/2} 0h${a} M${-a/2+.6} ${-b/2+.6}h${a-1.2}" stroke="#ebce90" stroke-width=".35"/>
      <path d="${roof}" stroke-width=".32"/></g>`
  }).join('')
  const captions:[string,number,number,number,number][]=[
    ['Orchard',306,954,110,137],['Smithy',336,982,254,304],['Mill',378,956,492,215],
    ['Moon Tavern',354,966,352,193],['Store',373,977,447,292],['Fur stall',378,987,474,333],['Landing',393,990,535,378],
    ['Graves',315,1021,105,398],['Freight road',320,914,216,43]
  ]
  const plan=villageRoads.map(line).join('')
  const names=captions.map(([label,x,z,u,v])=>`<path stroke="#653e20" stroke-width="1.4" stroke-dasharray="1 3" d="M${coord(x,z)}L${u} ${v}"/>
    <text x="${u}" y="${v+6}">${label}</text>`).join('')
  let vines='',rows='',pickets=''
  for(let i=0;i<4;i++){
    for(let j=0;j<3;j++)vines+=`<use href="#orchard" x="${302+i*3.35}" y="${951+j*3.32}"/>`
    pickets+=`M${311+i*2.6} 1015v3m-1 -2h2`
  }
  for(let i=0;i<14;i++)rows+=`M${325+1.2*i} 906v18`
  const p=coord(343,968)
  return `<g stroke="#5d3e24">
      <path d="${plan}" stroke-width="8" stroke-opacity=".49"/>
      <path d="${plan}" stroke="#e2bf85" stroke-width="6"/>
      <g transform="translate(${p}) scale(4.3 3.0788) rotate(24) translate(-343 -968)" stroke-width=".42">
        <path d="M303 902H317V913H303ZM324 905H342V925H324ZM310 1013H322V1023H310Z" fill="#e9d299"/>
        <path d="${rows}" stroke="#b28c4d"/>
        <path d="${pickets}" stroke-width=".65"/>
        <defs><circle id="orchard" r="1.24" fill="#95a16a" stroke="#636638"/></defs>
        ${vines}${buildings}
        <path d="M379.5 989H388V980H391V989H394V991.5H379.5Z" fill="#a87746"/>
        <path fill="#a44a2b" d="M375.9 984.3h4.3v1.9h-4.3Z"/>
        <path stroke="#f8e6b3" stroke-width=".5" d="M376.5 984.3v1.9m1-1.9v1.9m1-1.9v1.9m1-1.9v1.9"/>
        <circle cx="358" cy="980" r="1.2" fill="#80a39d"/>
        <circle cx="386" cy="959" r="2.6" fill="#edd395"/>
        <path d="M383.4 959h5.2M386 956.4v5.2M384.2 957.2l3.6 3.6M384.2 960.8l3.6 -3.6"/>
      </g>
    </g>
    <g class="atlas-captions" font-size="21" fill="#372313" stroke="#f1e2ba" stroke-width="6" paint-order="stroke">${names}</g>`
}
