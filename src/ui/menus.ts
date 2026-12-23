import {prepaid,lodging as fee,money} from '../survival/market'
import {cycleSound,volumeName} from '../sound'
import {riverChart} from './chart'
import {icon} from './icons'
import {field,$,mobile} from '../input'
import type {Day} from '../survival/day'
import type {Journal} from '../survival/save'
import './menus.css'

export type Menu='title'|'new'|'pause'|'chart'|'settings'|'guide'|'sleep'|'death'
export type Screen=Menu|'market'|'expedition'|'satchel'|'status'|'chest'|'action'|'camp'|'conversation'
export const clock=(h:number)=>{
  const m=Math.round(h*60)%1440
  return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
}
export function duration(minutes:number){
  const hours=Math.floor(minutes/60),days=Math.floor(hours/24)
  return [days?days+(days===1?' day':' days'):'',hours%24+' h',Math.floor(minutes%60)+' min'].filter(Boolean).join('  ')
}
const mark=`<svg class="crest" viewBox="0 0 156 54" aria-hidden="true">
  <path d="M4 43h38l9-4m54 0 9 4h38M13 47h31m68 0h31"/>
  <circle cx="78" cy="16" r="6" fill="currentColor" stroke="none"/>
  <path d="M78 4v4M65 8l4 4m18 0 4-4M40 42l8-12 9 10m53-1 5-11 6 12" />
  <use href="#peaks" x="44" y="2" width="68" height="54"/>
</svg>`
const divider='<span class="brass-rule"></span>'
type Handlers={
  open:(screen:Screen)=>void,close:()=>void,back:()=>void,
  submit:(action:'begin'|'continue'|'save'|'developer'|'leave')=>void,
  sleep:(minutes:number)=>void
}

export function menu(el:HTMLElement,screen:Menu,day:Day,save:Journal,h:Handlers){
  if(screen==='chart')return riverChart(el,day,h.back,h.close)
  const pane=document.createElement('section')
  pane.className='wood-menu menu-'+screen
  el.append(pane)
  const title=(line:string,head:string)=>{
    pane.innerHTML='<div class="menu-kicker">'+line+'</div><h2>'+head+'</h2>'+divider
  }
  const paragraph=(copy:string)=>{
    const p=document.createElement('p')
    p.textContent=copy
    pane.append(p)
    return p
  }
  const choice=(label:string,action:()=>void,primary=false,symbol?:string)=>{
    const b=document.createElement('button')
    b.className='menu-choice'+(primary?' selected':'')
    b.innerHTML=(symbol?icon(symbol):'')+'<span>'+label+'</span>'
    b.onclick=action
    pane.append(b)
    return b
  }
  const back=()=>choice('Back',h.back,false,'back')
  const info=()=>choice('Field guide',()=>h.open('guide'))
  const settings=()=>choice('Settings',()=>h.open('settings'))
  if(screen==='title'){
    pane.innerHTML=mark+'<h1>BOREAL</h1><div class="menu-kicker">Northern frontier &nbsp; · &nbsp; 1765</div>'+divider
    if(save.pending){
      const b=choice('Continue',()=>h.submit('continue'),true)
      const small=document.createElement('small')
      small.textContent=save.description
      b.append(small)
    }
    choice('New game',()=>h.open('new'),!save.pending)
    info();settings()
    if(save.error)paragraph(save.error)
  }else if(screen==='new'){
    title('September 1765','An autumn morning')
    paragraph('The river runs east of your cabin. There is meat in the chest and a little dry wood under the eaves.')
    if(save.pending)paragraph('Beginning again replaces the current journey on this device.')
    choice(save.pending?'Replace save and begin':'Begin',()=>h.submit('begin'),true)
    info();back()
  }else if(screen==='pause'){
    title('Day '+day.days+'  ·  '+clock(day.env.hour),'Boreal')
    choice('Resume',h.close,true)
    choice('Save game',()=>h.submit('save'))
    choice('Overnight expedition',()=>h.open('expedition'))
    choice('River sketch',()=>h.open('chart'))
    info()
    settings().classList.add('tool-choice')
    choice('Developer',()=>h.submit('developer')).classList.add('tool-choice')
    choice('Save & return to title',()=>h.submit('leave'))
  }else if(screen==='death'){
    title('Your journey has ended',day.body.cause)
    paragraph('You survived '+duration(day.body.minutes)+'.')
    if(save.pending)choice('Continue last save',()=>h.submit('continue'),true)
    choice('Begin again',()=>h.open('new'),!save.pending)
  }else if(screen==='guide'){
    title('Field notes','Living here')
    const tips=[
      ['Travel', mobile?'Drag the stick to walk. Tap the runner to change pace. Pinch to zoom. Tap the action near an object.':'Move with WASD or arrows, hold Shift to run and scroll to zoom. Press E to work or choose an action.'],
      ['Tool care','When tools are worn they work more slowly. Tend them in your satchel for 20 minutes, even far from home. A threadbare coat can be mended the same way.'],
      ['Alderwick','Approach a villager at work or at rest. Choose Greet, then Talk. Ask again for details. Try a porter for the road home or a fisher for word of the river.'],
      ['Supplies', 'Open the satchel to eat, drink or equip gear. Tap the condition rings to check your health.'+(mobile?'':' Use I for the satchel and C for condition.')],
      ['Water & food','Follow the path east. Step off the bridge approach and down to the bank to fill the canteen. Boil water and roast venison over a flame.'],
      ['Hunting','Select the long gun in the cabin chest and choose Take kit. In your satchel choose Reload. Follow the south path past the berries. Read the hoofprints by the fir and look west into the meadow.'],
      ['Stalking','Choose Hunt'+(mobile?'':' (Q)')+' to tread softly. The arrow shows where your scent goes. Stay downwind. When game is in sight, take aim and wait for Steady. '+(mobile?'Tap Fire':'Press E to fire')+' once. Approach with a knife to dress the animal.'],
      ['Trapping','In the cabin chest, select a cord snare and take the kit. Follow the cabin bank upstream to the stump just above the pool. Set a snare or a box at the hare run. Leave it quiet. Check daily and bring your knife. See Satchel → Trapline.'],
      ['Fur lining','Use the hide frame left of the cabin door. Stretch a deer hide and a hare pelt in turn. Let each dry, then smoke it with firewood. Sew your buckskin and dressed fur into a lining. Equip it in the satchel.'],
      ['Fishing','Take the rod from the cabin chest. Before crossing the bridge, turn upstream a few paces. Look for rings in the water. Cast, then '+(mobile?'tap Set hook':'press E')+' when the float dips. Let quiet pools rest.'],
      ['Keeping fish','Clean your catch in the satchel with a knife. Roast it over a fire or smoke up to three at once outdoors. Feed the fire first. Smoked trout keeps for about twelve days in mild weather.'],
      ['Preserving','On a well-fed outdoor fire, smoke venison, hare or cleaned trout. Dry berries and chanterelles before the season ends in autumn. Dried berries also bait a box trap. Older ingredients give a shorter keeping time.'],
      ['Winter stores','Use the larder between the bed and hearth. Select food in the chest and choose Put by, or store food from the satchel. Cold slows spoilage. Winter stores estimates how many days of ready food you have.'],
      ['Firewood','Gather sticks for tinder and kindling. Chop bare, broken trees three times. Cut the trunk, then split each log on the spot or carry it to the block. Felled trees stay down.'],
      ['Windfalls','Try the woods beyond the bend west of home. Look for fallen spruce with a pale, jagged end. Trim it with your hatchet for one log. Wind and heavy snow bring down more wood over time. Four billets and kindling cover a night at the hearth.'],
      ['Camping','Take the bedroll and canvas from the cabin chest. Outdoors, choose Make camp from your satchel'+(mobile?'':' or press B')+'. Compare sites, then pitch. Bring tinder and sticks. Cut logs with a hatchet for extra fuel.'],
      ['Pine Bank','Take the path west behind the hide frame. At the bend follow blue cloth past the old pines. The trader buys skins for powder and ball, and smoked trout or dried berries for hardtack.'],
      ['High Water','Cross the cabin bridge and follow the path east to an ochre sign. Pack water, food and dry wood. Choose River sketch in the pause menu'+(mobile?'':' or press M')+' to study the crossings. On the regional map, select a name and walk from a nearby trail. At 3× the clock speeds up too. Steer to stop following. Choose Portage to return to the cabin trail.'],
      ['Tool care','When tools are worn they work more slowly. Tend them in your satchel for 20 minutes, even far from home. A threadbare coat can be mended the same way.'],
      ['Alderwick','At the south end of High Water, follow the road to the green. Sell preserved food at Moss’s, skins at the wharf and wood at the forge. The Moon Tavern serves stew and drink from 6 am to 10 pm. You can always warm up inside. Twelve pence make one shilling.'],
      ['East Hollow','Pause near your cabin and choose Overnight expedition. Take a bedroll and canvas, fill your canteen and prepare to walk back. The stone rings hold caches between trips.'],
      ['Shelter','Walk up to the front steps to enter. Feed the hearth before bed. Warming your hands dries wet clothes faster.']
    ]
    for(const [label,body] of tips){
      const p=document.createElement('p')
      p.innerHTML='<strong>'+label+'</strong> '+body
      pane.append(p)
    }
    back()
  }else if(screen==='settings'){
    title('Boreal','Settings')
    function cycle(label:string,key:string,values:string[],names=values){
      const input=field(key)
      const b=choice('',()=>{
        input.value=values[(values.indexOf(input.value)+1)%values.length]
        input.dispatchEvent(new Event(key==='scale'?'input':'change'))
        sync()
      })
      function sync(){b.innerHTML=label+'<em>'+ (names[values.indexOf(input.value)]??input.value)+' ›</em>'}
      sync()
    }
    const sound=choice('',()=>{cycleSound();syncSound()})
    function syncSound(){sound.innerHTML='Sound<em>'+volumeName()+' ›</em>'}
    syncSound()
    cycle('Detail','quality',['high','balanced','low'],['High','Balanced','Low'])
    cycle('Scale','scale',['0.65','0.8','0.9','1','1.2'],['65%','80%','90%','100%','120%'])
    const touch=field('mobile')
    const toggle=choice('',()=>{touch.checked=!touch.checked;touch.dispatchEvent(new Event('change'));sync()})
    function sync(){toggle.innerHTML='Touch controls<em>'+(touch.checked?'On':'Off')+' ›</em>'}
    sync()
    choice('Toggle fullscreen',()=>$('full').click())
    back()
  }else if(screen==='sleep'){
    const room=day.inTavern&&!day.inBedroll
    const lodging=room?'The Moon Tavern':day.away&&!day.inBedroll&&day.observer&&day.observer.z< -500?'Mirror Ponds lean-to':''
    const location=lodging||(day.inBedroll?day.sheltered?'Canvas shelter':'Open bedroll':day.away?'Trail shelter':'Cabin')
    title('','Sleep')
    const heading=pane.querySelector('.menu-kicker')!
    const conditions=paragraph('')
    let paid=room&&prepaid(day)
    // If a reservation just expired, show the new price before accepting a tap.
    function rest(minutes:number){
      if(paid&&!prepaid(day)){refresh();return}
      h.sleep(minutes)
    }
    let hours=8
    const control=document.createElement('div')
    control.className='rest-hours'
    control.innerHTML='<button aria-label="One hour less">'+icon('left')+'</button><output></output><button aria-label="One hour more">'+icon('right')+'</button>'
    pane.append(control)
    const time=choice('',()=>rest(hours*60),true)
    const select=(n:number)=>{
      hours=Math.max(1,Math.min(12,n))
      control.querySelector('output')!.textContent=hours+(hours===1?' hour':' hours')
      time.textContent='Sleep until '+clock(day.env.hour+hours)
    }
    control.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>select(hours+(i?1:-1)))
    const morning=choice('',()=>rest(day.morning))
    back()
    function refresh(){
      const {fuel}=day.fire
      const warmth=!day.inside?Math.round(day.air.temperature)+'°C outside':Math.round(day.body.indoorTemp)+'°C indoors'
      heading.textContent=location+'  ·  '+clock(day.env.hour)
      paid=room&&prepaid(day)
      const short=room&&!paid&&day.market.purse<fee
      conditions.textContent=short?'No coin for lodging. Rest on a bench or pitch camp outside the village.':
        room?'Warm lodging · '+(paid?'Bed paid':money(fee)+' per sleep · Purse '+money(day.market.purse)):
        lodging?'Under cover · '+warmth:(!day.inside?'Campfire':'Hearth')+(fuel?' burning · about '+Math.max(1,Math.round(fuel/60))+' h of fuel':' unlit')+' · '+warmth
      control.hidden=time.hidden=morning.hidden=short
      time.disabled=morning.disabled=short
      select(hours)
      morning.textContent='Until morning · '+clock(day.env.hour+day.morning/60)
    }
    refresh()
    let minute=clock(day.env.hour)
    return ()=>{
      const now=clock(day.env.hour)
      if(minute===now&&paid===(room&&prepaid(day)))return
      minute=now
      refresh()
    }
  }
}
