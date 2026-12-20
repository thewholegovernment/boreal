import {Vector2} from 'three'
export const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
export const field=(id:string)=> $<HTMLInputElement>(id)
export const mobile=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
let timer=0
export function message(text:string){
  $('message').textContent=text
  $('message').style.opacity='1'
  clearTimeout(timer)
  timer=window.setTimeout(()=>$('message').style.opacity='0',2650)
}

async function fullscreen(){
  if(document.fullscreenElement){await document.exitFullscreen();return}
  try{
    await document.documentElement.requestFullscreen({navigationUI:'hide'})
    try{
      const orientation=screen.orientation as ScreenOrientation & {lock:(o:string)=>Promise<void>}
      await orientation.lock('landscape')
    }catch{if(innerWidth<innerHeight)message('Rotate your device for landscape')}
  }catch{message('Fullscreen unavailable · Rotate for landscape')}
}
export function controls(canvas:HTMLCanvasElement,act:()=>void,zoom:(factor:number)=>void,reset:()=>void){
  const keys=new Set<string>(),joy=new Vector2(),stick=$('stick'),thumb=stick.firstElementChild as HTMLElement
  let running=false,id=-1
  function release(){
    id=-1;joy.set(0,0);thumb.style.transform='';keys.clear()
  }
  const panel=$('panel')
  function show(which=''){
    release()
    panel.hidden=!which
    $('help').hidden=which!=='guide';$('tools').hidden=which!=='dev'
    for(const tab of ['guide','dev'])$(tab).classList.toggle('active',which===tab)
    panel.scrollTop=0
  }
  const clean=()=>{show();document.body.classList.toggle('clean')}
  $('menu').onclick=()=>show('guide')
  $('close').onclick=()=>show()
  $('guide').onclick=()=>show('guide')
  $('dev').onclick=()=>show('dev')
  $('clean').onclick=clean
  // Secondary touch pointers don't reliably produce a click while steering.
  function multiTouch(button:HTMLElement,action:()=>void){
    let touched=-Infinity
    button.onpointerdown=e=>{if(e.pointerType==='touch'){touched=performance.now();e.preventDefault();action()}}
    button.onclick=e=>{if(performance.now()-touched>500 || e.detail===0)action()}
  }
  multiTouch($('collect'),act)
  $('full').onclick=fullscreen
  document.onfullscreenchange=()=>{
    if(!document.fullscreenElement)screen.orientation?.unlock?.()
  }
  field('mobile').checked=mobile
  const setTouch=()=>{document.body.classList.toggle('mobile',field('mobile').checked);release()}
  setTouch();field('mobile').onchange=setTouch
  multiTouch($('run'),()=>{
    running=!running
    $('run').setAttribute('aria-pressed',String(running))
  })
  function drag(e:PointerEvent){
    if(e.pointerId!==id)return
    const r=stick.getBoundingClientRect(),max=(r.width-thumb.offsetWidth)*.5
    joy.set(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2).divideScalar(max).clampLength(0,1)
    thumb.style.transform='translate('+joy.x*max+'px,'+joy.y*max+'px)'
  }
  stick.onpointerdown=e=>{
    if(id>=0)return
    id=e.pointerId;stick.setPointerCapture(id);drag(e)
  }
  stick.onpointermove=drag
  stick.onlostpointercapture=e=>{if(e.pointerId===id)release()}
  const points=new Map<number,Vector2>()
  canvas.onpointerdown=e=>{
    if(document.body.classList.contains('clean')){clean();return}
    if(!panel.hidden){show();return}
    canvas.setPointerCapture(e.pointerId)
    points.set(e.pointerId,new Vector2(e.clientX,e.clientY))
  }
  canvas.onpointermove=e=>{
    const point=points.get(e.pointerId)
    if(!point)return
    const other=[...points.values()].find(p=>p!==point)
    const before=other?.distanceTo(point)
    point.set(e.clientX,e.clientY)
    if(other && before && before>10)zoom(point.distanceTo(other)/before)
  }
  canvas.onlostpointercapture=e=>points.delete(e.pointerId)
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0012))}
  window.onblur=()=>{release();points.clear()}
  window.onkeydown=e=>{
    if(document.getElementById("animation-lab"))return
    if(e.ctrlKey||e.metaKey||e.altKey)return
    if(e.code==='Escape'||e.code==='Backquote'){
      if(document.body.classList.contains('clean'))clean()
      else show(panel.hidden?(e.code==='Escape'?'guide':'dev'):'')
      return
    }
    if(e.code==='KeyH'){if(!e.repeat)clean();return}
    if(!panel.hidden)return
    keys.add(e.code)
    if(e.code.startsWith('Arrow'))e.preventDefault()
    if(e.code==='Equal'||e.code==='NumpadAdd')zoom(1.1)
    if(e.code==='Minus'||e.code==='NumpadSubtract')zoom(1/1.1)
    if(e.repeat)return
    if(e.code==='KeyE')act()
    if(e.code==='KeyR')reset()
    if(e.code==='KeyF')void fullscreen()
  }
  window.onkeyup=e=>keys.delete(e.code)
  const down=(a:string,b:string)=>Number(keys.has(a)||keys.has(b))
  const axis=new Vector2()
  return {
    show,
    direction(){
      axis.set(down('ArrowRight','KeyD')-down('ArrowLeft','KeyA'),down('ArrowDown','KeyS')-down('ArrowUp','KeyW'))
      if(!axis.lengthSq() && joy.length()>.1)axis.copy(joy)
      if(axis.lengthSq())$('keys').style.opacity='0'
      return axis.clampLength(0,1).multiplyScalar((running&&id>=0)||down('ShiftLeft','ShiftRight')?4.7:2.25)
    }
  }
}
