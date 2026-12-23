import {care,canService,improved,upgradeFor} from '../survival/gear'
import {money} from '../survival/market'
import {weatherNames} from '../climate'
import type {Day} from '../survival/day'
import type {Play} from '../survival/play'
import type {Journal} from '../survival/save'
import {food,items,isPerishable,perishableKeys,type Item,type Food,type Category} from '../survival/supplies'
import {lifeLeft} from '../survival/larder'
import {illustration,larderStudy} from './items'
import {shelfLife,useSoon,winterNotes} from './larderbook'
import {lineNotes} from './trapbook'
import {portrait} from './portrait'
import {icon} from './icons'
import './book.css'

type Leaf='satchel'|'status'|'chest'
type Filter='All'|Category
type Shelf='chest'|'larder'
const categories:Record<Filter,string>={All:'satchel',Tools:'tools',Food:'food',Materials:'wood',Clothing:'coat'}
const keys=Object.keys(items) as Item[]
const kg=(n:number)=>Number(n.toFixed(2))+' kg'
const pct=(n:number)=>Math.round(n)+'%'

// A small tile of flecks and loose fibres. Generate it once, outside the frame loop.
let texture=''
export function fibres(){
  if(texture)return texture
  const paper=document.createElement('canvas')
  paper.width=paper.height=256
  const ctx=paper.getContext('2d',{willReadFrequently:true})!
  let seed=164
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
  for(let i=0;i<25000;i++){
    ctx.fillStyle=rand()<.47?'#fff7cb':'#492709'
    ctx.globalAlpha=rand()*(i<24500?.112:.18)
    const x=256*rand(),y=256*rand()
    if(i<24500)ctx.fillRect(x,y,1.2,1.2)
    else{
      ctx.strokeStyle=ctx.fillStyle
      ctx.lineWidth=.2+rand()*.8
      ctx.beginPath();ctx.moveTo(x,y)
      ctx.quadraticCurveTo(x+rand()*4,y-1,x+rand()*6,y+rand()*4-2)
      ctx.stroke()
    }
  }
  return texture='url('+paper.toDataURL()+')'
}

// An engraved compass under the larger study, echoing the field maps.
function rose(){
  let lines=''
  for(let i=0;i<72;i++){
    const r=i%9?i%3?95:91:78
    lines+='<path transform="rotate('+5*i+')" d="M0 -99V-'+r+'"/>'
  }
  return '<svg class="bk-rose" viewBox="-104 -104 208 208" aria-hidden="true"><g stroke-width=".6"><circle r="99"/><circle r="96"/><circle r="89"/><circle r="74" stroke-dasharray="2 2"/>'+lines+
    '<path d="M0 -103V103M-103 0H103M-62 -62L62 62M62 -62L-62 62"/></g></svg>'
}
const vignette=rose()
const divider='<i class="bk-rule" aria-hidden="true"><svg viewBox="0 0 38 10"><path d="M0 5H9L19 1L29 5H38M9 5L19 9L29 5M17 5H21"/></svg></i>'
const heading=(name:string)=>'<h2 class="bk-heading">'+name+'</h2>'
const change=(target:Leaf,label:string)=>'<button class="bk-link" data-open="'+target+'">'+icon(target==='satchel'?'satchel':'health')+label+icon('right')+'</button>'

function readings(day:Day){
  const {body:b,stores,air:env}=day
  const room=day.inside
  const warm=b.warmth>=48
  const soaked=b.wetness>36
  const indicators=[
    ['health','Health',b.health,b.health<60?'Weakened':'Sound'],
    ['hunger','Hunger',b.hunger,b.hunger>84?'Famished':b.hunger>54?'Hungry':'Fed'],
    ['thirst','Hydration',100-b.thirst,b.thirst>84?'Parched':b.thirst>54?'Thirsty':'Hydrated'],
    ['warmth','Warmth',b.warmth,b.thermal],
    ['fatigue','Fatigue',b.fatigue,b.fatigue>84?'Exhausted':b.fatigue>50?'Tired':'Rested'],
    ['stamina','Stamina',b.stamina,b.canRun?'Ready':'Winded']
  ] as const
  const advice=b.warmth<16?'Warm yourself by a fire immediately. Your life is at risk.':
    b.thirst>78?'Drink from your canteen or find a brook.':
    !warm||soaked?(soaked?'Wet wool loses its warmth. Dry off beside a fire.':'Warm your hands at a fire and put on dry wool.'):
    b.hunger>68?'Have a meal to restore your strength.':
    b.fatigue>62?'Get some sleep in a warm bed.':
    b.health<85?'Keep warm, fed and rested to regain your health.':
    stores.slow<.92?'A heavy load slows you down. Leave supplies at home.':
    b.stamina<40?'Catch your breath before working again.':
    room?'Under cover, sheltered from wind and rain.':
    day.aspect>.45&&env.wind>.4?'Wind cuts across the ridge. Birch Vale offers cover.':
    !day.sheltered&&env.rain>.1?'Rain is soaking your clothes. Find shelter.':
    env.temperature<3?'Keep dry and return to shelter before nightfall.':
    'In good condition for the trail.'
  const air=room?b.indoorTemp:env.temperature
  const wind=room?'Outside · '+Math.round(env.temperature)+'°C':'Wind · '+Math.round(env.windSpeed)+' m/s'
  const climate=[
    (room?'Inside':day.sheltered?'Sheltered':weatherNames[env.weather])+' · '+Math.round(air)+'°C',wind,
    'Wetness · '+pct(b.wetness),'Insulation · '+pct(b.insulation*100)
  ]
  return {indicators,climate,advice}
}

// Keep the portrait, its engraving and the keyboard target mounted. The
// survival clock can tick several times before a rounded value changes.
function condition(spread:HTMLElement,day:Day){
  const {indicators,climate}=readings(day)
  spread.innerHTML='<div class="bk-leaf bk-a bk-portrait">'+heading('Woodsman')+divider+
    '<div class="bk-figure">'+vignette+portrait()+'</div><div class="bk-climate">'+
    '<span></span>'.repeat(climate.length)+'</div>'+
    '<div class="bk-foot">'+change('satchel','Satchel')+'<span></span></div></div>'+
    '<div class="bk-leaf bk-b bk-vitals">'+heading('Condition')+divider+
    '<div class="bk-stats">'+indicators.map(([key,label])=>
      '<div class="bk-stat">'+icon(key)+label+'<i></i><em></em><strong></strong></div>').join('')+
    '</div>'+divider+'<p></p></div>'
  const rows=[...spread.querySelectorAll('.bk-stat')].map(row=>({
    row,description:row.querySelector('em')!,measure:row.querySelector('strong')!
  }))
  const fields=spread.querySelectorAll('.bk-climate span')
  const advice=spread.querySelector('p')!,date=spread.querySelector('.bk-foot > span')!
  function update(){
    const current=readings(day)
    current.indicators.forEach(([key,,value,description],i)=>{
      const stat=rows[i]
      stat.row.classList.toggle('bk-low',key==='hunger'||key==='fatigue'?value>68:value<40)
      write(stat.description,description)
      write(stat.measure,key==='stamina'?Math.round(value)+' / '+Math.round(day.body.maxStamina):pct(value))
    })
    current.climate.forEach((text,i)=>write(fields[i],text))
    write(date,'Day '+day.days)
    write(advice,current.advice)
  }
  update()
  return update
}

function write(el:Node,text:string){
  if(el.textContent!==text)el.textContent=text
}

// A fresh stock count or a closing shop can change the buttons on a page.
// Restore the same control by identity, never by its position in the list.
export function refreshPage(page:HTMLElement,paint:()=>void){
  const focus=document.activeElement
  const button=focus instanceof HTMLButtonElement&&page.contains(focus)?focus:undefined
  const key=button&&Object.keys(button.dataset)[0]
  const scrollers='.bk-entries,.bk-runs,.mk-rows,.mk-study'
  const scroll=[...page.querySelectorAll(scrollers)].map(e=>e.scrollTop)
  paint()
  page.querySelectorAll(scrollers).forEach((el,i)=>el.scrollTop=scroll[i]??0)
  if(button&&key){
    const target=[...page.querySelectorAll<HTMLButtonElement>('button:enabled')].find(b=>b.dataset[key]===button.dataset[key])
    target?.focus({preventScroll:true})
  }
}

export function book(el:HTMLElement,screen:Leaf,day:Day,play:Play,saves:Journal,close:()=>void,open:(screen:Leaf)=>void){
  const {stores:s}=day
  const storage=screen==='chest'
  const fieldNotes=!!(s.pack.snare||s.pack.boxTrap||s.pack.hide||s.pack.pelt||s.pack.fur||s.pack.leather||
    day.line.sets.length||day.line.rack)
  const home=storage&&(play.container===s.chest||play.container===s.larder)
  const stacks={pack:s.pack,chest:home?s.chest:play.container,larder:s.larder}
  const cache=storage&&day.camps.some(c=>c.stock===play.container)
  const chest=cache?'Camp':play.container===day.reach.fork?'Fork cache':play.container===day.reach.landing?'Landing':
    play.container===day.reach.winterPost?'Post cache':'Chest'
  const root=document.createElement('div')
  root.className='ledger'
  root.style.setProperty('--fibres',fibres())
  root.innerHTML='<div class="bk-binding"></div><div class="bk-pages"></div>'+
    '<button class="bk-close" aria-label="Close journal" data-do="close">'+icon('close')+'</button>'
  el.replaceChildren(root)
  const spread=root.querySelector<HTMLElement>('.bk-pages')!
  // A satchel transfer uses the most recently visited shelf. The field
  // cache and expedition stores never gain access to either home shelf.
  let shelf:Shelf=home&&play.container===s.larder?'larder':'chest'
  let source:'pack'|Shelf=storage?shelf:'pack'
  let filter:Filter=shelf==='larder'?'Food':'All'
  let putAway=false
  let discard=false
  let selected:Item|undefined=screen==='satchel'&&!day.inside&&s.pack.log?'log':undefined

  let pageScroll=0
  let sheet:'winter'|'trapline'|undefined
  let minute=0,lastNotes='',lastStock='',selectedCount=0
  function notesPage(){
    return sheet==='winter'?winterNotes(day,divider):lineNotes(day,divider)
  }
  // Only spoilage, shelf-life warnings and coat wear can change the
  // inventory while the player is reading it.
  function stockKey(){
    const visible=stacks[source]
    let key=s.weight+'|'+s.durability.coat
    for(const item of perishableKeys){
      if(visible[item])key+='|'+item+':'+visible[item]+':'+useSoon(item,lifeLeft(day,visible,item))
    }
    if(selected)key+='|'+stacks[putAway?'larder':shelf][selected]+':'+s.pack[selected]+':'+canDiscard(selected)
    return key
  }
  function canDiscard(item:Item){
    return screen==='satchel'&&s.pack[item]>0&&isPerishable(item)&&!(item in food)&&lifeLeft(day,s.pack,item)<120
  }
  function expiryLabel(left:number,count:number){
    return left?(count>1?'First spoils in ~':'Spoils in ~')+shelfLife(left):'Spoiled'
  }
  function detail(item:Item){
    const def=items[item],n=stacks[source][item],on=s.equipped[item],equippable=s.canEquip(item)
    if(!n&&isPerishable(item)&&(!storage||(!s.pack[item]&&!stacks[putAway?'larder':shelf][item]))){
      return '<div class="bk-study">'+vignette+illustration(item)+'</div><h2>'+def.name+'</h2>'+divider+'<p>This food has spoiled.</p>'
    }
    const portions=n===1?'1 item':n+' items'
    const kit=item==='bedroll'||item==='canvas'
    const kind=item==='log'?'On shoulder':equippable?(on?'Equipped':'In satchel'):portions
    const action=(id:string,name:string)=>'<button class="bk-ink" data-do="'+id+'">'+name+'</button>'
    const facts=[kind,kg(s.amount(item)*n)]
    let actions='',description=def.description
    let caption='<div class="bk-plate"><span>'+def.category+'</span></div>'
    if(n&&isPerishable(item)){
      const left=lifeLeft(day,stacks[source],item)
      const warning=useSoon(item,left)
      const label=expiryLabel(left,n)
      caption='<div class="bk-life'+(warning?' bk-low':'')+'">'+icon('clock')+'<span>'+label+'</span></div>'
    }
    if(n&&item==='bread')caption='<div class="bk-life">'+icon('clock')+'Keeps indefinitely</div>'
    if(item==='gun'&&n){
      const shots=stacks[source].shot
      const label=(s.loaded?'Loaded':'Empty')+' · '+shots+' spare '+(shots===1?'shot':'shots')
      caption='<div class="bk-load">'+icon('shot')+label+'</div>'
    }
    if((item==='coat'||item==='lining')&&!storage){
      if(n>1)facts[0]=on?'Wearing 1 of '+n:portions
      caption='<div class="bk-load">'+icon('warmth')+'Insulation · '+pct(s.insulation*100)+'</div>'
    }
    if(item==='canteen')facts.push(day.water?day.water+'/3 '+(day.boiled?'boiled':'untreated'):'Empty')
    if(storage){
      const verb=source==='pack'?'Store':'Take'
      const target=shelf==='larder'?'Larder':chest
      facts[0]=(home?target+' × '+stacks[shelf][item]:stacks[shelf][item]+' stored')+' · '+s.pack[item]+' carried'
      // A second tap after moving a stack must never touch the next item.
      if(!n){
        facts.splice(1,1)
        actions=action('reverse',source==='pack'?'View '+target.toLowerCase():putAway?'View larder':'View satchel')
      }else if(cache&&kit&&source==='pack'){
        description='Keep shelter gear in your satchel or pitch it at camp.'
      }else if(item!=='log'){
        actions=action('one',verb+(n>1?' one':''))+(n>1?action('all',verb+' all'):'')
        if(home&&source==='chest'&&def.category==='Food'){
          actions+=action('putBy','Put by')
          description='Choose Put by to move '+(n===1?'this portion':'all '+n+' portions')+' straight to the cool larder.'
        }
        if(kit&&source==='chest'&&home&&s.chest.bedroll&&s.chest.canvas){
          actions+=action('kit','Take both')
          description='The wool bedroll and canvas fly together weigh '+kg(s.amount('bedroll')+s.amount('canvas'))+'.'
        }
        if((item==='snare'||item==='boxTrap')&&source==='chest'&&home&&s.chest.boxTrap&&s.chest.snare){
          const count=s.chest.snare
          const mass=s.amount('boxTrap')+s.amount('snare')*count
          actions+=action('trapKit','Take kit')
          description='A box trap and '+(count===1?'one cord snare':'two cord snares')+' weigh '+kg(mass)+' together. Look for hare runs below the falls.'
        }
        if(item==='gun'&&source==='chest'&&home&&s.chest.shot){
          const shots=Math.min(12,s.chest.shot)
          actions+=action('huntingKit','Take kit')
          description='The kit includes the gun and enough powder and ball for '+shots+(shots===1?' shot.':' shots.')
        }
      }
    }else{
      if(!day.inside&&kit)actions=action('pitch','Choose a site')
      if(!day.inside&&(item==='log'||item==='wood'||item==='branches')){
        actions=action('drop',n>1?'Drop one':'Set down')+(n>1?action('dropAll','Drop all'):'')
      }
      if(equippable)actions+=action('equip',on?'Unequip':'Equip')
      if(item==='gun'){
        description='Choose Hunt outdoors to stalk. '+(on?'Move quietly and watch for tracks.':'Equip to carry the gun at the ready.')
        if(!s.loaded)actions+=action('reload','Reload')
      }
      if(item==='canteen'&&day.water)actions+=action('drink','Drink')
      if(item==='trout')actions+=action('clean','Clean trout')
      if(canDiscard(item)){
        if(discard){
          description='Discard the oldest portion? It cannot be recovered.'
          // Keep confirmation away from the trout's original Discard button.
          actions=action('confirmDiscard','Discard')+action('cancel','Keep')
        }else actions+=action('discard','Discard one')
      }
      if(item in food){
        actions+=action('eat','Eat')
        const meal=food[item as Food]
        facts.push('−'+meal.nutrition+' hunger')
      }
    }
    const upgrade=upgradeFor(item)
    if(n&&upgrade&&s.quality[upgrade]){
      facts.push(improved[upgrade])
      if(item==='satchel')description='Reinforced with hide straps. Wear to carry thirteen more kilograms.'
    }
    if(n&&canService(item)){
      const condition=s.durability[item]??100
      facts.push(Math.ceil(condition)+'% condition')
      if(!storage&&condition<100)actions+=action('care','Tend · 20 min')
      if(condition<50)description=item==='coat'?'Thin at the seams. Mend to restore warmth.':'Work takes longer. Tend it here to restore full speed.'
    }
    return caption+
      '<div class="bk-study">'+vignette+illustration(item)+'</div>'+
      '<h2>'+def.name+'</h2><div class="bk-facts">'+facts.join(' · ')+'</div>'+divider+
      '<p>'+description+'</p><div class="bk-actions">'+actions+'</div>'
  }
  function render(feedback='',keepScroll=true){
    sheet=undefined
    minute=Math.floor(day.body.minutes)
    const index=spread.querySelector('.bk-entries')
    const scroll=keepScroll&&index?index.scrollTop:0
    const visible=keys.filter(k=>stacks[source][k]>0&&(filter==='All'||items[k].category===filter))
    if(!selected)selected=visible[0]
    selectedCount=selected?stacks[source][selected]:0
    lastStock=stockKey()
    const satchel=fieldNotes?
      '<div class="bk-titles bk-tools"><span>'+icon('satchel')+'Satchel</span>'+
      '<button data-do="trapline">'+icon('snare')+'Trapline</button>'+
      (day.inside?'':'<button data-do="camp" aria-label="Make camp">'+icon('tent')+'Camp</button>')+'</div>':
      day.inside?heading('Satchel'):
      '<div class="bk-trail">'+heading('Satchel')+'<button class="bk-link" data-do="camp">'+icon('tent')+'Make camp'+icon('right')+'</button></div>'
    const tabs=home?['chest','larder','pack']:['chest','pack']
    const sources=storage?'<div class="bk-titles'+(home?' bk-home':'')+'">'+tabs.map(k=>
      '<button data-source="'+k+'" aria-pressed="'+(k===source)+'">'+icon(k==='pack'?'satchel':cache?'tent':k)+
      (k==='chest'?chest:k==='larder'?'Larder':'Satchel')+'</button>').join('')+'</div>':satchel
    const cold=shelf==='larder'
    const nav=cold?'<span class="bk-cool">'+icon('food')+(source==='pack'?'Store food in the larder':'Cool storage · Food only')+'</span>':
      (Object.keys(categories) as Filter[]).map(k=>
      '<button data-category="'+k+'" aria-pressed="'+(k===filter)+'" aria-label="'+k+'" title="'+k+'">'+icon(categories[k])+'<span>'+k+'</span></button>').join('')
    const catalog=visible.map(item=>{
      const n=stacks[source][item],name=items[item].name
      const soon=isPerishable(item)&&useSoon(item,lifeLeft(day,stacks[source],item))
      const label=name+(soon?' · Use soon':'')
      return '<button data-item="'+item+'" aria-label="'+label+'" title="'+label+'" aria-pressed="'+(item===selected)+'">'+
        illustration(item)+(source==='pack'&&s.equipped[item]?'<i aria-label="Equipped">'+icon('check')+'</i>':'')+
        (soon?'<i class="bk-soon">'+icon('clock')+'</i>':'')+
        (n>1?'<strong>×'+n+'</strong>':'')+'</button>'
    }).join('')
    const weight='<span class="bk-weight">'+s.weight.toFixed(1)+' / '+s.capacity+' kg</span>'
    const notes='<button class="bk-link" data-do="winter">'+icon('larder')+'Winter stores'+icon('right')+'</button>'
    const empty='<p class="bk-empty">'+(cold?source==='pack'?'No food in your satchel.':'The larder is empty.':
      filter==='All'?'Nothing stored here.':'Nothing in this category.')+'</p>'
    const detailPage=selected?detail(selected):cold?larderStudy(s.larder)+'<h2>Cool storage</h2>'+divider+
      '<p>Bring food in your satchel or choose Put by in the chest.</p>':
      '<div class="bk-study">'+vignette+illustration('satchel')+'</div>'
    spread.innerHTML='<div class="bk-leaf bk-a">'+sources+divider+
      '<div class="bk-cats'+(cold?' bk-foodonly':'')+'">'+nav+'</div><div class="bk-entries">'+(catalog||empty)+'</div>'+
      '<div class="bk-foot">'+(home?notes:storage?'<span>Carried</span>':change('status','Condition')+'<span class="bk-purse" title="Purse · twelve pence per shilling">'+money(day.market.purse)+'</span>')+weight+'</div></div>'+
      '<div class="bk-leaf bk-b bk-description">'+detailPage+'</div>'
    spread.querySelector('.bk-entries')!.scrollTop=scroll
    if(feedback){
      const response=document.createElement('span')
      response.role='status'
      response.className='bk-feedback'
      response.textContent=feedback
      spread.append(response)
    }
  }

  root.onclick=ev=>{
    const btn=(ev.target as Element).closest('button')
    if(!btn)return
    const d=btn.dataset
    if(d.open)return open(d.open as Leaf)
    if(d.do==='close')return close()
    if(d.do==='trapline'||d.do==='winter'){
      pageScroll=spread.querySelector('.bk-entries')!.scrollTop
      discard=false
      const winter=d.do==='winter'
      sheet=d.do
      minute=Math.floor(day.body.minutes)
      spread.innerHTML=lastNotes=notesPage()
      if(!ev.detail)spread.querySelector<HTMLButtonElement>(winter?'[data-do=back]':'[data-do=pack]')!.focus()
      return
    }
    if(d.do==='pack'||d.do==='back'){
      render()
      spread.querySelector('.bk-entries')!.scrollTop=pageScroll
      if(!ev.detail)spread.querySelector<HTMLButtonElement>(d.do==='back'?'[data-do=winter]':'[data-do=trapline]')!.focus()
      return
    }
    if(d.do==='camp'||d.do==='pitch'){
      if(s.pack.log)return render('Set down the log first')
      close()
      play.makeCamp()
      return
    }
    if(d.source||d.category){
      if(d.source)source=d.source as typeof source
      if(source!=='pack')shelf=source
      filter=shelf==='larder'?'Food':(d.category||'All') as Filter
      selected=d.first as Item|undefined
      putAway=discard=false
      render('',false)
      if(d.first)spread.querySelector('[data-item="'+d.first+'"]')?.scrollIntoView({block:'nearest'})
      return
    }
    if(d.item){
      selected=d.item as Item
      putAway=discard=false
      render()
      if(ev.detail===0)spread.querySelector<HTMLButtonElement>('.bk-actions button')?.focus()
      return
    }
    if(!selected)return
    const item=selected
    if(isPerishable(item)&&stacks[source][item]!==selectedCount){
      discard=false
      return render('Some food spoiled · Check the remaining portions')
    }
    if(d.do==='discard'||d.do==='cancel'){
      discard=d.do==='discard'&&canDiscard(item)
      render()
      if(!ev.detail)spread.querySelector<HTMLButtonElement>(discard?'[data-do=cancel]':'[data-do=discard]')?.focus()
      return
    }
    if(d.do==='confirmDiscard'){
      if(!discard||!isPerishable(item)||!canDiscard(item))return
      discard=false
      if(!s.removeFood(item,1))return render('Nothing to discard')
      if(!s.pack[item])selected=undefined
      return render(saves.save()?'Discarded one portion':saves.error)
    }
    if(d.do==='care'&&canService(item)){
      if(s.pack.log)return render('Set down the log first')
      close()
      play.start(care(day,item))
      return
    }
    if(d.do==='reload'){
      if(!s.pack.shot)return render('You need powder and ball')
      if(s.pack.log)return render('Set down the log first')
      close()
      play.start(play.tools.reload())
      return
    }
    if(d.do==='clean'){
      if(!s.pack.knife)return render('You need a hunting knife')
      if(s.pack.log)return render('Set down the log first')
      close()
      play.start(play.tools.clean())
      return
    }
    if(d.do==='drop'||d.do==='dropAll'){
      if(item!=='log'&&item!=='wood'&&item!=='branches')return
      if(item!=='log'&&s.pack.log)return render('Set down the log first')
      close()
      play.drop(item,d.do==='dropAll'?s.pack[item]:1)
      return
    }
    if(d.do==='eat'||d.do==='drink'){
      if(!s.pack[item]||s.pack.log)return render('Set down the log first')
      close()
      play.start(d.do==='eat'?play.tools.meal(item as Food):play.tools.sip())
      return
    }
    if(d.do==='reverse'){
      if(putAway){shelf='larder';filter='Food'}
      source=source==='pack'||putAway?shelf:'pack'
      putAway=false
      render('',false)
      spread.querySelector('[data-item="'+selected+'"]')?.scrollIntoView({block:'nearest'})
      return
    }
    if(!d.do)return
    putAway=d.do==='putBy'&&home&&source==='chest'
    const notice=putAway?s.putBy(item):d.do==='trapKit'?s.takeTrapKit():d.do==='kit'?s.takeCampKit():
      d.do==='huntingKit'?s.takeHuntingKit():d.do==='equip'?s.equip(item):
      s.transfer(item,d.do==='all'?stacks[source][item]:1,source==='pack',stacks[shelf],cache)
    if(item==='coat'||item==='lining')day.body.insulation=s.insulation
    render(saves.save()?notice:saves.error)
  }
  if(screen==='status')return condition(spread,day)
  render()
  return ()=>{
    const now=Math.floor(day.body.minutes)
    if(minute===now||root.querySelector('button:active'))return
    minute=now
    if(sheet){
      const next=notesPage()
      if(next!==lastNotes)refreshPage(spread,()=>{spread.innerHTML=lastNotes=next})
    }else if(stockKey()!==lastStock){
      if(selected&&selectedCount!==stacks[source][selected])discard=false
      refreshPage(spread,()=>render())
    }else if(selected&&selectedCount&&isPerishable(selected)){
      const left=lifeLeft(day,stacks[source],selected)
      write(spread.querySelector('.bk-life span')!,expiryLabel(left,selectedCount))
    }
  }
}
