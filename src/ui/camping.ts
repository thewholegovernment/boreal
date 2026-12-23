import type {Day} from '../survival/day'
import type {Play} from '../survival/play'
import type {Style} from '../survival/pitch'
import {makePitch} from '../survival/fieldwork'
import {icon} from './icons'
import './camping.css'

export function camping(el:HTMLElement,day:Day,play:Play,close:()=>void){
  const {pack,chest}=day.stores
  const modes:Record<Style,[string,string,string]>={
    canvas:['tent','Canvas','Canvas shelter'],bedroll:['bed','Bedroll','Open bedroll'],fire:['fire','Fire','Fire ring']
  }
  let mode:Style=pack.bedroll?pack.canvas?'canvas':'bedroll':'fire'
  let options=play.scout(mode),i=0
  el.innerHTML=`<section id="verbs" class="pitch">
    <header><div><small>Make camp</small><h2></h2></div>
    <button aria-label="Cancel" data-cancel>${icon('close')}</button></header>
    <div class="modes">${Object.entries(modes).map(([key,[glyph,name]])=>
      `<button data-style="${key}">${icon(glyph)}${name}</button>`).join('')}</div>
    <div class="sites"><button aria-label="Previous site" data-prev>${icon('left')}</button>
      <span aria-live="polite"></span><button aria-label="Next site" data-next>${icon('right')}</button></div>
    <p></p><button data-action="pitch" class="pick"></button></section>`
  const button=(query:string)=>el.querySelector<HTMLButtonElement>(query)!
  const prev=button('[data-prev]'),next=button('[data-next]'),accept=button('.pick')
  function display(){
    const p=options[i],work=p&&makePitch(day,p)
    play.showPitch(p?.camp)
    el.querySelector('h2')!.textContent=modes[mode][2]
    for(const b of el.querySelectorAll<HTMLButtonElement>('[data-style]')){
      b.setAttribute('aria-pressed',String(b.dataset.style===mode))
    }
    const wind=p?play.exposure(p):1
    const exposure=!p?'':day.air.wind<.08?'Calm':wind<.33?'In the lee':wind<.64?'Some shelter':'Exposed'
    el.querySelector('.sites span')!.innerHTML=p?`Site ${i+1} of ${options.length}<small>${icon('wind')}${exposure}</small>`:'No clear site'
    prev.disabled=next.disabled=options.length<2
    const missing=mode!=='fire'&&!pack.bedroll?'bedroll':mode==='canvas'&&!pack.canvas?'canvas':undefined
    const location=missing&&(chest[missing]?'the cabin chest':day.reach.fork[missing]?'the fork cache':
      day.reach.landing[missing]?'the canoe landing':day.reach.winterPost[missing]?'the wintering post':
      day.camps.find(c=>c.bed)?.region==='crossing'?'camp in High Water':'camp in the cabin woods')
    el.querySelector('p')!.textContent=missing?
      'Collect your '+modes[missing][1].toLowerCase()+' from '+location+'.':
      !p?'Move a few steps to flatter, open ground away from water and other camps.':
      work.reason||({canvas:'Shelter from rain with a fire ring in front.',bedroll:'Bedding and a fire ring. No rain cover.',
        fire:'Bring tinder and kindling to light the fire.'})[mode]
    accept.disabled=!work||!!work.reason
    accept.classList.toggle('blocked',accept.disabled)
    accept.innerHTML=icon('clock')+'<span>'+(work?.name??'Find level ground')+'</span><kbd>1</kbd>'
  }
  button('[data-cancel]').onclick=close
  prev.onclick=()=>{i=(i+options.length-1)%options.length;display()}
  next.onclick=()=>{i=(i+1)%options.length;display()}
  for(const b of el.querySelectorAll<HTMLButtonElement>('[data-style]'))b.onclick=()=>{
    mode=b.dataset.style as Style
    options=play.scout(mode);i=0;display()
  }
  accept.onclick=()=>{close();play.pitch(options[i])}
  display()
  let minute=Math.floor(day.body.minutes),canWork=day.body.canWork
  return ()=>{
    if(minute===Math.floor(day.body.minutes)&&canWork===day.body.canWork)return
    minute=Math.floor(day.body.minutes)
    canWork=day.body.canWork
    // Keep the selected site even when the wind changes the ranking.
    display()
  }
}
