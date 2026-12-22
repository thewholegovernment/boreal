import './survey.css'
import {volumeName,cycleSound} from '../sound'
import {$,field,message} from '../input'
import {bank,district,east,height,path,stops,type Point} from './land'
import type {cairns} from './markers'

const xScale=(x:number)=>(x+east)*.15
function profile(){
  const points=[]
  for(let x=-east;x<=east;x+=5)points.push(xScale(x).toFixed(2)+','+(54-.49*height(x,path(x))).toFixed(1))
  return `<div class="transect"><span>West</span><span>2 km across</span><span>East</span></div>
  <svg viewBox="0 0 300 62" id="profile" role="img" aria-label="West to east trail elevation with your longitude marked">
    <path d="M0 55H300M0 30H300" opacity=".34" stroke-dasharray="2 3"/>
    <polygon points="0,55 ${points.join(' ')} 300,55" fill="#ad894543" />
    <path id="fix" d="M0 4V57" stroke="#fff"/>
    <circle id="bead" r="3" fill="#fff"/>
  </svg>`
}

export function guide(p:Point,marks:ReturnType<typeof cairns>,jump:(q:Point)=>void,
    follow:(direction:number)=>void,close:()=>void){
  $('tasks').innerHTML='<div><svg><use href="#peaks"/></svg><span id="district"></span></div><small id="relief"></small>'
  $('keys').innerHTML='<kbd>WASD</kbd> Move　 <kbd>Shift</kbd> Run　 <kbd>E</kbd> Cairn　 <kbd>Esc</kbd> Survey'
  $('guide').textContent='Traverse'
  $('menu').title='Terrain survey (Esc)'
  $('menu').setAttribute('aria-label','Terrain survey')
  $('openLab').hidden=true
  $('reset').hidden=true
  for(const id of ['free','slot','collisions'])field(id).parentElement!.hidden=true
  $('free').parentElement!.nextElementSibling!.setAttribute('hidden','')
  $('store').parentElement!.hidden=true
  $('help').querySelector('p')!.remove()
  $('keyboardHelp').textContent='Move with WASD or arrows. Shift to run, T to follow the trail, E for a cairn, R to reset zoom, H to hide controls.'
  $('help').insertAdjacentHTML('afterbegin',`
    <h2>Terrain survey</h2>
    <p>Follow the trail east to climb or west to reach the ford. Steer to take over. Your survival save stays separate.</p>
    <section>${profile()}
      <div id="traverse"><button id="west">Walk west</button><button id="east">Walk east</button></div>
    </section>
    <label>Start at<select id="station"></select></label><button id="visit">Go to landmark</button>
    <button id="mark">Raise cairn</button><button id="returnMark">Visit last cairn</button>
    <small>Stone markers stay here after you leave. Only the survey can see them.</small>
    <footer></footer>
    <button id="volume">Sound · ${volumeName()}</button>`)
  $('help').insertAdjacentHTML('beforeend','<a href="./">Return to Boreal</a><small>For an overnight trip, pause near your cabin in survival play and choose Overnight expedition.</small>')
  document.querySelector('main')!.insertAdjacentHTML('beforeend','<button id="walk"><svg><use href="#stride"/></svg><span></span></button>')
  const walk=$('walk')
  for(const name of Object.keys(stops)){
    for(const id of ['station','place'])$(id).append(new Option(name,name))
  }
  const visit=(point:Point)=>{close();jump(point)}
  $('volume').onclick=()=>{cycleSound();$('volume').textContent='Sound · '+volumeName()}
  $('visit').onclick=()=>visit(stops[field('station').value])
  $('travel').onclick=()=>visit(stops[field('place').value])
  $('returnMark').onclick=()=>visit(marks.marks.at(-1)!)
  const action=()=>{message(marks.toggle(p));close()}
  $('mark').onclick=action
  $('east').onclick=()=>{close();follow(1)}
  $('west').onclick=()=>{close();follow(-1)}
  let direction=0
  walk.onclick=()=>follow(direction?0:p.x>=east-2?-1:1)
  window.addEventListener('keydown',e=>{
    if(e.code==='KeyT'&&!e.repeat&&$('panel').hidden&&!e.ctrlKey&&!e.metaKey)walk.click()
  })
  const relief=$('relief'),name=$('district'),label=walk.querySelector('span')!
  function write(element:Element,text:string){if(element.textContent!==text)element.textContent=text}
  function update(y:number,grade:number,auto:number){
    if(auto!==direction)walk.setAttribute('aria-pressed',String(!!auto))
    direction=auto
    write(name,district(p.x,p.z,y))
    const trend=grade>.075?'  ·  Climbing':grade<-.075?'  ·  Descending':''
    write(relief,bank(p.x,p.z)<0?'Wading':Math.round(y)+' m'+trend)
    const off=Math.abs(p.z-path(p.x))>1.1
    if(walk.hidden!==(!direction&&off))walk.hidden=!direction&&off
    write(label,direction?'Stop':'Follow trail')
    if(!$('panel').hidden){
      const x=xScale(p.x)
      $('bead').style.display=off?'none':''
      $('traverse').hidden=off
      $('fix').setAttribute('transform','translate('+x+' 0)')
      $('bead').setAttribute('cx',String(x))
      $('bead').setAttribute('cy',String(54-.49*height(p.x,path(p.x))))
      write($('mark'),marks.nearby(p)<0?'Raise cairn':'Remove cairn')
      $('returnMark').hidden=!marks.marks.length
    }
  }
  return {update,action}
}
