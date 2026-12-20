import {$,message} from '../input'
import type {Day} from './day'
import type {Play} from './play'
import {subjects,type Choice} from './activities'
import type {Site} from './sites'
import {food,type Food,type Item} from './supplies'

export function fieldKit(day:Day,play:Play,release:()=>void){
  const kit=document.createElement('div')
  kit.id='kit'
  const summary=document.createElement('div')
  summary.id='readout'
  const list=document.createElement('div')
  list.id='listing';list.hidden=true
  $('tasks').after(kit,summary,list)
  const s=day.body
  let paused=false,target:Site|undefined,choices:Choice[]=[]
  function button(el:HTMLElement,label:string,fn:()=>void){
    const btn=document.createElement('button')
    btn.textContent=label;btn.onclick=fn;el.append(btn)
  }
  function close(){
    paused=false;list.hidden=true;release()
  }
  function open(name:string){
    if(play.active&&!['sleep','chest'].includes(name))return
    release()
    paused=true;list.hidden=false
    list.replaceChildren()
    button(list,'Close',close)
    if(name==='sleep'){
      for(const n of [60,240,480,day.morning])button(list,n===day.morning?'Sleep to dawn':'Sleep '+n/60+' h',()=>{close();play.start(play.tools.sleep(n))})
    }else if(name==='chest'){
      for(const k of Object.keys(day.stores.chest) as Item[]){
        if(day.stores.chest[k])button(list,k+' ×'+day.stores.chest[k],()=>{
          day.stores.chest[k]--;day.stores.pack[k]++;open(name)
        })
      }
    }else if(name==='satchel'){
      for(const k of Object.keys(food) as Food[])if(day.stores.pack[k])button(list,k+' ×'+day.stores.pack[k],()=>{close();play.start(play.tools.meal(k))})
      button(list,'Drink · '+day.water,()=>{close();play.start(play.tools.sip())})
    }else for(const t of play.nearby())for(const c of play.tools.choices(t)){
      button(list,subjects[t.kind]+' · '+c.name+(c.reason?' — '+c.reason:''),()=>{
        if(c.reason)return message(c.reason)
        close();play.start(c,t)
      })
    }
  }
  play.events.open=open
  function action(){
    if(paused||s.cause)return
    if(play.active)return play.cancel()
    if(!target)return
    if(choices.length>1||play.nearby().length>1)open('action')
    else if(choices[0])play.start(choices[0],target)
  }
  window.addEventListener('keydown',e=>{
    if($('panel').hidden===false||document.getElementById('animation-lab'))return
    if(e.code==='KeyI')paused?close():open('satchel')
    if(e.code==='Escape'&&paused){e.stopImmediatePropagation();close()}
  },true)
  let prev=''
  return {get paused(){return paused},action,open,close,update(){
    if(s.cause){
      if(!paused){open('death');list.textContent=s.cause+' after '+Math.floor(s.minutes/60)+' hours';button(list,'Start again',()=>location.reload())}
      return
    }
    const text='Day '+day.days+' · '+s.thermal+' · Health '+Math.round(s.health)+' · Stamina '+Math.round(s.stamina)+'\nHunger '+Math.round(s.hunger)+' · Thirst '+Math.round(s.thirst)+' · Fatigue '+Math.round(s.fatigue)
    if(summary.textContent!==text)summary.textContent=text
    target=play.nearby()[0]
    choices=target?play.tools.choices(target):[]
    const label=play.active?play.active.name+' · '+Math.floor(play.progress*100)+'%':target?subjects[target.kind]+' · '+choices[0]?.name:''
    if(label===prev&&kit.childNodes.length)return
    prev=label;kit.replaceChildren()
    button(kit,'Satchel',()=>open('satchel'))
    if(label)button(kit,'E · '+label,action)
  }}
}
