import type * as T from 'three'
import {cycleSound,volumeName} from '../sound'
import {$,message,mobile} from '../input'
import {hud} from '../ui/hud'
import {icon} from '../ui/icons'
import {exchange,history,line,note,span,stamp,supplies} from '../ui/expedition'
import {gameURL,stations,ford,trailhead,hollow} from '../survival/expedition'
import {distance} from '../survival/camp'
import {food,type Food} from '../survival/supplies'
import type {Day} from '../survival/day'
import type {Choice} from '../survival/activities'
import type {Journal} from '../survival/save'
import type {Stand} from '../survival/sites'
import type {fieldwork} from './work'
import {district,path} from './land'
import {section,hazards,hours,profile,terminus} from './itinerary'
import {weatherNames} from '../climate'
import './trail.css'

export function trail(p:T.Vector3,day:Day,saves:Journal,work:ReturnType<typeof fieldwork>,
    follow:(dir:number)=>void,release:()=>void){
  const {expedition:r,body:s,env,stores}=day,{pack}=stores
  document.body.classList.add('survival','trek')
  for(const id of ['keys','light','full'])$(id).hidden=true
  $('menu').title='Trail journal'
  $('menu').setAttribute('aria-label','Trail journal')
  const display=hud(day,()=>packView())
  const main=document.querySelector('main')!
  main.insertAdjacentHTML('beforeend',`<button id="interact" hidden></button>
    <button id="walk">${icon('trail')}<span></span></button><div id="folio" role="dialog" aria-modal="true" hidden></div>`)
  const walk=$('walk'),use=$('interact'),el=$('folio'),place=$('tasks')
  place.innerHTML='<div></div><small></small>'
  let speed=1,last='',moving=0,previous='',stopped=-2,dead=false,back=close
  const campIndex=()=>r.camps.findIndex(c=>distance(c,p)<5.65)
  const home=()=>distance(p,trailhead)<4
  function stop(){moving=0;follow(0)}
  function close(){
    release()
    el.hidden=true;el.replaceChildren()
    document.body.classList.remove('managing')
  }
  function open(title:string,exit=close,kicker='Day '+day.days+'  ·  '+stamp(env.hour)+'  ·  '+Math.round(day.air.temperature)+' °C'){
    stop();release()
    back=exit
    el.hidden=false
    document.body.classList.remove('clean')
    document.body.classList.add('managing')
    el.setAttribute('aria-label',title)
    $('message').style.opacity='0'
    return note(el,kicker,title,exit)
  }
  function actionLine(side:HTMLElement,task:Choice,symbol:string,stand?:Stand,hint=''){
    const btn=line(side,task.name,()=>{
      if(work.begin(task,stand))close()
    },task.id,symbol,task.reason||hint)
    btn.disabled=!!task.reason
  }
  function bank(side:HTMLElement){
    for(const t of work.water())actionLine(side,t,'thirst',work.shore())
  }
  function packView(){
    if(work.active)return message('Finish or stop your work first')
    const {a,b}=open('Trail provisions')
    a.innerHTML=supplies(day)
    const drink=work.tools.sip()
    actionLine(a,drink,'thirst')
    for(const k of Object.keys(food) as Food[])if(pack[k])actionLine(a,work.tools.meal(k),'hunger',undefined,'× '+pack[k])
    b.innerHTML=`<h3>${s.thermal} · ${Math.round(s.wetness)}% wet</h3>
      <p>Health ${Math.round(s.health)} · Warmth ${Math.round(s.warmth)}<br>Hunger ${Math.round(s.hunger)} · Thirst ${Math.round(s.thirst)}<br>Fatigue ${Math.round(s.fatigue)} · Stamina ${Math.round(s.stamina)}</p>
      <p>${weatherNames[env.weather]} · Sunset ${stamp(env.sunset)}<br>Kindling × ${pack.branches} · Tinder × ${pack.tinder}</p>`
    for(const k of ['coat','lining'] as const)if(pack[k])line(b,(stores.equipped[k]?'Remove ':'Wear ')+(k==='coat'?'coat':'lining'),()=>{
      stores.equip(k);s.insulation=stores.insulation;saves.save();packView()
    },k,'warmth')
    line(b,'Trail journal',journal,'journal','trail')
    if(campIndex()>=0)line(b,'Camp',camp,'camp','tent')
  }
  function camp(){
    const i=campIndex(),c=r.camps[i]
    if(!c)return
    const site=stations[i],fire=c.fire,stored=Object.values(c.stock).reduce((a,n)=>a+n,0)
    const bed={x:c.x,z:c.z,yaw:Math.PI/2},pit={x:c.x,z:c.z+.83,yaw:0}
    const {a,b}=open(site.name)
    a.innerHTML='<h3>'+(c.cover?'Under canvas':c.bed?'Open bedroll':'Stone ring')+'</h3>'
    line(a,'Open cache',()=>{back=camp;exchange(el,day,saves,c.stock,site.name,camp)},'cache','satchel',
      stored+(stored===1?' item':' items'),true)
    const pitch=work.shelter(c)
    actionLine(a,pitch,'tent',{...pit,yaw:Math.PI},pitch.minutes+' min')
    if(c.bed){
      for(const n of new Set([day.morning,240,480])){
        const task=work.tools.sleep(n)
        task.name=n===day.morning?'Sleep until dawn':'Sleep '+(n/60)+' hours'
        actionLine(a,task,'fatigue',bed,stamp(env.hour+n/60))
      }
    }
    if(i===ford)line(a,'Walk to water',()=>{
      const x=-5.84
      if(work.begin({id:'shore',name:'To the river'},{x,z:0,yaw:Math.PI/2},action))close()
    },'water','thirst')
    a.insertAdjacentHTML('beforeend','<p>'+(c.bed?'Cold, hunger or thirst can wake you early. ':'')+
      (i===hollow?'Carry the hides west for trade or winter clothing.':i===ford?'Refill here before the climb.':'You can leave gear and food here for the return.')+'</p>')
    b.innerHTML='<h3>'+(fire.fuel?'Fire · '+Math.ceil(fire.fuel)+' min fuel':fire.embers?'Embers':'Cold ashes')+'</h3>'+
      '<p>Wood × '+pack.wood+' · Kindling × '+pack.branches+' · Tinder × '+pack.tinder+'</p>'
    const options=work.fire(c)
    for(const t of options)if(['light','fuel','warm'].includes(t.id))actionLine(b,t,'warmth',pit)
    if(!(r.brush&(1<<i)))actionLine(b,work.gather(i),'branches',{x:c.x-1.41,z:c.z+1.76,yaw:Math.PI},'12 min')
    for(const t of options)if(!['light','fuel','warm'].includes(t.id))actionLine(b,t,t.id==='boil'?'thirst':'warmth',pit)
    line(b,'Eat & drink',packView,'provisions','hunger')
  }
  function embark(dir:number,confirmed=false){
    const i=campIndex(),dest=dir===1?terminus:trailhead.x
    const from=p.x,time=hours(day,from,dest),east=dir>0
    const risks=confirmed?[]:hazards(day,from,dest)
    if(!confirmed&&i>=0&&r.camps[i].bed)risks.push('Bedding still pitched at '+stations[i].name)
    if(risks.length){
      const {a,b}=open(east?'The road east':'The walk home')
      a.innerHTML='<h3>'+section(from,dest)+' m · About '+span(time)+'</h3>'+profile(from)+
        '<p class="caution">'+risks.join(' · ')+'</p><p>At this pace you would arrive around '+stamp(env.hour+time)+
        ' without stops. Sunset is at '+stamp(env.sunset)+'.</p>'
      b.innerHTML=supplies(day)+'<p>You can stop at any ring. Exhaustion and exposure can be fatal.</p>'
      line(b,'Stay here',close,'stay','tent', '',true)
      line(b,east?'Risk the journey':'Risk the walk home',()=>embark(dir,true),'risk','trail')
      return
    }
    const begin=()=>{r.heading=dir;moving=dir;follow(dir)}
    if(Math.abs(p.z-path(p.x))>1.1){
      if(i<0&&!home()&&!(Math.abs(p.z)<2&&Math.abs(p.x)<8)){message('Step onto the trail first');return}
      if(!work.rejoin(dir,begin))return
    }else begin()
    close()
  }
  function journal(){
    if(work.active)return message('Finish or stop your work first')
    const {a,b}=open('Trail journal')
    const dir=r.heading,goal=dir>0?terminus:trailhead.x
    const off=p.z-path(p.x)
    a.innerHTML='<h3>'+(dir>0?'East Hollow':'Western Spruce')+' · '+section(p.x,goal)+' m</h3>'+profile(p.x)+
      '<p>About '+span(hours(day,p.x,goal))+' on foot · Sunset '+stamp(env.sunset)+'</p>'+
      (Math.abs(off)>1.1?'<p>Trail lies '+Math.round(Math.abs(off))+' m '+(off>0?'north':'south')+' along the valley.</p>':'')+
      '<p>Follow the trail to the next ring. Steer to stop. Fill your canteen at Gravel Ford. Return west on foot.</p>'+history(day)
    if(p.x<terminus-1.5)line(b,'Walk east',()=>embark(1),'east','trail','East Hollow',dir===1)
    if(p.x>trailhead.x+2)line(b,'Walk west',()=>embark(-1),'west','trail','Home',dir===-1)
    if(home())line(b,'Back to cabin',arrive,'return','tent')
    if(campIndex()>=0)line(b,'Camp & cache',camp,'camp','tent')
    line(b,'Eat & drink',packView,'provisions','hunger')
    line(b,'Travel pace',()=>{speed=speed===1?3:1;journal()},'pace','clock',speed+'× playback')
    line(b,'Sound',()=>{cycleSound();journal()},'volume','wind',volumeName())
    line(b,'Fullscreen',()=>$('full').click(),'fullscreen','sun')
    line(b,'Save & return to title',()=>{
      if(saves.save())location.replace(gameURL('title'))
      else message(saves.error)
    },'title','satchel')
    b.insertAdjacentHTML('beforeend',(mobile?'':'<p>T · Follow &nbsp; E · Use &nbsp; I · Eat &nbsp; M · Journal</p>')+'<p>Faster playback speeds up time, weather and exertion equally.</p>')
  }
  function arrive(){
    if(!home())return
    const {a,b}=open('Western Spruce')
    a.innerHTML='<h3>'+(r.reached?'East Hollow & back':'Cabin trail')+'</h3>'+profile(p.x)+
      '<p>'+Math.round(r.walked)+' m walked · '+span((s.minutes-r.started)/60)+' away</p>'+history(day)
    b.innerHTML=supplies(day)+'<p>Deer hides × '+pack.hide+' · Hare pelts × '+pack.pelt+'</p>'+
      (r.camps.some(c=>c.bed)?'<p class="caution">Your bedding will stay on the trail.</p>':'')
    line(b,'Return to cabin',()=>{
      if(!r.out||!home())return
      r.out=false;if(r.reached)r.trips++
      if(saves.save())location.replace(gameURL('home'))
      else{r.out=true;if(r.reached)r.trips--;message(saves.error)}
    },'home','tent','',true)
    line(b,'Stay on trail',close,'stay','trail')
  }
  function action(){
    if(!el.hidden)return
    if(work.active){work.cancel('Stopped');return}
    if(home())return r.walked<4?journal():arrive()
    if(campIndex()>=0)return camp()
    if(work.waterNear){
      const {a,b}=open('Running water')
      a.innerHTML=supplies(day)+'<p>Refill here. You can boil the water over a steady fire.</p>'
      bank(b)
      if(Math.abs(p.x)<8&&Math.abs(p.z)<2)line(b,'Walk to ford camp',()=>{
        const c=r.camps[ford]
        if(work.begin({id:'shore',name:'To camp'},{x:c.x,z:path(c.x),yaw:-Math.PI/2},camp))close()
      },'ford','tent')
      return
    }
    journal()
  }
  walk.onclick=()=>moving?stop():embark(r.heading)
  use.onclick=action
  $('menu').onclick=journal
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return
    if(!el.hidden||['Escape','Backquote','KeyM','KeyT','KeyC','KeyI','KeyB'].includes(e.code)){
      e.stopImmediatePropagation()
      if(e.repeat)return
      if(!el.hidden){
        if(e.code==='Escape')back()
      }else if(document.body.classList.contains('clean'))document.body.classList.remove('clean')
      else if(e.code==='KeyT'&&!walk.hidden)walk.click()
      else if(e.code==='KeyI'||e.code==='KeyC')packView()
      else if(e.code==='KeyB')action()
      else if(e.code==='Escape'&&work.active)work.cancel('Stopped')
      else journal()
    }
  },true)
  function update(y:number,grade:number,auto:number){
    if(s.cause){
      if(!dead){
        dead=true
        document.body.classList.remove('clean')
        const {a,b}=open('Journey ended',()=>{},'Day '+day.days+' · '+stamp(env.hour))
        el.querySelector<HTMLButtonElement>('header button')!.hidden=true
        a.innerHTML='<h3>'+s.cause+'</h3><p>'+Math.round(r.walked)+' m walked · '+span((s.minutes-r.started)/60)+' away</p>'
        line(b,'Continue last save',()=>location.reload(),'reload','tent')
        line(b,'Return to title',()=>location.replace(gameURL('title')),'title','trail')
      }
      return
    }
    if(!el.hidden)return
    display()
    const i=campIndex(),atHome=home(),water=work.waterNear
    moving=auto
    const stopIndex=atHome?-1:i>=0?i:-2
    if(stopIndex!==stopped&&stopIndex!==-2){
      const end=atHome?trailhead:stations[i]
      if(!auto||Math.abs(p.x-end.x)<.35){
        if(i===hollow){r.reached=true;r.heading=-1}
        if(atHome)r.heading=1
        if(auto){stop();message(atHome?'Western Spruce · Home trail':stations[i].name+' · Stone ring')}
        stopped=stopIndex
        saves.save()
      }
    }else if(stopIndex===-2)stopped=-2
    const destination=moving||r.heading
    const off=Math.abs(p.z-path(p.x))>1.1
    const direction=destination===1?'east':'west'
    const label=work.active?'Stop':atHome?r.walked<4?'Trail journal':'Home trail':i>=0?'Camp & cache':water?'Water':''
    const area=i>=0?stations[i].name:district(p.x,p.z,y)
    const subtitle=Math.round(y)+' m · '+(water?'Wading':i>=0?'Camp':day.ridge>.55?'Exposed':grade>.075?'Climbing':grade<-.075?'Descending':
      off?'Off trail':direction==='east'?'Eastbound':'Westbound')
    const caption=moving?'Stop'+(speed>1?' · '+speed+'×':''):'Walk '+direction
    const text=[label,area,subtitle,caption,work.active?.name].join('|')
    if(text!==last){
      place.firstElementChild!.textContent=area
      place.lastElementChild!.textContent=subtitle
      use.hidden=!label
      use.innerHTML=icon(water?'thirst':work.active?'close':'tent')+'<span class="caption"><small>'+
        (work.active?.name??area)+'</small>'+label+'</span><kbd>E</kbd><i></i>'
      use.classList.toggle('working',!!work.active)
      walk.lastElementChild!.textContent=caption
      walk.setAttribute('aria-pressed',String(!!moving))
      last=text
    }
    walk.hidden=!!work.active||off&&i<0&&!atHome&&!(water&&Math.abs(p.z)<2&&Math.abs(p.x)<8)
    if(work.active)use.querySelector('i')!.style.transform='scaleX('+work.progress()+')'
    const warning=saves.error||s.danger||(s.warmth<38?'Seek a fire':s.thirst>76?'You need water':s.hunger>80?'You need food':s.fatigue>85?'You need sleep':'')
    if(warning&&warning!==previous)message(warning)
    else if(day.spoiled){message('Food spoiled in your pack');day.spoiled=0}
    previous=warning
  }
  return {action,update,get paused(){return !el.hidden},get speed(){return speed}}
}
