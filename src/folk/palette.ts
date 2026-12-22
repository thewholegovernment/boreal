import type {Trade} from './types'

export const linen='#e9d8b3', leather='#563124', brass='#d9a05a', boots='#382526', trim='#805036'
const flesh=['#d7916f','#b8724e','#965837','#e4a87d','#bc7955','#e2a482']
const locks=['#36221e','#5a3827','#8c4829','#a59780','#2b2222','#926032','#493026']
// Profession governs the silhouette. Dye lots vary by household.
const coats:Record<Trade,[string,string]>={
  smith:['#5c5660','#744939'],sawyer:['#8b4535','#34625e'],porter:['#6e5131','#536653'],
  keeper:['#25625c','#783a42'],factor:['#314460','#703b38'],farmer:['#976032','#6f874e'],
  fisher:['#496878','#743b32'],tailor:['#724563','#305667'],carpenter:['#395b5f','#8a5d36'],
  potter:['#834838','#545d77'],cook:['#45716e','#754139'],woodcutter:['#7c3f2e','#475841'],
}

// The journal likeness and the animated figure share one wardrobe.
export function appearance(i:number,woman:boolean,trade:Trade) {
  const skin=flesh[(i*5+3)%flesh.length]
  const hair=locks[(i*3+1)%locks.length]
  const wool=coats[trade][(i+Math.floor(i/4))%2]
  const plain=trade==='smith'||trade==='cook'||trade==='porter'
  const sleeve=trade==='porter'&&i%3===2?'#9a7a57':plain||woman||trade==='sawyer'?i%2?'#e2c6a1':'#d8ceaf':wool
  const apron=trade==='smith'||trade==='cook'||trade==='keeper'||trade==='potter'||trade==='carpenter'
  const bib=trade==='cook'||trade==='keeper'?linen:trade==='smith'?'#482b23':'#9c6237'
  const scarf=trade==='smith'?'#874234':i%3===1?'#b98543':i%3===2?'#884033':linen
  const broad=trade==='smith'||trade==='porter'
  const width=broad?1.13:woman?.873+.037*(i%4):i%3===0?1.04:.98
  const beard=!woman&&(trade==='smith'||trade==='woodcutter'||i%3!==0)
  const bun=woman||trade==='factor'
  const straw=trade==='farmer'&&i%4!==3||trade==='fisher'&&woman||trade==='tailor'&&i%5===0
  const cap=woman&&!straw&&trade!=='factor'
  const cloth=trade==='cook'||trade==='keeper'||i%3===0?linen:['#c67645','#aac5b6','#ad5342','#c4ae7f','#8a5861'][i%5]
  const brim=trade==='factor'||trade==='keeper'||trade==='carpenter'
  const knit=trade!=='smith'&&i%5!==0
  const hat=straw?'straw':cap?'coif':brim?'felt':knit?'wool':'none'
  const band=straw?leather:trade==='factor'?brass:trim
  return {skin,hair,wool,plain,sleeve,apron,bib,scarf,width,beard,bun,hat,cloth,band}
}
