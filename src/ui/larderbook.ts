import type {Day} from '../survival/day'
import {stockReport} from '../survival/larder'
import {foodLife,items,type Perishable} from '../survival/supplies'
import {icon} from './icons'
import {illustration,larderStudy,woodpileStudy} from './items'

export const useSoon=(item:Perishable,minutes:number)=>minutes<=Math.min(1440,foodLife[item]/4)

export function shelfLife(minutes:number){
  if(minutes<60)return minutes+'m'
  const hours=Math.floor(minutes/60),days=Math.floor(hours/24)
  if(days)return days+'d'+(hours%24?' '+hours%24+'h':'')
  return hours+'h'+(minutes%60?' '+minutes%60+'m':'')
}

// Four split billets over kindling sustain a hearth for about eight
// hours. Count only wood set aside at home, separate from a live fire.
function hearth(inside:number,outside:number){
  const count=inside+outside
  const nights=(count>=4?Math.floor(count/4).toString():'')+['','¼','½','¾'][count%4]
  const supply=count?'Firewood · '+nights+(count<=4?' night':' nights'):'No wood stored'
  return '<button class="bk-shelf bk-hearth" data-source="chest" data-category="Materials" data-first="wood">'+woodpileStudy(count)+
    '<span><strong'+(count<4?' class="bk-low"':'')+'>'+supply+icon('right')+'</strong>'+
    '<span>Chest '+inside+' · Outdoor pile '+outside+'</span>'+
    '<em>4 billets for about 8 hours</em></span></button>'
}

// Supplies packed for the trail or left in a cache have to come back
// before they count toward either estimate.
export function winterNotes(day:Day,divider:string){
  const stores=day.stores
  const larder=stockReport(day,stores.larder),chest=stockReport(day,stores.chest)
  const ready=larder.ready+chest.ready
  const days=Math.round((larder.days+chest.days)*10)/10
  const supply=!ready?'No ready food':days<.1?'Less than a meal':
    'About '+days+(days===1?' day':' days')
  const tally=ready?ready+(ready===1?' portion':' portions')+' ready to eat at home.':
    larder.raw+chest.raw?'Cook your raw provisions first.':'Lay in supplies before winter.'
  function shelf(key:'larder'|'chest',stock:typeof larder){
    const {ready,dry,raw,soon}=stock
    const first=soon?.item??(ready?'bread':undefined)
    const age=soon?items[soon.item].name+' · ~'+shelfLife(soon.minutes):
      ready?'Hardtack keeps indefinitely.':'No provisions stored.'
    const warning=soon&&useSoon(soon.item,soon.minutes)
    return '<button class="bk-shelf" data-source="'+key+'" data-category="Food"'+(first?' data-first="'+first+'"':'')+'>'+
      (first?illustration(first):icon(key))+
      '<span><strong>'+(key==='larder'?'Larder':'Chest')+icon('right')+'</strong>'+
      '<span>'+ready+' ready ('+dry+' dry) · '+raw+' raw</span>'+
      '<em'+(warning?' class="bk-low"':'')+'>'+age+'</em></span></button>'
  }
  return '<div class="bk-leaf bk-a bk-reserve"><h2 class="bk-heading">Winter stores</h2>'+divider+
    larderStudy(stores.larder)+'<h2>'+supply+'</h2><p>'+tally+'</p>'+
    '<div class="bk-foot"><button class="bk-link" data-do="back">'+icon('back')+'Back</button><span>Day '+day.days+'</span></div></div>'+
    '<div class="bk-leaf bk-b bk-priority"><h2 class="bk-heading">Use first</h2>'+divider+
    '<div class="bk-shelves">'+shelf('larder',larder)+shelf('chest',chest)+'</div>'+
    '<p>The cool larder slows spoilage.</p>'+divider+
    hearth(stores.chest.wood,stores.pile)+'</div>'
}
