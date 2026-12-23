import type {Day} from '../survival/day'
import {isOpen,merchants,money,offers,trade,type Merchant,type Offer} from '../survival/market'
import {likeness} from '../folk/likeness'
import {roster} from '../folk/roster'
import {icon} from './icons'
import {illustration} from './items'
import {fibres,refreshPage} from './book'
import {actionTaps} from './context'
import './market.css'

// The counter sign and the handbill use the same merchant as the village.
function portrait(id:Merchant){
  const people=roster(0,false)
  const i=people.findIndex(person=>person.name===merchants[id].keeper)
  return i<0?icon('satchel'):likeness(i,people[i].woman,people[i].trade)
}
const coin=`<svg class="mk-coin" viewBox="0 0 40 40" aria-hidden="true">
  <circle cx="20" cy="20" r="18.8" fill="#9d5f28" stroke="#482817"/>
  <circle cx="20" cy="19" r="17.7" fill="#ebc374" stroke="#ffe9a4"/>
  <circle cx="20" cy="19" r="15.4" stroke="#996025" stroke-dasharray=".6 2.6"/>
  <g stroke="#784619" fill="#c58c41"><path d="M8 24l9-13 5 8 3-4 7 9zM13 27h14"/>
    <path d="M9 23l8-12 3 5-3 2-2-2z" fill="#fff1b2"/></g>
  <circle cx="24" cy="11" r="2.2" fill="#995a26" stroke="none"/>
</svg>`
// Small pen studies for the tavern's menu. Equipment uses the satchel plates.
const tankard=(ale:boolean)=>`
  <path d="M62 43q27-10 25 9T63 71" fill="none" stroke="#382316" stroke-width="9"/>
  <path d="M62 43q27-10 25 9T63 71" fill="none" stroke="#c89457" stroke-width="5"/>
  <path d="M17 33h50l3 48q-26 12-56 0z" fill="${ale?'#93603e':'#c48b50'}"/>
  <path d="M24 34l-3 49M34 34l-1 51M46 33v52M57 34l2 50M64 34l3 47"/>
  <path d="M16 41q26 9 52 0v7q-26 9-52 0zM14 70q29 10 56 0v7q-28 10-56 0z" fill="#aeb2a7"/>
  <path d="M29 55v14M38 55v9M50 56v7" stroke="#ffdf9c"/>
  <ellipse cx="42" cy="33" rx="25" ry="6" fill="#e9c689"/>
  <ellipse cx="42" cy="34" rx="21" ry="4" fill="#bb5725"/>
  ${ale?'<path d="M16 33q-7-13 6-12 6-13 18-5 12-9 17 3 17-1 12 13-1 5-19 3-1 13-6 8l-3-8q-8 5-17-1z" fill="#fff2cf"/>':
    '<path d="M31 24q7-4 1-9M40 23q5-3 0-9t3-9M49 24q7-2 1-8" stroke="#8e552b"/>'}`
const tavern:Record<string,string>={
  ale:tankard(true),cider:tankard(false),
  stew:`<path d="M11 49h78q-2 27-24 34l-2 4H37l-2-4Q16 77 11 49Z" fill="#a65932"/>
    <path d="M19 66q29 19 64 0M25 74q26 13 50 0" stroke="#f5bc67"/>
    <ellipse cx="50" cy="49" rx="39" ry="13" fill="#e4ad67"/>
    <ellipse cx="50" cy="50" rx="34" ry="9" fill="#864327"/>
    <path d="M24 49l12-5 8 7-11 4zM40 47l7-6 12 3-8 6zM53 54l7-7 8 5-6 4z" fill="#f7c26e"/>
    <path d="M61 46L84 16q8-5 7 5L67 47Z" fill="#b8854e"/>
    <path d="M32 33q5-4 0-8t0-9M45 33q5-4 0-10t2-13M56 34q5-4 0-8" stroke="#935b32"/>`,
  bed:`<path d="M10 23l27-14v32L10 59Z" fill="#905739"/>
    <path d="M10 52l27-22 55 25-32 28z" fill="#d8b984"/>
    <path d="M14 43l21-16q12 3 15 9L30 52z" fill="#ffedbf"/>
    <path d="M26 51l24-18 41 19-31 26z" fill="#4e766a"/>
    <path d="M35 51l23-17M38 54l24-18M50 60l24-18" stroke="#f5d69f"/>
    <path d="M9 49l51 23v8L10 57zm49 11l34-22v30L58 91Z" fill="#956039"/>
    <path d="M9 19v52m28-62v18m22 30v37m32-58v36" stroke-width="5" stroke="#522e19"/>
    <path d="M12 38l21-15m30 46 24-16M63 76l24-16" stroke="#eab571"/>`,
  warm:`<path d="M39 78q-34-12-12-48 1 18 10 16-7-17 12-39-2 20 16 31l4-13q28 34-8 54Z" fill="#bf5028"/>
    <path d="M44 77q-18-8-5-26l5 4q10-9 8-26 26 37 4 47Z" fill="#ffd478"/>
    <path d="M22 65l61 13-2 11-62-12zm-6 16 62-18 4 10-62 19z" fill="#8e5838"/>
    <path d="M23 84l28-8m12-3 11-3M27 71l11 2" stroke="#e3b87a"/>`
}
function art(o:Offer){
  if(o.kind==='service'&&Object.hasOwn(tavern,o.id))
    return `<svg class="item-art" viewBox="0 0 100 100" aria-hidden="true"><g stroke="#42281b" stroke-width="2" fill="none">${tavern[o.id]}</g></svg>`
  return illustration(o.item)
}
const kg=(n:number)=>Number(n.toFixed(2))+' kg'
const verb=(o:Offer)=>o.kind==='buy'?'Buy':o.kind==='sell'?'Sell':
  o.id==='bed'?'Rent bed':o.id==='warm'?'Warm up':Object.hasOwn(tavern,o.id)?'Order':
    o.id.startsWith('repair-')?'Repair':'Upgrade'
const price=(n:number)=>n?money(n):'Free'
function availability(o:Offer,carried:number){
  if(o.premium)return o.premium+' at a premium · '+carried+' carried'
  if(o.kind==='sell')return `${carried} carried · ${o.stock} wanted`
  if(o.kind==='buy')return `${o.stock} in stock`
  const vessel=o.id==='stew'?'bowl':o.id==='ale'||o.id==='cider'?'mug':''
  return vessel?`${o.stock} ${vessel}${o.stock===1?'':'s'} left`:''
}

export function market(root:HTMLElement,day:Day,id:Merchant,close:()=>void,changed:()=>void,service:(offer:Offer)=>void){
  const shop=merchants[id],stores=day.stores
  let open=isOpen(day,id)
  const panel=document.createElement('section')
  panel.className='mk-counter'
  panel.style.setProperty('--fibres',fibres())
  panel.tabIndex=-1
  root.dataset.market=id
  root.setAttribute('role','dialog')
  root.setAttribute('aria-modal','true')
  root.setAttribute('aria-label',shop.name)
  panel.innerHTML=`<header>
    <div class="mk-portrait">${portrait(id)}</div>
    <div class="mk-name"><h2>${shop.name}</h2><span>${shop.keeper}</span></div>
    <div class="mk-hours"></div>
    <div class="mk-pack"></div>
    <button data-leave aria-label="Leave counter">${icon('close')}</button>
  </header>
  <div class="mk-catalogue"><div class="mk-tabs"></div><div class="mk-rows"></div></div>
  <div class="mk-paper"><div class="mk-study"></div><div class="mk-tally">
    <div class="mk-feedback" role="status" aria-live="polite"></div><div class="mk-order"></div>
  </div></div>`
  root.replaceChildren(panel)
  const find=(selector:string)=>panel.querySelector<HTMLElement>(selector)!
  const tabs=find('.mk-tabs'),list=find('.mk-rows'),study=find('.mk-study')
  const status=find('.mk-feedback'),order=find('.mk-order')
  let catalog=offers(day,id)
  let minute=Math.floor(day.body.minutes),weight=stores.weight
  const kinds:Offer['kind'][]=id==='store'?['buy','sell','service']:
    id==='fur'?['sell','buy','service']:['service','buy','sell']
  const names={buy:'Buy',sell:'Sell',service:id==='tavern'?'Board & lodging':'Services'}
  const sections=kinds.filter(k=>catalog.some(o=>o.kind===k))
  let mode=sections[0],count=1
  let chosen:Offer
  function bill(feedback=''){
    const o=chosen,allowed=open&&o.max>0&&!o.reason
    const step=(k:string,text:string,label:string,disabled:boolean)=>
      `<button data-quantity="${k}" aria-label="${label}" ${disabled?'disabled':''}>${text}</button>`
    const multi=o.kind!=='service'&&o.max>1
    const reason=o.reason||(!open?'Closed · '+shop.hours:!o.max?'Unavailable':'')
    const total=o.price*count
    const purse=day.market.purse+(o.kind==='sell'?total:-total)
    order.innerHTML=`${multi?`<div class="mk-count">${step('less','−','One fewer',count<=1)}
      <output aria-label="Quantity">${count}</output>
      ${step('more','+','One more',count>=o.max)}${step('max','Max','Maximum quantity',count>=o.max)}</div>`:''}
      <button data-confirm ${allowed?'':'disabled'}>${verb(o)} <span>${price(total)}</span></button>`
    status.classList.toggle('mk-warning',!!reason&&!feedback)
    status.textContent=feedback||reason||(multi?'Up to '+o.max+' · ':'')+'Purse afterwards '+money(purse)
  }
  function select(o:Offer,feedback='',quantity=1){
    chosen=o
    count=Math.max(1,Math.min(quantity,o.max))
    list.querySelectorAll('button').forEach(row=>row.setAttribute('aria-pressed',String(row.dataset.offer===o.id)))
    const facts=o.kind==='service'?'':`${stores.pack[o.item]} carried · ${kg(stores.amount(o.item))} each`
    study.innerHTML=`<div class="mk-specimen"><div class="mk-plate">${art(o)}</div>
      <div><h3>${o.name}</h3><div class="mk-facts">${facts}</div></div></div>
      <p>${o.description}</p>${o.note?'<em>'+o.note+'</em>':''}`
    study.scrollTop=0
    bill(feedback)
  }
  function render(feedback='',live=false){
    open=isOpen(day,id)
    weight=stores.weight
    find('.mk-hours').innerHTML=`${icon('clock')} ${open?'Open':'Closed'} · ${shop.hours}`
    const top=feedback?list.scrollTop:0
    find('.mk-pack').innerHTML=`<span title="Twelve pence (d) to a shilling (s)" aria-label="Purse">${coin}${money(day.market.purse)}</span>
      <span aria-label="Pack weight">${icon('satchel')}${Number(weight.toFixed(1))} / ${stores.capacity} kg</span>`
    tabs.innerHTML=sections.map(k=>
      `<button data-tab="${k}" aria-pressed="${k===mode}">${names[k]}</button>`).join('')
    const rows=catalog.filter(o=>o.kind===mode)
    if(mode==='sell')rows.sort((a,b)=>Number(!!b.premium)-Number(!!a.premium))
    const current=live||feedback?rows.find(o=>o.id===chosen.id):rows.find(o=>o.max>0)??rows[0]
    list.innerHTML=rows.map(o=>{
      const stock=availability(o,stores.pack[o.item])
      return `<button data-offer="${o.id}" class="${o.max<1?'mk-limited':''}">
        <span class="mk-sample">${art(o)}</span><span>${o.name}${stock?'<small>'+stock+'</small>':''}</span>
        <span class="mk-value${o.premium?' mk-premium':''}">${price(o.price)}</span></button>`
    }).join('')
    list.scrollTop=top
    // The last sale can remove the entire offer. Never shift a second
    // tap onto the next item in the merchant's list.
    if(current){
      select(current,feedback,live?count:1)
      // The first item we can sell may be near the foot of a long price list.
      if(!feedback&&!live){
        const row=find('[data-offer][aria-pressed=true]')
        list.scrollTop=Math.max(0,row.offsetTop+row.offsetHeight-list.clientHeight)
      }
    }
    else{
      study.textContent=feedback||'Nothing to trade.'
      status.textContent=''
      order.replaceChildren()
    }
  }
  panel.onclick=e=>{
    const button=(e.target as Element).closest('button')
    if(!button||button.disabled)return
    const d=button.dataset
    if('leave' in d)return close()
    let focus=''
    if(d.tab){
      mode=d.tab as Offer['kind']
      render()
      focus='[data-tab="'+mode+'"]'
    }else if(d.offer){
      const o=catalog.find(o=>o.id===d.offer&&o.kind===mode)
      if(o)select(o)
      focus='[data-quantity=more]:not(:disabled),[data-confirm]:not(:disabled)'
    }else if(d.quantity){
      count=Math.min(chosen.max,Math.max(1,d.quantity==='max'?chosen.max:count+(d.quantity==='more'?1:-1)))
      bill()
      focus=count===chosen.max?'[data-quantity=less]':count===1?'[data-quantity=more]':'[data-quantity="'+d.quantity+'"]'
    }else if('confirm' in d){
      // The shift may end between the last paint and this tap. Check
      // services here too, including a free visit to the stove.
      if(!isOpen(day,id)){update();return}
      if(chosen.kind==='service')return service(chosen)
      const result=trade(day,id,chosen,count)
      if(result.ok)changed()
      catalog=offers(day,id)
      render(result.message)
      focus='[data-offer][aria-pressed=true]'
    }
    if(e.isTrusted&&!e.detail&&focus)(find(focus)??find('[data-tab][aria-pressed=true]'))?.focus({preventScroll:true})
    else if(!panel.contains(document.activeElement))panel.focus({preventScroll:true})
  }
  panel.onkeydown=e=>{
    e.stopPropagation()
    if(e.ctrlKey||e.altKey||e.metaKey)return
    if(e.key==='Escape'){close();return}
    if(e.repeat&&e.key==='Enter'){e.preventDefault();return}
    if(e.key==='Tab'||e.key==='ArrowDown'||e.key==='ArrowUp'){
      const step=e.key==='ArrowUp'||e.key==='Tab'&&e.shiftKey?-1:1
      const buttons=Array.from(panel.querySelectorAll<HTMLButtonElement>('button:enabled'))
      const i=buttons.indexOf(document.activeElement as HTMLButtonElement)
      const next=(i<0?(step>0?0:buttons.length-1):(i+step+buttons.length)%buttons.length)
      buttons[next]?.focus()
      e.preventDefault()
    }
  }
  function update(){
    const now=Math.floor(day.body.minutes)
    if(open===isOpen(day,id)&&(minute===now||panel.querySelector('button:active')))return
    minute=now
    const next=offers(day,id)
    const revised=next.some((o,i)=>{
      const prev=catalog[i]
      return o.stock!==prev.stock||o.price!==prev.price||o.max!==prev.max||o.note!==prev.note||o.reason!==prev.reason
    })
    if(!revised&&weight===stores.weight&&open===isOpen(day,id))return
    catalog=next
    refreshPage(panel,()=>render('',true))
  }
  actionTaps(panel)
  render()
  panel.focus({preventScroll:true})
  return update
}
