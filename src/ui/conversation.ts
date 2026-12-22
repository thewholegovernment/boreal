import {conversation,type Speaker} from '../folk/talk'
import {likeness} from '../folk/likeness'
import type {Neighbours} from '../folk/neighbour'
import type {Day} from '../survival/day'
import {actionTaps} from './context'
import {icon} from './icons'
import './conversation.css'

export function speakTo(el:HTMLElement,day:Day,who:Speaker,roll:Neighbours,close:()=>void){
  const {person,occupation,index}=who
  const {greeting,questions,remember}=conversation(day,who,roll)
  const panel=document.createElement('section')
  panel.id='conversation'
  panel.tabIndex=-1
  el.dataset.side=who.right?'left':'right'
  el.dataset.edge=who.below?'top':'bottom'
  panel.innerHTML=`
    <header>
      <div class="cameo">${likeness(index,person.woman,person.trade)}</div>
      <div><small>${occupation}</small><h2 id="speaker">${person.name}</h2></div>
    </header>
    <div class="speech" aria-live="polite" aria-atomic="true">
      <small></small><p>“${greeting}”</p>
    </div>
    <div class="ask"></div>
    <button class="farewell">${icon('back')} Farewell</button>`
  el.setAttribute('aria-label','Talk to '+person.name)
  const speech=panel.querySelector('p')!
  const prompt=panel.querySelector('.speech small')!
  const list=panel.querySelector('.ask')!
  const farewell=panel.querySelector<HTMLButtonElement>('.farewell')!
  farewell.onclick=close
  // Keep the reply in the same touch and keyboard slot as the question.
  // Only the current branch offers a follow-up. All topics can be revisited.
  let branch=-1
  const buttons=questions.map((q,i)=>{
    const b=document.createElement('button')
    b.className='pick'
    b.dataset.topic=q.id
    b.innerHTML='<kbd>'+(i+1)+'</kbd><span>'+q.question+'</span>'
    const label=b.querySelector('span')!
    b.onclick=()=>{
      b.focus({preventScroll:true})
      const follow=branch===i
      prompt.textContent=follow?q.follow:q.question
      speech.textContent='“'+(follow?q.reply:q.answer)+'”'
      remember(q.id)
      if(branch>=0){
        const old=buttons[branch]
        old.classList.remove('follow')
        old.querySelector('span')!.textContent=questions[branch].question
      }
      branch=follow?-1:i
      if(!follow){
        b.classList.add('follow')
        label.textContent=q.follow
      }else b.classList.add('heard')
      panel.scrollTop=0
    }
    list.append(b)
    return b
  })
  actionTaps(panel)
  el.append(panel)
  panel.focus({preventScroll:true})
}
