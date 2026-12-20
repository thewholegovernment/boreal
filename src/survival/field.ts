import {$,message} from '../input'
import type {Day} from './day'
import type {Play} from './play'
import {subjects,type Choice} from './activities'
import type {Site} from './sites'
import type {journal} from './save'
import {items,food,type Food,type Item} from './supplies'

export function fieldKit(day:Day,play:Play,saves:ReturnType<typeof journal>,release:()=>void){
  const kit=document.createElement('div')
  kit.id='kit'
  const summary=document.createElement('div')
  summary.id='readout'
  const list=document.createElement('div')
  list.id='listing';list.hidden=true
  $('tasks').after(kit,summary,list)
  const s=day.body
  let locked=false,paused=false,target:Site|undefined,choices:Choice[]=[]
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
    locked=['title','new','death'].includes(name)
    if(!locked)button(list,'Close',close)
    if(name==='title'){
      list.append('BOREAL')
      if(saves.pending)button(list,'Continue · '+saves.description,()=>{if(saves.resume())close();else message(saves.error)})
      button(list,'New game',()=>open('new'))
      return
    }
    if(name==='new'){
      list.append(saves.pending?'Replace the current journey?':'An autumn morning')
      button(list,'Begin',()=>{close();if(!saves.begin())message(saves.error)})
      button(list,'Back',()=>open('title'))
      return
    }
    if(name==='sleep'){
      for(const n of [60,240,480,day.morning])button(list,n===day.morning?'Sleep to dawn':'Sleep '+n/60+' h',()=>{close();play.start(play.tools.sleep(n))})
    }else if(name==='chest'||name==='satchel'){
      const st=day.stores
      list.append(st.weight.toFixed(1)+' / '+st.capacity+' kg')
      for(const k of Object.keys(items) as Item[]){
        if(name==='chest'){
          for(const deposit of [false,true]){
            const n=(deposit?st.pack:st.chest)[k]
            if(n)for(const count of new Set([1,n]))button(list,(deposit?'Store ':'Take ')+count+' '+items[k].name,()=>{
              message(st.transfer(k,count,deposit));saves.save();open(name)
            })
          }
        }else if(st.pack[k]){
          const label=(st.equipped[k]?'✓ ':'')+items[k].name+' ×'+st.pack[k]
          if(k in food)button(list,label,()=>{close();play.start(play.tools.meal(k as Food))})
          else if(st.canEquip(k))button(list,label,()=>{message(st.equip(k));saves.save();open(name)})
          else list.append(label)
        }
      }
      if(name==='satchel'){
        button(list,'Drink · '+day.water,()=>{close();play.start(play.tools.sip())})
        button(list,'Save',()=>message(saves.save()?'Journey saved':saves.error))
        button(list,'Main menu',()=>{saves.save();open('title')})
      }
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
    if(locked){e.stopImmediatePropagation();return}
    if(e.code==='KeyI')paused?close():open('satchel')
    if(e.code==='Escape'&&paused){e.stopImmediatePropagation();close()}
  },true)
  let prev=''
  return {get paused(){return paused},action,open,close,update(){
    if(s.cause){
      if(!paused){open('death');list.textContent=s.cause+' after '+Math.floor(s.minutes/60)+' hours';button(list,'Start again',()=>open('new'))}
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
