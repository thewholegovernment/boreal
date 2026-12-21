import type {Day} from '../survival/day'
import {stockReport} from '../survival/larder'
import {foodLife,items,type Perishable} from '../survival/supplies'
import {icon} from './icons'
import {illustration,larderStudy} from './items'

export const useSoon=(item:Perishable,minutes:number)=>minutes<=Math.min(1440,foodLife[item]/4)

export function shelfLife(minutes:number){
  if(minutes<60)return minutes+'m'
  const hours=Math.floor(minutes/60),days=Math.floor(hours/24)
  if(days)return days+'d'+(hours%24?' '+hours%24+'h':'')
  return hours+'h'+(minutes%60?' '+minutes%60+'m':'')
}

// This page only accounts for meals at home. Supplies packed for the
// trail or left in a cache have to come back before they count.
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
    '<div class="bk-shelves">'+shelf('larder',larder)+shelf('chest',chest)+'</div>'+divider+
    '<p>The cool larder slows spoilage. Times reflect the temperature now.</p></div>'
}
