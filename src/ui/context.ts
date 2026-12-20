import {icon} from './icons'
import {subjects,type Choice} from '../survival/activities'
import type {Site} from '../survival/sites'
import type {Play} from '../survival/play'
import type {Day} from '../survival/day'
import {message,$} from '../input'
import './context.css'

const glyph:Record<Site['kind'],string>={tree:'axe',branches:'branches',mushrooms:'mushroom',berries:'berry',
  log:'log',trunk:'axe',fire:'fire',chest:'chest',bed:'bed',bench:'bench',pile:'wood',rack:'wood',
  door:'door',exit:'door',water:'thirst',block:'axe'}
const verbs:Record<string,string>={fuel:'wood',warm:'hand',boil:'pot',cook:'food',sit:'bench',out:'wind',fill:'drink',rest:'fatigue'}
function subject(site:Site,day:Day){
  if(site.kind==='fire')return day.inside?'Hearth':'Campfire'
  return subjects[site.kind]
}
function detail(site:Site,day:Day){
  const {fuel,embers}=day.fire
  if(site.kind==='fire')return fuel?(fuel<14?'Dying fire':fuel<60?'Kindling':Math.round(fuel/60)+' h fuel'):(embers?'Embers':'Unlit')
  if(site.kind==='tree'){
    const hits=day.stores.records[site.id]||0
    return hits?hits+' of 3 cuts':''
  }
  if(site.kind==='pile'||site.kind==='rack')return (site.kind==='pile'?day.stores.pile:day.stores.chest.wood)+' pieces'
  return ''
}

export function context(day:Day,play:Play,choose:()=>void,close:()=>void){
  const prompt=document.createElement('button')
  prompt.id='interact'
  prompt.innerHTML='<span class="verb"></span><span class="caption"><small></small><span></span></span><kbd>E</kbd><i></i>'
  $('tasks').after(prompt)
  const small=prompt.querySelector('small')!,line=prompt.querySelector('.caption span')!,stamp=prompt.querySelector('.verb')!
  const progress=prompt.querySelector('i')!
  let next=0,last='',sites:Site[]=[],options:Choice[]=[]
  function action(){
    if(play.active){play.cancel();return}
    scan()
    if(!sites.length)return
    if(sites.length>1||options.length>1)choose()
    else if(options[0])play.start(options[0],sites[0])
  }
  function scan(){
    sites=play.nearby()
    options=sites.length?play.tools.choices(sites[0]):[]
  }
  // A secondary thumb must work while steering. Cancel the compatibility
  // click too, since it would land on the newly opened action sheet.
  prompt.addEventListener('touchstart',e=>{
    e.preventDefault()
    action()
  },{passive:false})
  prompt.onclick=action
  function update(){
    const active=play.active,t=performance.now()
    if(!active&&t>=next){
      next=t+70;scan()
    }
    const first=sites[0]
    const task=active||options[0]
    const site=active?play.site:first
    const sleep=active?.id==='sleep'
    document.body.classList.toggle('asleep',sleep)
    prompt.hidden=!task
    if(!task){last='';return}
    const several=!active&&(options.length>1||sites.length>1)
    const title=active?(sleep?'Sleeping':active.name.split(' · ')[0]):several?'Actions':task.name
    const sub=active?'Stop':task.reason&&!several?task.reason:site?[subject(site,day),detail(site,day)].filter(Boolean).join(' · '):''
    const mark=active?'stop':site?glyph[site.kind]:'hand'
    const key=title+sub+mark
    if(key!==last){
      last=key
      prompt.classList.toggle('working',!!active)
      prompt.classList.toggle('blocked',!active&&!several&&!!task.reason)
      stamp.innerHTML=icon(mark);small.textContent=sub;line.textContent=title
      prompt.setAttribute('aria-label',title+' · '+sub)
    }
    if(active){next=0;progress.style.transform='scaleX('+play.progress+')'}
  }
  function list(el:HTMLElement){
    const panel=document.createElement('section')
    panel.id='verbs'
    el.append(panel)
    function render(index:number){
      const site=sites[index]
      const list=play.tools.choices(site)
      panel.innerHTML='<header><div><small>'+ (detail(site,day)||'Nearby')+'</small><h2>'+subject(site,day)+'</h2></div><button aria-label="Close">'+icon('close')+'</button></header>'
      panel.querySelector('button')!.onclick=close
      if(sites.length>1){
        const c=document.createElement('button')
        c.className='another'
        const n=(index+1)%sites.length
        c.innerHTML='Also nearby &nbsp; · &nbsp; '+subject(sites[n],day)+icon('right')
        c.onclick=()=>render(n)
        panel.append(c)
      }
      list.forEach((task,i)=>{
        const b=document.createElement('button')
        b.className='pick'+(task.reason?' blocked':'')
        b.dataset.action=task.id
        b.innerHTML=icon(verbs[task.id]||glyph[site.kind])+'<span>'+task.name+(task.reason?'<small>'+task.reason+'</small>':'')+'</span><kbd>'+(i+1)+'</kbd>'
        b.onclick=()=>{
          if(task.reason){message(task.reason);return}
          close();play.start(task,site)
        }
        panel.append(b)
      })
      panel.scrollTop=0
    }
    if(!sites.length)scan()
    if(sites.length)render(0)
    else close()
  }
  return {update,action,list,refresh(){next=0;update()}}
}
