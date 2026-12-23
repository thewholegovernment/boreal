import {$,field,message} from '../input'
import type {Day} from './day'
import type {Play} from './play'
import type {Journal} from './save'
import {hud} from '../ui/hud'
import {book} from '../ui/book'
import {menu,type Screen} from '../ui/menus'
import {camping} from '../ui/camping'
import {plan} from '../ui/expedition'
import {speakTo} from '../ui/conversation'
import type {Speaker} from '../folk/talk'
import {market} from '../ui/market'
import {trade,type Merchant} from './market'
import {context} from '../ui/context'

export function fieldKit(day:Day,play:Play,saves:Journal,show:(which?:string)=>void){
  document.body.classList.add('survival')
  $('full').hidden=true
  $('menu').title='Pause (Esc)'
  $('menu').setAttribute('aria-label','Pause')
  const main=document.querySelector('main')!
  const el=document.createElement('div')
  el.id='folio';el.hidden=true;el.setAttribute('role','dialog')
  el.setAttribute('aria-modal','true')
  const counter=document.createElement('div')
  counter.id='market';counter.hidden=true
  document.body.append(counter)
  let merchant:Merchant|undefined
  const {body}=day
  let screen:Screen|undefined,title=false
  const history:Screen[]=[]
  let refreshPanel:(()=>void)|void
  let refreshIn=0
  // Settings and help belong to the pause/title screens. A map opened
  // from Pause is the same live map as the keyboard shortcut.
  const paused=()=>title||screen==='new'||screen==='pause'||screen==='settings'||screen==='guide'||screen==='death'
  const shortcuts:Record<string,Screen>={KeyI:'satchel',KeyC:'status',KeyM:'chart',Escape:'pause'}
  const display=hud(day,open)
  let speaker:Speaker|undefined
  const prompt=context(day,play,()=>open('action'),close,who=>{speaker=who;open('conversation')})
  main.append(el)
  function close(){
    if(speaker){speaker=undefined;play.events.changed()}
    play.showPitch()
    show()
    history.length=0
    refreshPanel=undefined
    title=false;screen=undefined;el.hidden=true
    el.replaceChildren()
    counter.hidden=true
    counter.replaceChildren()
    merchant=undefined
    document.body.classList.remove('managing')
    display()
    prompt.refresh()
  }
  function back(){
    const previous=history.pop()
    if(previous)open(previous,true)
    else if(!title&&screen!=='death')close()
  }
  function submit(action:'begin'|'continue'|'save'|'developer'|'leave'){
    if(action==='developer'){
      close();show('dev');return
    }
    if(action==='begin'){
      const ok=saves.begin()
      close();message(ok?'September · A new morning':saves.error)
    }else if(action==='continue'){
      if(saves.resume())close()
      else message(saves.error)
    }else{
      const ok=saves.save()
      if(ok&&action==='leave'){play.cancel(true);open('title')}
      else message(ok?'Journey saved':saves.error)
    }
  }
  function open(next:Screen,returning=false){
    if(play.active&&!['pause','sleep','chest','settings','guide','chart','death'].includes(next)){
      message('Finish or stop your work first');return
    }
    if(next==='title'||next==='death'){
      title=next==='title';history.length=0
    }else if(screen&&!returning&&(next==='expedition'||next==='new'||next==='settings'||next==='guide'||next==='chart'))history.push(screen)
    if(next==='death'){
      play.showPitch()
      speaker=merchant=undefined
      counter.hidden=true
      counter.replaceChildren()
      document.body.classList.remove('clean')
    }
    refreshPanel=undefined
    refreshIn=.25
    screen=next
    document.body.classList.add('managing')
    $('message').style.opacity='0'
    show()
    el.replaceChildren()
    el.hidden=false;el.dataset.screen=next
    el.setAttribute('aria-label',next)
    if(next==='market'){
      if(!merchant)return close()
      const id=merchant
      el.hidden=true;counter.hidden=false
      refreshPanel=market(counter,day,id,close,play.events.changed,offer=>{
        close()
        if(offer.id==='warm'){
          play.start({id:'stove',name:'Warming by the stove',clip:'fire-palms',work:'warm',minutes:30},
            {id:'stove',kind:'bench',x:349.43,z:971.5,stand:{x:349.52,z:970.32,yaw:-.08}})
          return
        }
        const eat=offer.id==='stew',drink=offer.id==='ale'||offer.id==='cider'
        play.start({id:'service',name:offer.name,clip:eat?'eat-stew':drink?'drink-cup':'gesture-equipment',
          speed:eat||drink?1.3:1.7,cue:eat?'taste':drink?'sip':'settle bag',effect:()=>trade(day,id,offer,1).message})
      })
    }
    else if(next==='satchel'||next==='status'||next==='chest')refreshPanel=book(el,next,day,play,saves,close,open)
    else if(next==='expedition'){
      const {x,z}=play.root.position
      refreshPanel=plan(el,day,saves,!day.away&&(day.inside||Math.hypot(x+4,z)<10),back)
    }
    else if(next==='camp')refreshPanel=camping(el,day,play,close)
    else if(next==='conversation'){
      if(!speaker)return close()
      speakTo(el,day,speaker,play.crossing().outer?.residents()??[],close)
    }
    else if(next==='action')refreshPanel=prompt.list(el)
    else refreshPanel=menu(el,next,day,saves,{open,close,back,submit,sleep:n=>{
      if(body.danger)return message(body.danger)
      close();play.start(play.tools.sleep(n),play.sleepingSite??play.sites.find(t=>t.kind==='bed'))
    }})
  }
  play.events.open=open
  play.events.market=id=>{merchant=id;open('market')}
  function action(){
    if(!screen&&$('panel').hidden&&!body.cause&&!field('free').checked)prompt.action()
  }
  $('menu').onclick=()=>open('pause')
  window.addEventListener('keydown',e=>{
    if(!$('panel').hidden||document.getElementById('animation-lab')||e.ctrlKey||e.altKey||e.metaKey)return
    if(screen){
      if(screen==='market'&&e.code!=='Escape'&&counter.contains(e.target as Node))return
      e.stopImmediatePropagation()
      if(e.repeat)return
      if(e.code==='Escape'||(e.code==='KeyB'&&screen==='camp')||shortcuts[e.code]===screen)back()
      else if((screen==='camp'||screen==='chart')&&(e.code==='ArrowLeft'||e.code==='ArrowRight')){
        el.querySelector<HTMLButtonElement>(e.code==='ArrowLeft'?'[data-prev]':'[data-next]')?.click()
        e.preventDefault()
      }
      else if((screen==='action'||screen==='camp'||screen==='conversation')&&/^Digit[1-9]$/.test(e.code))el.querySelectorAll<HTMLButtonElement>('.pick')[+e.key-1]?.click()
      else if(e.code==='ArrowDown'||e.code==='ArrowUp'||screen==='conversation'&&e.code==='Tab'){
        const all=Array.from(el.querySelectorAll<HTMLButtonElement>('button:not([disabled])'))
        const i=all.indexOf(document.activeElement as HTMLButtonElement)
        const forward=e.code==='ArrowDown'||e.code==='Tab'&&!e.shiftKey
        all[i<0?(forward?0:all.length-1):(i+(forward?1:-1)+all.length)%all.length]?.focus()
        e.preventDefault()
      }else if(e.code==='Enter'&&!el.contains(document.activeElement)){
        el.querySelector<HTMLButtonElement>('.selected,.pick:not(.blocked)')?.click()
        e.preventDefault()
      }
      return
    }
    if(e.code==='KeyQ'&&!field('free').checked&&!document.body.classList.contains('clean')){
      e.stopImmediatePropagation()
      if(!e.repeat){play.toggleHunt();prompt.refresh()}
      return
    }
    if(e.code==='KeyB'&&!field('free').checked&&!document.body.classList.contains('clean')){
      e.stopImmediatePropagation()
      if(!e.repeat)play.makeCamp()
      return
    }
    const next=shortcuts[e.code]
    if(next&&!document.body.classList.contains('clean')){
      e.stopImmediatePropagation()
      if(!e.repeat)open(next)
    }
  },true)
  el.addEventListener('click',e=>{if(e.target===el&&(screen==='action'||screen==='camp'||screen==='conversation'))close()})
  let lastAlert='',lastWet=false,weak=false,error=''
  return {
    get paused(){return paused()},get title(){return title},get screen(){return screen},
    action,open,close,
    update(dt=0){
      if(body.cause){
        if(!paused())open('death')
        return
      }
      if(screen){
        if(refreshPanel&&!paused()&&(refreshIn-=dt)<=0){
          refreshIn=.25
          refreshPanel()
        }
        return
      }
      display();prompt.update()
      const alert=body.danger||(body.warmth<40?'You are cold · Seek a fire':body.thirst>=78?'You need a drink':body.hunger>=81?'You are hungry':body.fatigue>=85?'You need sleep':'')
      const wet=body.wetness>50,dying=day.fire.fuel>0&&day.fire.fuel<14&&day.fireDistance<5
      if(saves.error&&saves.error!==error)message(saves.error)
      else if(alert&&alert!==lastAlert)message(alert)
      else if(day.spoiled){
        message(day.spoiled===1?'A portion spoiled in your pack':day.spoiled+' portions spoiled in your pack')
        day.spoiled=0
      }
      else if(wet&&!lastWet)message('Your clothes are wet')
      else if(dying&&!weak)message('The fire is dying')
      lastWet=wet;weak=dying;lastAlert=alert;error=saves.error
    }
  }
}
