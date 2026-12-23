import type {Speaker} from '../folk/talk'
import {merchants,isMerchant,shut} from '../survival/merchants'
import {stock} from '../survival/barter'
import {floodsAt} from '../crossing/land'
import {riverState} from '../crossing/basin'
import {icon} from './icons'
import {subjects,type Choice} from '../survival/activities'
import type {Hazard,JourneyWarning} from '../survival/journey'
import type {Site} from '../survival/sites'
import type {Play} from '../survival/play'
import type {Day} from '../survival/day'
import {gameName,signName,freshness} from '../survival/hunt'
import {stockReport} from '../survival/larder'
import {atRun} from '../survival/furwork'
import {keeps,cureHours} from '../survival/trapline'
import {huntControl} from './hunting'
import {pool} from '../survival/fishing'
import {message,$,mobile} from '../input'
import './context.css'

// After steering, some touch browsers deliver a release without the
// compatibility click. Accept a tap on release, leaving pan gestures native.
export function actionTaps(panel:HTMLElement){
  let start:Touch|undefined,button:HTMLButtonElement|null,scroll:number
  panel.addEventListener('touchstart',e=>{
    button=(e.target as Element).closest('button')
    start=button&&e.changedTouches.length===1?e.changedTouches[0]:undefined
    scroll=panel.scrollTop
  },{passive:true})
  const moved=(t:Touch)=>!start||start.identifier!==t.identifier||
    Math.hypot(t.clientX-start.clientX,t.clientY-start.clientY)>10||panel.scrollTop!==scroll
  panel.addEventListener('touchmove',e=>{
    if(moved(e.changedTouches[0]))start=undefined
  },{passive:true})
  panel.addEventListener('touchcancel',()=>{start=undefined})
  panel.addEventListener('touchend',e=>{
    if(!button||!e.cancelable)return
    e.preventDefault()
    const end=e.changedTouches[0]
    const tap=!moved(end)&&button.contains(document.elementFromPoint(end.clientX,end.clientY))
    start=undefined
    if(tap)button.click()
  },{passive:false})
}

const glyph:Record<Site['kind'],string>={larder:'larder',run:'snare',hideFrame:'hideFrame',tracks:'tracks',animal:'deer',carcass:'deer',fish:'rod',bundle:'wood',haul:'log',tree:'axe',windfall:'axe',branches:'branches',mushrooms:'mushroom',berries:'berry',
  trade:'satchel',log:'log',trunk:'axe',fire:'fire',chest:'chest',bed:'bed',bench:'bench',pile:'wood',rack:'wood',
  journey:'trail',door:'door',exit:'door',water:'thirst',block:'axe'}
const verbs:Record<string,string>={
  larder:'larder',smokeHare:'driedHare',dryBerries:'driedBerries',dryMushrooms:'driedMushrooms',
  setSnare:'snare',setBox:'boxTrap',baitTrap:'berry',checkTrap:'tracks',takeCatch:'hare',packTrap:'satchel',
  prepareHide:'leather',preparePelt:'fur',finishHide:'smoke',sewLining:'lining',aim:'aim',reload:'shot',dress:'knife',roastHareMeat:'hare',fish:'rod',clean:'fish',roast:'fish',smoke:'smoke',dry:'smoke',drop:'log',pack:'satchel',strike:'tent',cover:'tent',roll:'bed',sticks:'branches',hew:'axe',chest:'chest',fuel:'wood',warm:'hand',boil:'pot',cook:'food',sit:'bench',out:'wind',fill:'drink',rest:'fatigue'}
const casting={idle:'To the bank',cast:'Casting',wait:'Watch the float',bite:'Set hook',haul:'Pulling in',land:'Landing trout'}
const hazards:Record<Hazard,[string,string]>={
  warmth:['Cold','Warm up'],thirst:['Thirst','Drink water'],hunger:['Hunger','Eat'],fatigue:['Exhaustion','Rest']
}

function trailWarning(day:Day,{risks,lethal,injury}:JourneyWarning){
  const warning=document.createElement('div')
  warning.className='trail-warning'
  warning.setAttribute('role','alert')
  const first=risks[0]
  const advice=hazards[first][1]+' first if you can.'
  let consequence=day.away?'You may reach the bridge with little strength left.':'You may arrive with little strength left.'
  if(lethal)consequence='You could die on the trail.'
  else if(!day.away&&day.body.danger)consequence='You’re in no shape to set out.'
  else if(!day.away&&risks.some(k=>k!=='fatigue'))consequence='You may have to turn back, losing the time spent walking.'
  else if(injury)consequence='You could lose health along the way.'
  warning.innerHTML='<strong>'+icon(first)+risks.map(k=>hazards[k][0]).join(' · ')+'</strong>'+
    '<p>'+consequence+' '+advice+'</p>'
  return warning
}

function subject(site:Site,day:Day){
  if(site.kind==='trade'&&isMerchant(site.id))return merchants[site.id].name
  if(site.run){
    const trap=atRun(day,site.run)
    return trap?trap.kind==='boxTrap'?'Box trap':'Cord snare':'Hare run'
  }
  if(site.quarry)return site.print?signName(site.quarry):gameName(site.quarry)
  if(site.bank)return site.bank.name
  if(site.drop)return site.drop.item==='log'?'Log':site.drop.item==='wood'?'Firewood':'Kindling'
  if(site.camp)return site.kind==='bed'?site.camp.cover?'Canvas shelter':'Wool bedroll':'Campfire'
  if(site.id.startsWith('wrack-'))return 'Driftwood'
  if(site.id==='return')return 'Cabin woods'
  if(site.id==='bedroll')return 'Trail shelter'
  if(site.id==='fork')return 'Fork cache'
  if(site.id==='landing')return 'Canoe landing'
  if(site.id==='winterPost')return 'Wintering post'
  if(site.kind==='fire')return day.inside?'Hearth':'Campfire'
  return subjects[site.kind]
}
function detail(site:Site,day:Day){
  if(site.kind==='trade'&&isMerchant(site.id))return shut(day,site.id)?'Closed':'Open · '+merchants[site.id].hours
  if(site.run){
    const trap=atRun(day,site.run)
    return !trap?site.run.name:trap.status==='caught'?'Hare caught':trap.status==='spent'?'Spoiled':
      trap.status==='sprung'?'Sprung':trap.bait?'Baited':'Set'
  }
  if(site.kind==='hideFrame'){
    const r=day.line.rack
    return r?(r.kind==='hide'?'Deer':'Hare')+(r.dry===1?' · Dry':' · '+Math.floor(r.dry*100)+'%'):'Empty'
  }
  if(site.print)return freshness(site.print)+(site.print.dash?' · Fleeing':'')
  if(site.quarry){
    const a=day.wildlife[site.quarry.range.id]
    return a.down>=0?'Fallen game':a.flee?'Fleeing':a.alert>.32?'Alert':a.speed?'Moving':'Feeding'
  }
  if(site.bank)return pool(day,site).sign
  if(site.drop)return 'On the ground · '+site.drop.count
  if(site.camp&&site.kind==='bed')return site.camp.cover?'Under cover':'Open air'
  if(site.id==='outbound')return 'Eastern trail'
  if(site.id==='return')return 'Western trail'
  if(site.id==='narrows')return day.reach.level>=floodsAt?'Narrows flooded':'Narrows'
  if(site.id==='ford')return day.reach.level>=floodsAt?'Ford flooded':'Ford'
  const {fuel,embers}=site.camp?.fire??day.fire
  if(site.kind==='fire')return fuel?(fuel<14?'Dying fire':fuel<60?'Kindling':Math.round(fuel/60)+' h fuel'):(embers?'Embers':'Unlit')
  if(site.kind==='windfall')return 'One log'
  if(site.kind==='tree'){
    const hits=day.stores.records[site.id]||0
    return hits?hits+' of 3 cuts':''
  }
  if(site.kind==='larder'){
    const {ready,raw}=stockReport(day,day.stores.larder)
    const n=ready+raw
    return n?n+(n===1?' portion':' portions'):'Empty'
  }
  if(site.kind==='pile'||site.kind==='rack')return (site.kind==='pile'?day.stores.pile:day.stores.chest.wood)+' pieces'
  return ''
}

export function context(day:Day,play:Play,choose:()=>void,close:()=>void,talk:(who:Speaker)=>void){
  // The long stretch between the two walks is compressed. Trace the
  // passage on an ink sketch while the clock and exposure continue.
  const itinerary=document.createElement('aside')
  itinerary.id='passage'
  const trail='M47 28c24 7 26-15 51-10s15 24 55 10 46-26 62-13 24 14 36 8'
  itinerary.innerHTML=`<small></small>
    <svg viewBox="0 0 300 48" aria-hidden="true">
      <path d="M5 36h33M10 35V22l12-9 12 9v13h-9v-9h-6v9M6 22l16-13 16 13m-8-8V8h3v9M12 26h4m-4 4h4m13-4h4m-4 4h4"/>
      <path d="M260 29l8-13 8 10 9-15 10 16m-36 6q6-4 12 0t12 0 12 0m-34 6q6-4 12 0t12 0 10 0"/>
      <path d="${trail}" stroke-dasharray="2 5" opacity=".65"/>
      <path d="${trail}" pathLength="1" stroke-dasharray="1"/>
    </svg><span></span>`
  const route=itinerary.querySelector<SVGPathElement>('svg path:last-child')!
  const direction=itinerary.querySelector('small')!
  const distance=itinerary.querySelector('span')!
  const prompt=document.createElement('button')
  prompt.id='interact'
  prompt.innerHTML='<span class="verb"></span><span class="caption"><small></small><span></span></span><kbd>E</kbd><i></i>'
  $('tasks').after(itinerary,prompt)
  const small=prompt.querySelector('small')!,line=prompt.querySelector('.caption span')!,stamp=prompt.querySelector('.verb')!
  const progress=prompt.querySelector('i')!
  let next=0,last='',sites:Site[]=[],options:Choice[]=[]
  const hunting=huntControl(day,play,()=>{next=0;update()})
  const greet=(answer=false)=>day.away?play.crossing().outer?.greet(answer):undefined
  let neighbour:Speaker|undefined,introduced:string|undefined
  const familiar=(who:Speaker)=>introduced===who.person.name||!!day.conversations[who.person.name]
  function speak(){
    const who=greet(true)
    if(!who)return
    if(familiar(who)){talk(who);return}
    play.acknowledge(who.bearing)
    introduced=who.person.name
    message(introduced+' · '+who.occupation)
    next=0;update()
  }
  function action(){
    if(play.active?.id==='aim'){
      if(play.hunt.stage==='idle')play.cancel()
      else if(play.hunt.stage==='aim')play.hunt.fire()
      update();return
    }
    if(play.active){
      if(!play.fishing.strike())play.cancel()
      update();return
    }
    scan()
    if(!sites.length)return speak()
    if(neighbour||sites[0]?.run||sites.length>1||options.length>1||sites[0].kind==='journey'||sites[0].bank)choose()
    else if(options[0])play.start(options[0],sites[0])
  }
  function scan(){
    sites=play.nearby()
    neighbour=greet()
    if(neighbour?.person.name!==introduced)introduced=undefined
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
    const travelling=active?.id==='travel'
    document.body.classList.toggle('journeying',travelling)
    if(travelling){
      const label=day.away?'West · Cabin woods':'East · High Water'
      const time=Math.ceil((1-play.progress)*active.minutes!)+' min remaining'
      if(direction.textContent!==label)direction.textContent=label
      if(distance.textContent!==time)distance.textContent=time
      route.style.strokeDashoffset=String((day.away?-1:1)*(1-play.progress))
    }
    hunting(!!site?.quarry)
    prompt.hidden=!task&&!neighbour
    if(!task){
      if(!neighbour){last='';return}
      const known=familiar(neighbour)
      const verb=known?'Talk':'Greet',label=known?neighbour.person.name:neighbour.occupation
      if(last!==verb+label){
        last=verb+label
        prompt.className=''
        stamp.innerHTML=icon('hand')
        small.textContent=label;line.textContent=verb
        prompt.setAttribute('aria-label',verb+' · '+label)
      }
      return
    }
    const several=!active&&(options.length>1||sites.length>1||!!neighbour)
    const angling=active?.id==='fish'
    const stage=play.fishing.stage
    const strike=angling&&stage==='bite'
    const aiming=active?.id==='aim',h=play.hunt
    const ready=aiming&&h.stage==='aim'
    const aimVerb=ready?(h.clear?'Fire':'Lower'):h.stage==='shot'?'Firing':h.stage==='lower'?'Lowering':'Raising gun'
    const worksite=site?.run||site?.kind==='hideFrame'
    const workLabel=site?.run?(task.reason?'Inspect':task.name.split(' · ')[0]):day.line.rack?.dry===1?'Finish skin':'Work hides'
    const title=!active&&site?.kind==='trade'?'Trade':aiming?aimVerb:angling?casting[stage]:active?(sleep?'Sleeping':active.name.split(' · ')[0]):worksite?workLabel:site?.bank?'Fish':site?.quarry?task.name.split(' · ')[0]:several?'Actions':site?.kind==='journey'?'Read trail sign':task.name
    const reason=several||site?.bank||site?.kind==='journey'?undefined:task.reason
    const aimState=ready?(h.clear?(h.steady?'Steady':'Unsteady'):'No clear shot'):site?.quarry?gameName(site.quarry):''
    const sub=aiming?aimState:strike?'A bite!':active?'Stop':site?.quarry?subject(site,day):site?.bank?detail(site,day):reason||(site?[subject(site,day),detail(site,day)].filter(Boolean).join(' · '):'')
    const trap=site?.run&&atRun(day,site.run)
    const mark=aiming?'aim':strike?'fish':active?'stop':trap?trap.kind:site?.quarry&&!site.print?site.quarry.range.species:site?glyph[site.kind]:'hand'
    const key=title+sub+mark
    if(key!==last){
      last=key
      prompt.classList.toggle('angling',angling)
      prompt.classList.toggle('bite',strike||ready&&h.steady)
      prompt.classList.toggle('aiming',aiming)
      prompt.classList.toggle('working',!!active)
      prompt.classList.toggle('blocked',!active&&!!reason)
      stamp.innerHTML=icon(mark);small.textContent=sub;line.textContent=title
      prompt.setAttribute('aria-label',title+' · '+sub)
    }
    if(active){next=0;progress.style.transform='scaleX('+play.progress+')'}
  }
  function list(el:HTMLElement){
    const panel=document.createElement('section')
    panel.id='verbs'
    actionTaps(panel)
    el.append(panel)
    // Targets can walk away, fires burn down and the same journey can
    // become dangerous while reading. Refresh the visible choices only
    // when their terms change. Always resolve the chosen action afresh.
    let current:Site,signature='',minute=-1
    function terms(list:Choice[]){
      return JSON.stringify(list.map(t=>[t.id,t.name,t.reason,t.minutes,t.warning]))
    }
    function locate(site:Site){
      return play.nearby().find(t=>t.kind===site.kind&&t.id===site.id)
    }
    function refresh(){
      const now=Math.floor(day.body.minutes)
      if(now===minute&&!current.quarry)return
      minute=now
      const site=locate(current)
      if(!site)return close()
      const index=sites.indexOf(current)
      sites[index]=site
      const list=play.tools.choices(site,'menu')
      const key=detail(site,day)+terms(list)
      current=site
      if(key===signature)return
      const top=panel.scrollTop
      const focus=panel.contains(document.activeElement)?(document.activeElement as HTMLElement).dataset.action:undefined
      render(index,list)
      if(focus)panel.querySelector<HTMLButtonElement>('[data-action="'+focus+'"]')?.focus({preventScroll:true})
      panel.scrollTop=top
    }
    function render(index:number,list=play.tools.choices(sites[index],'menu')){
      const site=current=sites[index]
      minute=Math.floor(day.body.minutes)
      signature=detail(site,day)+terms(list)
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
      let number=0
      function pick(id:string,name:string,mark:string,run:()=>void,reason?:string){
        const b=document.createElement('button')
        b.className='pick'+(reason?' blocked':'')
        b.dataset.action=id
        number++
        b.innerHTML=icon(mark)+'<span>'+name+(reason?'<small>'+reason+'</small>':'')+'</span>'+
          (number<=9?'<kbd>'+number+'</kbd>':'')
        b.onclick=()=>reason?message(reason):run()
        panel.append(b)
      }
      const travel=list[0]
      if(site.kind==='trade'&&isMerchant(site.id)){
        const note=document.createElement('p')
        note.textContent=shut(day,site.id)??merchants[site.id].keeper
        panel.append(note)
      }else if(site.kind==='trade'){
        const s=stock(day),note=document.createElement('p')
        const greeting=day.air.hour<6||day.air.hour>=20?'“Still on the road at this hour?”':
          day.air.rain>.2?'“Mind the damp. Keep that powder dry.”':'“Good to see a face on the west trail.”'
        note.textContent=greeting+'  '+s.shot+' charges · '+s.bread+' hardtack'+
          (s.left?' · Resupply in '+Math.ceil(s.left/60)+' h':'')
        panel.append(note)
      }else if(site.run||site.kind==='hideFrame'){
        const note=document.createElement('p')
        const set=site.run&&atRun(day,site.run),r=day.line.rack
        if(site.run){
          note.textContent=!set?'Allow a few quiet hours. Bait a box with berries to draw a hare sooner.':
            set.status==='caught'?'Dress within '+Math.max(1,Math.ceil((set.caught+keeps-day.body.minutes)/60))+' h. Leave room for meat and a pelt.':
            set.status==='spent'?'The catch spoiled. Clear the trap to use it again.':
            set.status==='sprung'?(set.noted==='taken'?'Give the run two days to recover.':'Tripped and empty.'):
            'Leave the run quiet. Visit each day to check your catch.'
        }else note.textContent=!r?'Scrape and stretch one skin at a time. Smoke it with firewood once dry.':
          r.dry===1?'Ready to soften and smoke. Bring one piece of firewood.':
          'Allow about '+cureHours(r.kind)+' hours in fair weather. Wet or freezing days take longer.'
        panel.append(note)
      }else if(site.kind==='animal'&&travel?.id==='aim'&&!travel.reason){
        const note=document.createElement('p')
        note.textContent=mobile?'Wait for Steady, then tap Fire. Tap Lower to let it pass.':'Wait for Steady, then press E to fire. Press Q to lower the gun.'
        panel.append(note)
      }else if(site.bank&&!travel?.reason){
        const note=document.createElement('p')
        note.textContent='When the float dips, '+(mobile?'tap Set hook.':'press E to set the hook.')
        panel.append(note)
      }else if(travel?.warning){
        panel.querySelector('small')!.textContent=detail(site,day)+' · '+travel.minutes+' min'
        panel.append(trailWarning(day,travel.warning))
        // Enter and the usual trail shortcut (1) must never accept a risk.
        pick('stay','Stay here','back',close)
      }else if(site.kind==='journey'||site.id==='ford'||site.id==='narrows'){
        const note=document.createElement('p')
        note.textContent=site.kind==='water'?riverState(day.reach.level,site.id==='narrows'):
          day.away?'Follow the west trail back to your woods. Cross the little bridge to reach the cabin.':
          'The ford rises after rain. Take the upstream bridge when the water covers the red bands. Open River sketch in the pause menu to see the country beyond.'
        panel.append(note)
      }
      let onRack=false
      for(const [i,task] of list.entries()){
        if(!!task.rackSize!==onRack){
          onRack=!!task.rackSize
          const mark=document.createElement('small')
          mark.className='fire-course'
          mark.textContent=onRack?'Preserve on the rack':'By the fire'
          panel.append(mark)
        }
        pick(task.id,task.name,verbs[task.id]||(task.id==='watch'?site.quarry!.range.species:site.run?atRun(day,site.run)?.kind||'snare':glyph[site.kind]),()=>{
          const target=locate(site)
          if(!target)return close()
          const choices=play.tools.choices(target,'menu')
          if(terms(choices)!==terms(list)){
            sites[index]=target
            render(index,choices)
            return
          }
          close();play.start(choices[i],target)
        },task.reason)
      }
      // Leave all existing interaction shortcuts in their usual order.
      if(neighbour)pick('talk','Talk · '+(familiar(neighbour)?neighbour.person.name:neighbour.occupation),'hand',()=>{
        if(greet()?.person.name!==neighbour?.person.name)return close()
        const who=greet(true)
        if(who)talk(who)
        else close()
      })
      panel.scrollTop=0
    }
    if(!sites.length)scan()
    if(!sites.length)return close()
    render(0)
    return refresh
  }
  return {update,action,list,refresh(){next=0;update()}}
}
