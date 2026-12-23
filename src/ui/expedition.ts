import {fibres} from './book'
import {icon} from './icons'
import {illustration} from './items'
import {stockReport,lifeLeft} from '../survival/larder'
import {gameURL,prepare,stations,trailhead,hollow} from '../survival/expedition'
import {items,isPerishable,perishableKeys,type Item,type Stock} from '../survival/supplies'
import type {Day} from '../survival/day'
import type {Journal} from '../survival/save'
import {section,profile,hazards,hours,terminus} from '../survey/itinerary'
import './expedition.css'

export const span=(hours:number)=>Math.floor(hours)+' h '+String(Math.floor(hours*60)%60).padStart(2,'0')+' min'
export const stamp=(h:number)=>String(Math.floor(h)%24).padStart(2,'0')+':'+String(Math.floor(h*60)%60).padStart(2,'0')
export function note(el:HTMLElement,kicker:string,title:string,back:()=>void){
  el.innerHTML=`<section class="trail-note"><header><div><small>${kicker}</small><h2>${title}</h2></div>
    <button aria-label="Close">${icon('close')}</button></header><div class="leaves"><article></article><article></article></div></section>`
  el.querySelector('button')!.onclick=back
  const sheet=el.querySelector<HTMLElement>('.trail-note')!
  sheet.style.setProperty('--fibres',fibres())
  const [a,b]=sheet.querySelectorAll('article')
  return {a,b}
}
export function line(side:HTMLElement,label:string,action:()=>void,id:string,symbol='',hint='',primary=false){
  const b=document.createElement('button')
  b.className='trail-line'+(primary?' lead':'')
  b.dataset.do=id
  b.innerHTML=(symbol?icon(symbol):'')+'<span>'+label+'</span>'+(hint?'<em>'+hint+'</em>':'')
  b.onclick=action
  side.append(b)
  return b
}
export function supplies(day:Day){
  const s=day.stores,p=s.pack,n=stockReport(day,p)
  return `<h3>Satchel · ${s.weight.toFixed(1)} / ${s.capacity} kg</h3>
  <p>${n.ready} ready portions · ${n.days.toFixed(1)} days of food<br>${p.canteen?day.water+' / 3 drinks · '+(day.boiled?'boiled':'untreated'):'No canteen'} · ${p.wood} firewood</p>`
}
export function history(day:Day){
  return day.expedition.camps.map((c,i)=>{
    const stock=(Object.keys(items) as Item[]).filter(k=>c.stock[k]).map(k=>items[k].name+' × '+c.stock[k])
    if(c.bed)stock.push(c.cover?'Canvas camp':'Bedding')
    if(c.fire.fuel)stock.push('Fire lit')
    return stock.length?'<p><strong>'+stations[i].name+'</strong> · '+stock.join(', ')+'</p>':''
  }).join('')
}

// Transfers use the ordinary satchel ledger. Preserve each column's scroll
// position while moving individual portions on a small touch screen.
export function exchange(el:HTMLElement,day:Day,saves:Journal,stock:Stock,title:string,back:()=>void){
  const s=day.stores
  const {a,b}=note(el,'Take or leave one at a time',title,back)
  const cache=stock!==s.chest
  function keeping(from:Stock,k:Item){
    const life=isPerishable(k)?lifeLeft(day,from,k):0
    return life?' · '+(life>=1440?Math.floor(life/1440)+' d':Math.floor(life/60)+' h')+' left':''
  }
  // Only rebuild a scrolled list when a displayed count or shelf life changes.
  const signature=()=>[stock,s.pack].map(from=>perishableKeys.map(k=>from[k]?from[k]+keeping(from,k):'').join('/')).join('|')
  let last=''
  function render(){
    last=signature()
    const top=el.querySelector('.leaves')!.scrollTop
    for(const [panel,from,put] of [[a,stock,false],[b,s.pack,true]] as const){
      const scroll=panel.scrollTop
      panel.innerHTML='<h3>'+(put?'Pack · '+s.weight.toFixed(1)+' / '+s.capacity+' kg':cache?'In the cache':'Cabin chest')+'</h3>'
      const rows=(Object.keys(items) as Item[]).filter(k=>from[k]&&k!=='log'&&!(cache&&['bedroll','canvas'].includes(k)))
      if(!rows.length)panel.insertAdjacentHTML('beforeend','<p>Empty</p>')
      for(const k of rows){
        const left=keeping(from,k)
        const row=line(panel,illustration(k)+'<span>'+items[k].name+' × '+from[k]+'<small>'+s.amount(k).toFixed(2)+' kg'+left+'</small></span>',()=>{
          const result=s.transfer(k,1,put,stock,cache)
          render()
          el.querySelector('header small')!.textContent=saves.save()?result:saves.error
        },(put?'store-':'take-')+k,'',put?'Leave':'Take')
        row.classList.add('supply')
      }
      panel.scrollTop=scroll
    }
    el.querySelector('.leaves')!.scrollTop=top
  }
  render()
  return ()=>{if(signature()!==last)render()}
}

export function plan(el:HTMLElement,day:Day,saves:Journal,near:boolean,back:()=>void){
  let refresh:()=>void
  function redraw(){
    const s=day.stores,p=s.pack,e=day.env
    const clock=()=>'Western Spruce  ·  '+stamp(e.hour)+'  ·  Sunset '+stamp(e.sunset)
    const {a,b}=note(el,clock(),'Overnight expedition',back)
    const visited=day.expedition.camps[hollow]
    a.innerHTML='<h3>East Hollow · '+section(trailhead.x,terminus)+' m one way</h3>'+profile(trailhead.x)+
      '<div></div>'
    const stock=document.createElement('div')
    b.append(stock)
    function update(){
      const time=hours(day,trailhead.x,terminus)
      el.querySelector('header small')!.textContent=clock()
      stock.innerHTML=supplies(day)
      a.lastElementChild!.innerHTML='<p>Allow '+span(time)+' each way on foot. Check your water at Gravel Ford. Four stone rings mark camps where you can leave supplies.</p>'+
        (visited?history(day)||'<p>The caches are empty.</p>':'<p>A trapper left hides and powder in East Hollow. Carry what you can over the ridge to use at home or trade at Pine Bank.</p>')
    }
    update()
    if(!near||p.log){
      b.insertAdjacentHTML('beforeend','<p>'+(p.log?'Set down the log first.':'Return to your cabin to set out.')+'</p>')
      line(b,'Back',back,'back','back')
      refresh=update
      return
    }
    if(s.chest.bedroll&&s.chest.canvas)line(b,'Take camp kit',()=>{
      const msg=s.takeCampKit()
      redraw();el.querySelector('header small')!.textContent=saves.save()?msg:saves.error
    },'kit','tent','2.85 kg',true)
    else b.insertAdjacentHTML('beforeend','<p>'+(p.bedroll?'Bedroll packed':'Bedroll away')+' · '+(p.canvas?'Canvas packed':'Canvas away')+'</p>')
    line(b,'Pack from chest',()=>{refresh=exchange(el,day,saves,s.chest,'Cabin provisions',redraw)},'chest','satchel')
    const caution=document.createElement('p')
    caution.className='caution'
    b.append(caution)
    function forecast(){
      const next=hazards(day,trailhead.x,terminus,true).join(' · ')
      const changed=next!==caution.textContent
      caution.textContent=next
      caution.hidden=!next
      go.querySelector('span')!.textContent=next?'Risk the journey':'Set out east'
      go.classList.toggle('lead',!next)
      return changed&&!!next
    }
    function depart(){
      // The forecast costs a simulated walk. Recheck on departure before
      // accepting any risk that arrived while the pack was open.
      if(day.body.cause||forecast())return
      const old={...day.expedition}
      prepare(day)
      if(!saves.save()){
        day.expedition=old
        el.querySelector('header small')!.textContent=saves.error
        return
      }
      location.replace(gameURL('expedition'))
    }
    const go=line(b,'Set out east',depart,'depart','trail')
    b.insertAdjacentHTML('beforeend','<p>Continue resumes on the trail. Walk west to return home.</p>')
    forecast()
    let last=day.body.minutes
    refresh=()=>{
      update()
      if(day.body.minutes-last>=10){forecast();last=day.body.minutes}
    }
  }
  redraw()
  let minute=Math.floor(day.body.minutes)
  return ()=>{
    const now=Math.floor(day.body.minutes)
    if(minute===now)return
    minute=now
    refresh()
  }
}
