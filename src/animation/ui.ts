import {showcases} from './equipment'
import type { Lab } from './lab'
import './ui.css'

const marks = {
  library:'M3 4h18v16H3z M9 4v16 M5.5 8h1m-1 4h1m-1 4h1',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6',
  close:'M5 5l14 14M5 19 19 5',
  settings:'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM18 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  hide:'M2 12Q12-2 22 12 12 26 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM3 3l18 18',
  studio:'M12 3 3 8v9l9 5 9-5V8ZM3 8l9 5 9-5M12 13v9',
  woodland:'M12 2 6 10h3l-6 8h18l-6-8h3ZM12 18v4',
  restart:'M4 11a8 8 0 1 1 2 7M4 5v6h6',
  back:'M5 5v14M19 5 9 12l10 7Z',
  next:'M19 5v14M5 5l10 7-10 7Z',
  loop:'M3 11V9a3 3 0 0 1 3-3h14m-3-3 3 3-3 3m4 4v2a3 3 0 0 1-3 3H4m3-3-3 3 3 3',
  play:'M6 4v16l13-8Z',
  pause:'M6 4h4v16H6zM14 4h4v16h-4z',
  person:'M14 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM6 20v-4a6 6 0 0 1 12 0v4M9 20v-5m6 5v-5',
  reset:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5M9 12h6m-3-3v6',
}
type Mark = keyof typeof marks
const icon=(name:Mark)=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${marks[name]}"/></svg>`
const button=(id:string,name:Mark,hint:string,caption='')=>
  `<button id="lab-${id}" title="${hint}" aria-label="${hint}">${icon(name)}${caption?`<span>${caption}</span>`:''}</button>`
const slider=(id:string,label:string,min:number,max:number,step:number)=>
  `<label for="lab-${id}">${label}<output id="lab-${id}-read"></output></label>
   <input id="lab-${id}" type="range" min="${min}" max="${max}" step="${step}">`
const toggle=(id:string,caption:string,title:string)=>
  `<button class="lab-switch" id="lab-${id}" title="${title}" aria-pressed="false">${caption}<i></i></button>`

const layout=`
  <div id="lab-view" aria-label="Drag to rotate. Pinch or scroll to zoom."></div>
  <header>
    ${button('library','library','Motion library')}
    <div class="lab-heading"><small id="lab-kind"></small><h2 id="lab-title"></h2></div>
    <div class="lab-pair" role="group" aria-label="Backdrop">
      ${button('studio','studio','Studio','Studio')}
      ${button('woodland','woodland','Woodland','Woodland')}
    </div>
    ${button('settings','settings','Camera and equipment')}
    ${button('hide','hide','Hide interface (H). Tap to restore.')}
    ${button('close','close','Return to game (Esc)','Exit')}
  </header>
  <div id="lab-shade" hidden></div>
  <aside id="lab-shelf" aria-label="Motion library">
    <div class="lab-mast">
      <div><svg aria-hidden="true"><use href="#peaks"/></svg> BOREAL</div>
      ${button('fold','close','Hide library')}
    </div>
    <div class="lab-catalogue"><h2>Animation lab</h2><output id="lab-count"></output></div>
    <div class="lab-query">${icon('search')}<input type="search" placeholder="Find a motion" id="lab-search" aria-label="Search motions" autocomplete="off" spellcheck="false"></div>
    <div class="lab-filter">
      <select id="lab-category" aria-label="Category"><option value="">All categories</option></select>
      <button id="lab-all" title="Play matching motions once with automatic equipment"></button>
    </div>
    <div id="lab-actions"></div>
  </aside>
  <aside id="lab-desk" aria-label="Camera and equipment">
    <div class="lab-caption">Camera ${button('fold-settings','close','Hide settings')}</div>
    ${slider('angle','Rotation',0,360,1)}
    ${slider('pitch','Pitch',0,80,1)}
    ${slider('zoom','Zoom',.55,8,.05)}
    <div class="lab-presets">
      ${button('closeup','person','Close-up view','Close-up')}
      ${button('reset','reset','Gameplay camera (R)','Gameplay')}
    </div>
    <div class="lab-caption lab-divider">Character</div>
    <label for="lab-gear">Equipment</label>
    <select id="lab-gear"></select>
    <button id="lab-showcase" hidden></button>
    ${toggle('blend','Blend transitions','Blend the current pose into the next motion')}
    ${toggle('debug','Skeleton & targets','Show joints and pose targets')}
    <label for="lab-jump">Inspect event</label>
    <select id="lab-jump"></select>
    <label for="lab-follow">Play next</label>
    <select id="lab-follow"><option value="">No transition queued</option></select>
    <p id="lab-mini-stats"></p>
  </aside>
  <footer>
    <div class="lab-track">
      <output id="lab-elapsed" for="lab-time"></output>
      <div class="lab-rail">
        <div id="lab-ticks" aria-hidden="true"></div>
        <input id="lab-time" aria-label="Playback position" type="range" min="0" step="any">
      </div>
      <span id="lab-duration"></span>
    </div>
    <div class="lab-controls">
      ${button('restart','restart','Restart motion')}
      ${button('back','back','Previous frame (←)')}
      ${button('play','pause','Pause (Space)')}
      ${button('next','next','Next frame (→)')}
      ${button('loop','loop','Loop motion (L)')}
      <select id="lab-speed" aria-label="Playback speed"></select>
      <span id="lab-event"></span>
      <output id="lab-stats"></output>
    </div>
  </footer>`

const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v))
const angle=(a:number)=>(a%360+360)%360
const timeText=(seconds:number)=>seconds.toFixed(2)+' s'
function write(node:HTMLElement,value:string){
  if(node.textContent!==value)node.textContent=value
}
function pressed(node:HTMLElement,value:boolean){
  if(node.getAttribute('aria-pressed')!==String(value))node.setAttribute('aria-pressed',String(value))
}
// A dragged camera can stop between range steps. Don't write a rounded
// value to each slider every frame while it sits there.
const readings=new WeakMap<HTMLInputElement,number>()
function range(node:HTMLInputElement,value:number){
  if(readings.get(node)===value)return
  readings.set(node,value)
  node.value=String(value)
  node.style.setProperty('--read',(value-Number(node.min))/(Number(node.max)-Number(node.min))*100+'%')
}

export function controls(lab:Lab) {
  const root=document.createElement('div')
  root.id='animation-lab'
  root.setAttribute('role','region')
  root.setAttribute('aria-label','Animation playground')
  root.innerHTML=layout
  document.body.append(root)
  const el=<T extends HTMLElement=HTMLElement>(id:string)=>root.querySelector<T>('#lab-'+id)!
  const input=(id:string)=>el<HTMLInputElement>(id)
  const select=(id:string)=>el<HTMLSelectElement>(id)
  const view=el('view'),shelf=el('shelf'),desk=el('desk'),shade=el('shade')
  const search=input('search'),category=select('category'),actions=el('actions')
  const time=input('time'),elapsed=el('elapsed'),play=el('play'),speed=select('speed'),gear=select('gear')
  const stats=el('stats'),miniStats=el('mini-stats'),event=el('event')
  const small=matchMedia('(max-width:960px), (max-height:570px)')
  const abort=new AbortController()
  const signal=abort.signal
  const initial={angle:lab.angle,pitch:lab.pitch,zoom:lab.zoom}
  let clean=false,library=!small.matches,settings=!small.matches
  let active='',playing:boolean|undefined
  const updateViewport=()=>{
    const {x,y,width,height}=view.getBoundingClientRect()
    if(width && height)lab.viewport(x,y,width,height)
  }
  function arrange(){
    root.classList.toggle('lab-clean',clean)
    shelf.hidden=!library
    desk.hidden=!settings
    shade.hidden=!small.matches||(!library&&!settings)
    for(const [key,on] of [['library',library],['settings',settings]] as const){
      pressed(el(key),on)
      el(key).setAttribute('aria-expanded',String(on))
    }
    updateViewport()
  }
  function dismiss(){
    library=false;settings=false;arrange()
  }
  function openLibrary(show:boolean){
    if(small.matches)settings=false
    library=show;arrange()
    if(show)revealSelection()
  }
  el('library').setAttribute('aria-controls','lab-shelf')
  el('settings').setAttribute('aria-controls','lab-desk')
  el('library').onclick=()=>openLibrary(!library)
  el('fold').onclick=()=>openLibrary(false)
  el('settings').onclick=()=>{
    if(small.matches)library=false
    settings=!settings;arrange()
  }
  el('fold-settings').onclick=()=>{settings=false;arrange()}
  shade.onclick=dismiss
  const toggleHud=()=>{
    clean=!clean
    if(small.matches)library=settings=false
    arrange()
  }
  el('hide').onclick=toggleHud
  el('close').onclick=()=>lab.close()
  el('studio').onclick=()=>{lab.woodland=false;refresh()}
  el('woodland').onclick=()=>{lab.woodland=true;refresh()}
  small.addEventListener('change',()=>{library=settings=!small.matches;arrange()},{signal})
  const resize=new ResizeObserver(updateViewport)
  resize.observe(view)
  window.addEventListener('resize',updateViewport,{signal})

  const groups=new Map<string,typeof lab.clips[number][]>()
  for(const clip of lab.clips){
    if(!groups.has(clip.category)){
      groups.set(clip.category,[])
      category.add(new Option(clip.category,clip.category))
    }
    groups.get(clip.category)!.push(clip)
  }
  const follow=select('follow')
  for(const [name,clips] of groups){
    const group=document.createElement('optgroup')
    group.label=name
    for(const clip of clips)group.append(new Option(clip.name,clip.id))
    follow.append(group)
  }
  follow.onchange=()=>{
    lab.nextClip=follow.value
    if(lab.nextClip){
      lab.loop=false
      if(lab.time>=lab.clip.duration)lab.seek(0)
      lab.playing=true
    }
    if(small.matches)dismiss()
    refresh()
  }
  const rows=new Map<string,HTMLButtonElement>()
  function revealSelection(){
    const selected=rows.get(lab.clip.id)
    if(selected && library)selected.scrollIntoView({block:'nearest'})
  }
  const all=el<HTMLButtonElement>('all'),showcase=el('showcase')
  function playResults(){
    lab.sequence([...rows.keys()])
    if(small.matches)dismiss()
    refresh()
  }
  all.onclick=playResults
  const equipmentGroup=document.createElement('optgroup')
  equipmentGroup.label='Equipment'
  for(const [id,set] of Object.entries(showcases)){
    equipmentGroup.append(new Option(set.name[0].toUpperCase()+set.name.slice(1),'gear/'+id))
  }
  category.append(equipmentGroup)
  showcase.onclick=()=>{
    category.value='gear/'+lab.equipment
    search.value=''
    catalogue()
    playResults()
  }
  function catalogue(){
    rows.clear()
    const words=search.value.toLowerCase().trim().split(/\s+/)
    const list=document.createDocumentFragment()
    const filter=category.value.startsWith('gear/')?showcases[category.value.slice(5)]:undefined
    for(const [name,clips] of groups){
      if(!filter && category.value && category.value!==name)continue
      const matches=clips.filter(c=>{
        if(filter&&!filter.includes(c))return false
        const text=[c.name,c.category,c.id,c.category==='Flintlock'?'rifle long gun':'',...(c.events??[]).map(e=>e.name)].join(' ').toLowerCase()
        return words.every(word=>text.includes(word))
      })
      if(!matches.length)continue
      const section=document.createElement('section')
      const heading=document.createElement('h3')
      heading.textContent=name
      section.append(heading)
      for(const clip of matches){
        const row=document.createElement('button')
        row.dataset.clip=clip.id
        row.setAttribute('aria-current',String(clip.id===lab.clip.id))
        const caption=document.createElement('span')
        caption.textContent=clip.name
        const duration=document.createElement('time')
        duration.textContent=clip.duration.toFixed(1)+'s'
        row.append(caption,duration)
        row.onclick=()=>{
          lab.choose(clip.id)
          if(small.matches)dismiss()
          refresh()
        }
        section.append(row)
        rows.set(clip.id,row)
      }
      list.append(section)
    }
    if(!rows.size){
      const none=document.createElement('p')
      none.textContent='No matching motions.'
      const clear=document.createElement('button')
      clear.textContent='Clear filters'
      clear.onclick=()=>{search.value=category.value='';catalogue();revealSelection()}
      list.append(none,clear)
    }
    all.disabled=!rows.size
    all.textContent='▶ Play '+rows.size
    actions.replaceChildren(list);actions.scrollTop=0
    write(el('count'),rows.size===lab.clips.length?rows.size+' motions':rows.size+' of '+lab.clips.length)
  }
  catalogue()
  category.onchange=search.oninput=catalogue
  search.onkeydown=e=>{
    if(e.key==='Enter')rows.values().next().value?.click()
  }
  for(const name of lab.gear){
    const label=name.replace(/[-_]/g,' ').replace(/^./,c=>c.toUpperCase())
    gear.add(new Option(name==='long-gun'?'Long gun (rifle)':label,name))
  }
  gear.onchange=()=>{lab.equip(gear.value);refresh()}
  for(const v of [.1,.25,.5,.75,1,1.25,1.5,2])speed.add(new Option(v+'×',String(v)))
  speed.onchange=()=>{lab.speed=Number(speed.value)}
  for(const key of ['debug','blend','loop'] as const){
    el(key).onclick=()=>{lab[key]=!lab[key];refresh()}
  }
  function togglePlay(){
    if(!lab.playing && lab.time>=lab.clip.duration-.00001)lab.seek(0)
    lab.playing=!lab.playing
    refresh()
  }
  const frame=(direction:number)=>{
    lab.playing=false
    lab.seek(clamp(lab.time+direction/30,0,lab.clip.duration))
    refresh()
  }
  el('back').onclick=()=>frame(-1)
  el('next').onclick=()=>frame(1)
  el('restart').onclick=()=>{lab.seek(0);lab.playing=true;refresh()}
  play.onclick=togglePlay
  time.onpointerdown=()=>{lab.playing=false}
  time.oninput=()=>{lab.playing=false;lab.seek(Number(time.value));refresh()}
  const reset=()=>{
    lab.angle=24;lab.pitch=40;lab.zoom=1;refresh()
  }
  el('reset').onclick=reset
  el('closeup').onclick=()=>{Object.assign(lab,initial);lab.angle=lab.clip.view??initial.angle;refresh()}
  const sliders=(['angle','pitch','zoom'] as const).map(key=>{
    const node=input(key),read=el(key+'-read')
    node.oninput=()=>{lab[key]=Number(node.value);refresh()}
    return {key,node,read}
  })

  // Chromium can suppress the next synthetic click after a quick orbit.
  // Resolve a tap on release. Let drags in the library scroll normally.
  for(const bar of [root]){
    let tap:HTMLButtonElement|null=null,x=0,y=0
    bar.addEventListener('touchstart',e=>{
      tap=e.touches.length===1 && e.target instanceof Element ? e.target.closest('button') : null
      if(tap){x=e.touches[0].clientX;y=e.touches[0].clientY}
    },{passive:true})
    bar.addEventListener('touchmove',e=>{
      if(tap&&Math.hypot(e.touches[0].clientX-x,e.touches[0].clientY-y)>9)tap=null
    },{passive:true})
    bar.addEventListener('touchcancel',()=>{tap=null})
    bar.addEventListener('touchend',e=>{
      const button=tap
      tap=null
      if(!button || e.touches.length || !e.cancelable)return
      if(e.cancelable)e.preventDefault()
      const end=e.changedTouches[0]
      if(button.contains(document.elementFromPoint(end.clientX,end.clientY)))button.click()
    },{passive:false})
  }

  const pointers=new Map<number,{x:number,y:number}>()
  view.onpointerdown=e=>{
    if(clean || e.button!==0)return
    view.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  }
  view.onpointermove=e=>{
    const p=pointers.get(e.pointerId)
    if(!p)return
    const other=[...pointers.values()].find(item=>item!==p)
    if(other){
      const before=Math.hypot(other.x-p.x,other.y-p.y)
      if(before>10)lab.zoom=clamp(lab.zoom*Math.hypot(other.x-e.clientX,other.y-e.clientY)/before,.55,8)
    } else {
      lab.angle=angle(lab.angle-(e.clientX-p.x)*.55)
      lab.pitch=clamp(lab.pitch+(e.clientY-p.y)*.32,0,80)
    }
    p.x=e.clientX;p.y=e.clientY
  }
  view.onlostpointercapture=e=>pointers.delete(e.pointerId)
  view.onclick=()=>{if(clean)toggleHud()}
  view.onwheel=e=>{
    e.preventDefault()
    lab.zoom=clamp(lab.zoom*Math.exp(-.0015*e.deltaY),.55,8)
  }
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return
    const target=e.target
    if(e.key==='Escape'){
      if(e.repeat)return
      if(clean)toggleHud()
      else if(!shade.hidden)dismiss()
      else if(target===search && search.value){search.value='';catalogue()}
      else lab.close()
    } else if(target instanceof HTMLSelectElement || target===search)return
    else if(e.code==='Space'){if(!e.repeat)togglePlay()}
    else if(e.code==='KeyH'){if(!e.repeat)toggleHud()}
    else if(e.code==='KeyL'){if(!e.repeat)el('loop').click()}
    else if(e.code==='KeyR')reset()
    else if(e.code==='Slash'){
      clean=false;openLibrary(true);search.focus();search.select()
    } else if(target instanceof HTMLInputElement && target!==time)return
    else if(e.key==='ArrowLeft'||e.code==='Comma')frame(-1)
    else if(e.key==='ArrowRight'||e.code==='Period')frame(1)
    else return
    e.preventDefault();e.stopPropagation()
  },{capture:true,signal})

  const kind=el('kind'),title=el('title'),duration=el('duration')
  const jump=select('jump'),ticks=el('ticks')
  jump.onchange=()=>{
    if(!jump.value)return
    lab.seek(Number(jump.value))
    lab.playing=false
    jump.selectedIndex=0
    if(small.matches)dismiss()
    refresh()
  }
  const flags=['debug','blend','loop','woodland'] as const
  const buttons=flags.map(key=>({key,node:el(key)}))
  const studio=el('studio')
  function refresh(){
    if(active!==lab.clip.id){
      rows.get(active)?.setAttribute('aria-current','false')
      active=lab.clip.id
      rows.get(active)?.setAttribute('aria-current','true')
      write(title,lab.clip.name)
      const cues=lab.clip.events??[]
      jump.disabled=!cues.length
      jump.replaceChildren(new Option(cues.length?'Jump to cue':'No events',''))
      ticks.replaceChildren()
      for(const cue of cues){
        const seconds=cue.at*lab.clip.duration
        jump.add(new Option(timeText(seconds)+' · '+cue.name,String(seconds)))
        const mark=document.createElement('i')
        mark.style.left=cue.at*100+'%'
        ticks.append(mark)
      }
      time.max=String(lab.clip.duration)
      readings.delete(time)
      write(duration,timeText(lab.clip.duration))
      revealSelection()
    }
    if(playing!==lab.playing){
      playing=lab.playing
      play.innerHTML=icon(playing?'pause':'play')
      play.title=playing?'Pause (Space)':'Play (Space)'
      play.setAttribute('aria-label',play.title)
    }
    write(stats,lab.stats);write(miniStats,lab.stats);write(event,lab.event)
    write(elapsed,timeText(lab.time))
    range(time,lab.time)
    if(lab.loop&&lab.total+lab.queue.length)lab.nextClip=''
    const progress=lab.total?(lab.total-lab.queue.length)+' / '+lab.total+' · ':''
    write(kind,progress+lab.clip.category)
    const set=showcases[lab.equipment]
    if(showcase.hidden===!!set)showcase.hidden=!set
    if(set)write(showcase,'Play all '+set.name+' motions')
    if(follow.value!==lab.nextClip)follow.value=lab.nextClip
    if(gear.value!==lab.equipment)gear.value=lab.equipment
    if(Number(speed.value)!==lab.speed)speed.value=String(lab.speed)
    for(const {node,key} of buttons)pressed(node,lab[key])
    pressed(studio,!lab.woodland)
    for(const {node,key,read} of sliders){
      const value=lab[key]
      range(node,value)
      write(read,key==='zoom'?value.toFixed(2)+'×':Math.round(value)+'°')
    }
  }
  arrange()
  refresh()
  return {refresh,dispose(){
    abort.abort();resize.disconnect();root.remove()
  }}
}
