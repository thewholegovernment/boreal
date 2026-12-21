import type {Day} from '../survival/day'
import {cureHours,type SetTrap} from '../survival/trapline'
import {frameHint,runs} from '../survival/runs'
import {items} from '../survival/supplies'
import {frameStudy,illustration} from './items'
import {icon} from './icons'

const entry:Record<SetTrap['noted'],string>={
  set:'Set',baited:'Baited',reset:'Reset',empty:'Checked empty',sprung:'Sprung',taken:'Cleared'
}

function elapsed(since:number){
  if(since<1)return 'just now'
  if(since<60)return Math.floor(since)+'m ago'
  const hours=Math.floor(since/60)
  return hours<24?hours+'h ago':Math.floor(hours/24)+'d '+hours%24+'h ago'
}

// Only record what the woodsman knew at his last visit. A quiet line
// should be worth walking even when he has no reason to expect a catch.
export function lineNotes(day:Day,divider:string){
  const {sets,rack}=day.line
  const {pack}=day.stores
  const list=sets.map(set=>{
    const place=runs.find(r=>r.id===set.run)!
    const region=place.region==='home'?'Cabin woods':'High Water'
    const age=day.body.minutes-set.checked
    return '<div class="bk-run">'+illustration(set.kind)+'<div><h3>'+place.name+' <em>· '+region+'</em></h3>'+
      '<div class="bk-note">'+items[set.kind].name+' · '+entry[set.noted]+' '+elapsed(age)+'</div>'+
      '<div>'+place.hint+'</div></div></div>'
  }).join('')
  const first=runs.find(r=>r.id===(day.away?'scree':'falls'))!
  const guide='<div class="bk-first">'+
    '<div class="bk-kit">'+illustration('snare')+illustration('boxTrap')+'</div>'+
    '<h3>'+first.name+'</h3><p>'+first.hint+' Look for paired hare prints.</p></div>'
  const tip=sets.length?'Check the line daily. A catch keeps for one day.':
    pack.snare||pack.boxTrap?'Set a snare or bait a box trap with berries. Leave the run quiet and check it each day.':
    'Take the trapping kit from the cabin chest. Look under Materials.'
  const right=rack?(rack.kind==='hide'?'Deer hide':'Hare pelt')+' · '+(rack.dry===1?'Ready':Math.floor(rack.dry*100)+'% dry'):
    'Hide frame'
  const task=rack?(rack.dry===1?'Bring one piece of firewood to smoke the skin.':
    'Allow about '+cureHours(rack.kind)+' hours in fair weather. Rain slows drying.'):
    'Bring a knife and a deer hide or hare pelt.'
  const recipe=pack.leather&&pack.fur?'Sew a fur lining at the frame.':'One lining takes a buckskin and a dressed fur.'
  return '<div class="bk-leaf bk-a bk-lines"><div class="bk-foot bk-linehead">'+
    '<button class="bk-link" data-do="pack">'+icon('back')+'Satchel</button>'+
    '<h2 class="bk-heading">Trapline</h2><span>Day '+day.days+'</span></div>'+divider+
    '<div class="bk-runs">'+(list||guide)+(sets.length<3?'<p class="bk-tip">'+tip+'</p>':'')+'</div></div>'+
    '<div class="bk-leaf bk-b bk-work"><div class="bk-plate"><span>At the cabin</span></div>'+
    frameStudy(rack?.kind)+'<h2>'+right+'</h2><p>'+frameHint+' '+task+'</p>'+divider+
    '<div class="bk-recipe"><div>'+recipe+'</div>'+
    '<div>'+icon('leather')+'Buckskin × '+pack.leather+icon('fur')+'Dressed fur × '+pack.fur+'</div></div></div>'
}
