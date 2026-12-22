import {appearance,brass,linen} from './palette'
import type {Trade} from './types'

type Dyes=ReturnType<typeof appearance>
const ink='#39241c',lamp='#ffe0a3'

// Cut the sitter from the same dyes and headwear as the rig. The large
// shadow shapes carry the face when the finer engraved lines disappear.
export function likeness(index:number,woman:boolean,trade:Trade):string {
  const dyes=appearance(index,woman,trade)
  const id='cameo-'+index
  const hatch='url(#'+id+'-hatch)'
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" aria-hidden="true">
    <defs>
      <clipPath id="${id}"><circle cx="64" cy="64" r="64"/></clipPath>
      <radialGradient id="${id}-sun" cx=".67" cy=".39" r=".7">
        <stop stop-color="#ffeab7"/><stop offset=".7" stop-color="#e3bf84"/><stop offset="1" stop-color="#987045"/>
      </radialGradient>
      <pattern id="${id}-hatch" width="3" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(31)">
        <path d="M1 0v8" stroke="#37241c" stroke-width=".9" opacity=".68"/>
      </pattern>
    </defs>
    <g clip-path="url(#${id})">
      <path d="M0 0h128v128H0Z" fill="url(#${id}-sun)"/>
      <path fill="#805d3d" opacity=".42" d="M0 54l17 12 14-5 18 17 51-9 12-12 4 2 12-9v78H0Z"/>
      <path fill="#59462a" opacity=".61" d="M0 91l4-4-2 1 7-11-5 2 7-12-4 2 6-12-2 1 4-15 5 18-2-1 6 12-5-3 7 12-5-1 8 11 16 9 56-12 7-8-3 1 6-12-3 2 6-14 0 3 4 9-2-1 8 12-4-2 7 10v39H0Z"/>
      <path fill="${hatch}" opacity=".57" d="M0 0h74L15 33 1 59Zm128 47v81H0V86l60 5 34-9Z"/>
      <path fill="none" stroke="${lamp}" d="M0 38h26M8 34h14m-6 8h22m65 9h23m-16 4h9m-16-33h15M5 78h13" opacity=".63"/>
      <g stroke="${ink}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" fill="none">
        ${coat(dyes,hatch)}
        ${sitter(dyes,index,woman,hatch)}
      </g>
    </g>
  </svg>`
}

function coat(d:Dyes,hatch:string) {
  const waistcoat=d.plain?d.sleeve:d.wool
  const width=d.width
  return `<g transform="translate(64 0) scale(${width} 1) translate(-64 0)">
    <path fill="${d.sleeve}" d="M1 129q4-22 18-29l22-9 17-14 29 8 32 20 11 28Z"/>
    <path fill="${waistcoat}" d="M34 134q7-14-2-29l-10-6 27-14 28-2 13 9 20 10-5 31Z"/>
    <path stroke="none" fill="#261b1b" opacity=".43" d="M4 126q2-16 20-27l-8 16 12-8-4 12 9-11-4-8 23-15 16 19-19 2 6 21H22Zm68-15 22-10-3 7-15 14-19-16Z"/>
    <path fill="${hatch}" stroke="none" d="M10 110l15-11 7 1 5 21-18 12H1Zm33-14 22-6 18 22-8 16-28-4Zm60 8 6 1 2 23h-14Z"/>
    <path stroke="${lamp}" stroke-width="1.7" opacity=".71" d="M32 99l9 9-3-10 7 6m-8 4 3 12m53-21 10 6-4-6 5 4m3 9 5-7M24 104l-7 12"/>
    <path stroke-width="1.15" d="M24 101q11 8 7 21m-3-9-8 12m69-24-12 18-1 9m20-24-6 6m25 1-6 8"/>
    ${d.apron?`
    <path fill="${d.bib}" d="M49 87l-7 4 15 28v12h44l-6-14 1-21-6-4-2 23-27 1Z"/>
    <path stroke="${lamp}" stroke-width="1.2" d="M47 92l12 26 34-1 1-21" opacity=".76"/>`
    :`<circle cx="80" cy="121" r="2.5" fill="${brass}"/>`}
  </g>
  <path fill="${d.skin}" d="M46 61l32 8-1 25-14 10-19-14Z"/>
  <path fill="${ink}" opacity=".67" d="M46 63l30 16 1 15-16 3-16-10Z"/>
  <path fill="${d.scarf}" d="M45 78q12 9 30 11l6-6 6 6-2 4 4 4-12 9-2 10-7-5-5 1 1-9q-23-11-27-18l5-6Z"/>
  <path stroke="none" fill="#48261b" opacity=".49" d="M38 85l14 3 17 10 10-4-6 10-4 7-4-3 2-7-17-5Z"/>
  <path stroke="${lamp}" stroke-width="1.6" d="M44 82q13 10 29 12m0 6 10-7-5 7M49 92l9 4"/>
  <path stroke-width="1.1" d="M47 83l6 3m8 3 11 5m-10 6 9 3-3 6m4-4 9-6"/>`
}

function sitter(d:Dyes,i:number,woman:boolean,hatch:string){
  const {skin,hair,beard}=d
  const gray=hair==='#a59780'
  const wide=d.width>1||i===15
  const round=i===7||i===12||i===18
  const scale=wide?1.09:round?1.055:woman?.915+.025*(i%4):1
  const tilt=[-3,4,0,2,-5,3,-1,-4,0,5][i%10]
  const chin=woman?round?84:87:wide?91:89
  return `<g transform="rotate(${tilt} 65 70) translate(64 0) scale(${scale} 1) translate(-64 0)">
    <path fill="${hair}" d="M41 81l1 6q-9-2-10-12l-4 4v-9l-3-1 4-11-5 4 3-23q5-21 31-24 36-1 40 26l-5 25-6-5-41 8 2 13Z"/>
    ${d.bun?`<path fill="${hair}" d="M44 79q-4 11-16 3-10-11 1-20l9 6Zm-12-2 6 5-4-7"/>`:''}
    <path fill="${skin}" d="M38 38q10-22 36-17 20 5 19 28l-2 8${round?' 2 8-3 10':' 1 8-5 13'}Q83 ${chin} 72 ${chin}L${wide?59:64} ${chin-1}Q46 81 42 68L35 59Z"/>
    <path fill="#683420" stroke="none" opacity=".51" d="M39 37l49-5 5 16-19-3-14 2-7 10 1 11 7 14 9 ${chin-82}H62L45 72l-7-21Zm32 21 8 9-5 4-6 1-4-3 3-2Z"/>
    <path fill="${hatch}" stroke="none" d="M41 41l47-5v7l-29 2-9 17 3 10 7 10-10-5-8-12Z"/>
    <path stroke="none" fill="${lamp}" opacity=".65" d="M76 46l10-1 4 4-5-1-8 2Zm3 15 9-2 1 4-4 6-4-6ZM54 62l15-2-5 6-7-2Zm16-5 4-1 1 8-3 3Z"/>
    <path fill="${hair}" d="M30 45l3-17 21-12 23-2 16 12 3 14-10-8 1 6-8-2 1 6-13-7 4 4q-8-2-10-6l2 7-10-4 1 6-5 6-1 13-4-5-2 5Z"/>
    <path fill="${skin}" d="M43 58q-11-13-11 1 3 13 11 11l3-4"/>
    <path stroke-width="1.3" d="M36 59q1-6 6 3l-3 2 3 3"/>
    ${expression(d,i,woman,gray)}
    ${beard?whiskers(d,i,hatch):''}
    ${hat(d,hatch)}
  </g>`
}

function expression(d:Dyes,i:number,woman:boolean,gray:boolean) {
  const brow=woman?2.7:3.8
  const smile=woman?i!==14&&i!==19:i%3===1||i===15
  const nose=woman?77+i%3:78+i%4
  const high=[-1,2,-2,1,0][i%5]
  const eye=gray?1.7:woman?2.74:2.46
  return `<g stroke-width="1.2">
    <path fill="#713e26" opacity=".5" stroke="none" d="M50 57l5-7 11 1 3 7-13 1Zm27-4 6-4 8 2-1 7-11 1Z"/>
    <path stroke="${gray?ink:d.hair}" stroke-width="${brow}" d="M51 ${52+high}q7-5 16 0m11 0q8-4 12 ${high-1}"/>
    <path stroke-width="1.8" d="M53 57q5-4 12 0m14-.5q6-4 10 .5"/>
    <g stroke="none" fill="#231916">
      <ellipse cx="61" cy="57.3" rx="2.2" ry="${eye}"/><ellipse cx="85" cy="57.1" rx="2" ry="${eye}"/>
    </g>
    <path stroke="${lamp}" d="M61 56h.7m23.6 0h.6"/>
    <path stroke-width="1.55" d="M73 54l1 7L${nose} ${65+i%3} 74 70l-5-1m-3-1 2-2"/>
    <path stroke="#713423" d="M57 60q3 2 6 .4m19-.6 5 .8"/>
    <path fill="#9a4834" d="M62 75q8 ${smile?3:0} 18 0Q70 ${smile?83:79} 62 75Z"/>
    <path stroke="#6c3525" d="M68 81h5m-11-7-2 2"/>
    ${gray||i===6?`<path stroke="#6b3422" opacity=".81" d="M53 60l-3 2m4-1-2 4m12 4-5 3-1 5m22-7 3 3 1 5M60 45q5-2 13-1m-8 3 7-1m-15 18 6-1"/>`:''}
    ${woman&&i%2===0?`<path stroke="#843825" stroke-width="1.7" d="M54 65h.1m4 2h.1m4-3h.1m22 2h.1"/>`:''}
  </g>`
}

function whiskers(d:Dyes,i:number,hatch:string){
  const base=94+i%3*3
  return `<path fill="${d.hair}" d="M44 65l3-10 5 8-1 3 5 6 3-1 4 7 10 4 6-4 5-7 1 3 6-8-1 15-3 9-2-1-8 ${base-89}-4-1-5 2-4-3-1 1-9-6-2-5-2 2Z"/>
  <path fill="${hatch}" stroke="none" d="M46 62l2 1 9 16 19 9-6 6-17-10Z"/>
  <path fill="${d.hair}" stroke-width="1.3" d="M71 72l5-1 6 4 3 4-11-4-4 1-11 2 4-5Z"/>
  <path stroke="#ffe1b1" stroke-width="1.25" opacity=".56" d="M50 67l5 9m3 1 2 7m1-3 5 8m-1-5 4 8m4-6 2 4m4-4 4-6m3-2 2-4M66 73l-3 2"/>`
}

function hat(d:Dyes,hatch:string){
  const {hat,hair,cloth,wool,band}=d
  if(hat==='coif')return `
    <path fill="${wool}" d="M27 68l-9 15 10-6 2 11 5-5-1-12Z"/>
    <path fill="${cloth}" d="M31 71q-8-3-7-13-9-2-7-11-6-9 2-16-1-8 8-10 4-7 15-7 7-8 19-4 10-3 19 2 10-1 17 12l2 11-50 5-8 14-5-5-7 3 3 10Z"/>
    <path stroke="#7e5235" stroke-width="1.2" opacity=".73" d="M25 35l-2-6m9 1-2-6m9 2 3-9m7 9 3-11m6 8 1-8m8 8 2-11m8 11 1-7m9 9-2-6M27 56l-3-5m2-2-6-8"/>
    <path fill="${hatch}" stroke="none" d="M20 35l6-7-3 3 6 2 13-11 24-13-4 21-29 27-2 13-8-14Z"/>
    <path fill="${cloth}" d="M27 46l3-5 4-1 6-8 9-2 6-4h7l4-2 9-1 6 2h7l5 4 4-1 3 4 1 9-5 2-3-3-5 1-2-3-6 1-5-2-6 2-5-2-6 4-5 1-6 5-2 5-6 4Z"/>
    <path stroke="${lamp}" opacity=".87" stroke-width="2" d="M40 42l6-5 3 1 7-6 5 1 7-4 7 1 4 1 6-1 4 4 4-1 3 4"/>
    ${cloth===linen?'':`<path fill="none" stroke="${lamp}" stroke-width="2" d="M32 33h.4m8-14h.3m7 8h.3m11-10h.3m14 1h.3m9 3h.3"/>`}`
  if(hat==='felt'||hat==='straw'){
    const straw=hat==='straw',base=straw?'#bd9050':'#382c29'
    return `<path fill="${base}" d="M10 34Q65 19 115 31l5 8q-6 5-24 6L74 34l-31 8-6 10-25-8Z"/>
      <path fill="${base}" d="M30 35l4-21 7-4 19-2 22 1q9 0 10 7l6 19Z"/>
      <path fill="${hatch}" stroke="none" d="M31 33l5-18 28-5-8 8-1 11Z"/>
      <path stroke="${lamp}" stroke-width="1.3" opacity=".66" d="M55 12q14-3 26 0l9 4m-24 0 20 1m-8 3h8"/>
      <path fill="${band}" d="M31 25q41-8 65 0l2 9-68 2Z"/>
      <path fill="${base}" d="M${straw?'5 30L7 43':'14 25L13 40'}Q58 27 119 40l3-9q-24-6-53-3L31 31Z"/>
      <path stroke="${lamp}" opacity=".63" stroke-width="1.8" d="M18 33l13 3 28-5 26-1 28 5"/>
      ${straw?`<path stroke-width="1" opacity=".83" d="M14 37l2-4m4 6 1-4m8 3 2-4m10 1 2-4m57 4 3-4m6 5 3-4M56 17h5m-2-4h5"/>`:''}`
  }
  if(hat==='wool')return `
    <path fill="${wool}" d="M24 53q-4-6-11-5l6-6-1-5 11-13q26-20 46-16 18 1 24 29l-43-2Z"/>
    <path fill="${hatch}" stroke="none" d="M21 40l27-20 26-8-4 22-46 16Z"/>
    <path stroke="${lamp}" opacity=".63" d="M50 17l16-5m6 1 6 2 10 11-6-3m-28 2 13-5M35 35l10-6"/>
    <path fill="${wool}" d="M22 45q29-25 74-17l4 11q-45-3-68 17Z"/>
    <path stroke="${lamp}" opacity=".63" d="M28 46q30-21 67-15m-61 19 5-3m4-3 7-4m4-1 8-3m4-1 12-2m2 0 12 1"/>
    <path fill="${hatch}" stroke="none" d="M25 46q33-19 47-17L40 51l-9 3Z"/>`
  return `<path fill="${hair}" d="M28 47l-5-3 4-10-2-3 12-7-2-4 16-4-5-3 18-1 8-5 12 6 9 1 5 11 5 2-7 7 1 10-9-7 3 7-14-9 3 10-15-12 1 8-9-5-4 7-7-1-6 12Z"/>
    <path stroke="${lamp}" opacity=".53" stroke-width="1.55" d="M32 35l12-8 9-1-5-2 13-4 6 3m5-10 6 4 11 4m-19 8 6 7m12-10 2 5m-29-4 3 6M30 46l3-6"/>
    <path stroke-width="1.1" d="M31 53l-5 9m6 10 2 5m8-40 7-10m18-10 5 7 6 3m-8 9 4 7"/>`
}
