import type {Day} from './survival/day'
import type {Call} from './living/frame'
import {voices,synth,type Voice,type WorkSound} from './living/audioVoices'
import {soundField,soundStage,timber} from './living/audioField'
import {onBridge} from './land'

const volumes=[0,.24,.48,.8]
const key='boreal.sound'
let level=2, mix:ReturnType<typeof createMix>|undefined
export const volumeName=()=>['Off','Soft','Medium','Full'][level]
export function cycleSound(){
  level=(level+1)%volumes.length
  try{localStorage.setItem(key,String(level))}catch{}
  unlock()
  mix?.volume()
}
function unlock(){
  if(!level||document.hidden)return
  try{
    mix??=createMix(new AudioContext())
    if(mix.ctx.state!=='running')void mix.ctx.resume().catch(()=>{})
  }catch{} // The game remains playable where Web Audio is disabled.
}
export function enableSound(){
  try{
    const stored=localStorage.getItem(key)
    if(stored&&/^[0-3]$/.test(stored))level=Number(stored)
  }catch{}
  for(const event of ['pointerdown','touchend','keydown'])window.addEventListener(event,unlock,{passive:true})
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)void mix?.ctx.suspend().catch(()=>{})
    else unlock()
  })
}
export function listen(day:Day,x:number,z:number,distance:number,shore?:number){
  if(level&&!document.hidden)mix?.update(day,x,z,distance,shore)
}
export function wildlifeCall(kind:Call,x:number,z:number,strength=1){
  if(mix&&level&&!document.hidden)mix.call(kind,x,z,strength)
}
export function villageSound(kind:WorkSound,x:number,z:number,strength=1){
  if(mix&&level&&!document.hidden)mix.call(kind,x,z,strength)
}
export function quiet(){mix?.mute()}
export function impact(gun=false){if(level)mix?.strike(gun)}

const random=(a:number,b:number)=>a+Math.random()*(b-a)
function prepare(stage:ReturnType<typeof soundStage>){
  // Some webviews disallow module workers. Spread the fallback across
  // idle periods so a single wildlife encounter never builds its own clip.
  function fallback(){
    const names=Object.keys(voices) as Voice[]
    const idle=(fn:()=>void)=>typeof window.requestIdleCallback==='function'
      ?window.requestIdleCallback(fn,{timeout:500}):window.requestAnimationFrame(fn)
    const build=()=>{
      const name=names.pop()
      if(!name)return
      stage.store(name,synth(name))
      idle(build)
    }
    idle(build)
  }
  try{
    const worker=new Worker(new URL('./living/audioWorker.ts',import.meta.url),{type:'module'})
    worker.onmessage=({data})=>{
      if(!data){worker.terminate();return}
      stage.store(data.name,data.audio)
    }
    worker.onerror=e=>{e.preventDefault();worker.terminate();fallback()}
  }catch{fallback()}
}
function createMix(ctx:AudioContext){
  const master=ctx.createGain()
  master.gain.value=0
  master.connect(ctx.destination)
  const stage=soundStage(ctx,master)
  prepare(stage)
  // A single stereo noise field. Separate play heads, rates and resonances
  // keep the continuous layers independent of one another and the frame rate.
  const field=ctx.createBuffer(2,ctx.sampleRate*3,ctx.sampleRate)
  for(let i=0;i<2;i++){
    const data=field.getChannelData(i)
    for(let j=0;j<data.length;j++)data[j]=random(-1,1)
  }
  function noise(freq:number,rate=1,out:AudioNode=master){
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
    source.buffer=field
    source.loop=true
    source.playbackRate.value=rate
    filter.type='bandpass'
    filter.frequency.value=freq
    filter.Q.value=.85
    gain.gain.value=0
    source.connect(filter).connect(gain).connect(out)
    return {source,filter,gain:gain.gain}
  }
  function bed(freq:number,rate:number,directional=false){
    const stereo=directional?ctx.createStereoPanner():undefined
    stereo?.connect(master)
    const n=noise(freq,rate,stereo)
    n.source.start(0,random(0,3))
    return (amount:number,tone=freq,pan=0)=>{
      n.gain.setTargetAtTime(amount,ctx.currentTime,.32)
      n.filter.frequency.setTargetAtTime(tone,ctx.currentTime,.4)
      stereo?.pan.setTargetAtTime(pan,ctx.currentTime,.21)
    }
  }
  const wind=bed(240,.69),leaves=bed(1700,.92,true),rain=bed(3400,1),fire=bed(330,.59)
  const water=bed(710,.81,true),falls=bed(330,.61,true)
  function envelope(g:AudioParam,t:number,peak:number,length:number,attack:number){
    g.setValueAtTime(0,t)
    g.linearRampToValueAtTime(peak,t+attack)
    g.exponentialRampToValueAtTime(.00001,t+length)
  }
  function burst(freq:number,peak:number,length:number,delay=0,attack=.004){
    const t=ctx.currentTime+delay,n=noise(freq,random(.8,1))
    envelope(n.gain,t,peak,length,attack)
    n.source.start(t,random(0,3))
    n.source.stop(t+length)
  }
  function note(from:number,to:number,peak:number,length:number,delay=0){
    const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain()
    o.frequency.setValueAtTime(from,t)
    o.frequency.exponentialRampToValueAtTime(to,t+length)
    envelope(g.gain,t,peak,length,.018)
    o.connect(g).connect(master)
    o.start(t);o.stop(t+length)
  }
  function strike(gun:boolean){
    burst(1700,gun?.55:.31,.22)
    burst(155,gun?1.5:.71,gun?1.4:.37)
    if(gun){burst(320,.28,1.55,.19,.06);stage.strike()}
    else note(random(180,220),90,.12,.18)
  }
  let active=false,next=0,step=0,pop=0,thunder=0,drop=0
  function volume(){master.gain.setTargetAtTime(active?volumes[level]:0,ctx.currentTime,.055)}
  function mute(){if(active){active=false;volume();step=0}}
  function call(kind:Call|WorkSound,x:number,z:number,strength:number){
    if(active&&ctx.state==='running')stage.call(kind,x,z,strength)
  }
  function update(day:Day,x:number,z:number,distance:number,shoreDistance?:number){
    if(ctx.state!=='running')return
    const t=ctx.currentTime,e=day.air,inside=day.inside
    if(!active){active=true;volume();next=t;stage.reset()}
    step+=distance
    if(step>.81){
      step%=.81
      const boards=inside||shoreDistance===undefined&&(day.away?timber(x,z):onBridge(x,z))
      burst(boards?153:225,random(.22,.34),.22)
      if(boards)note(120,78,.041,.15)
      else if(!day.wading&&e.pools>.2&&e.snow<.11&&e.temperature>0){
        burst(730,.097,.25,.016,.023)
        burst(random(1470,2400),.093*e.pools,.17,.063,.022)
      }else burst(day.wading?3100:e.snow>.25?1480:930,day.wading?.14:.081,.28,.018,.026)
    }
    if(t>thunder&&e.flash>.025){
      thunder=t+6
      burst(98,inside?.56:1.1,4.5,.84,.18)
      burst(168,inside?.24:.47,2.9,1.35,.25)
    }
    if(t<next)return
    next=t+.085
    const field=soundField(day,x,z,shoreDistance)
    stage.update(day,x,z,field)
    const {fir,grass,burn,ridge,birch,mill,lake,roof,edge}=field
    const gust=.83+.13*Math.sin(t*.74+x*.088-z*.062)+.09*Math.sin(t*1.73)
    const breeze=gust*(.19+e.wind),cover=roof?.23:day.sheltered?.62:1
    const sweep=.38*Math.sin(.47*t)*e.wind+.19*(.914*e.windX-.407*e.windZ)
    wind(cover*breeze*(.51+.14*grass-.13*fir+.18*ridge),roof?162:150+190*breeze+260*fir+710*ridge)
    leaves(roof?0:breeze*cover*(.035+.092*e.leaves+.079*fir+.04*birch*e.leaves)*
      Math.max(0,1-.6*grass-.55*burn-.64*ridge),1400+450*gust+720*birch-470*fir,sweep)
    rain(e.rain*(roof?.145:.18),roof?690:3350)
    if(e.rain>.08&&t>drop){
      burst(roof?random(395,714):random(1700,4200),.073*e.rain,.12)
      drop=t+random(.04,.36)/e.rain
    }
    const open=1-.89*e.ice
    const current=.266*Math.exp(-Math.max(0,edge)/5)*(1-.64*lake)
    water(cover*open*(current+.112*mill),660+gust*188+430*mill,field.riverPan)
    falls(cover*field.falls*.68*(.48+open*.52),253+gust*138,.8*field.fallPan)
    const heat=day.fire.intensity*Math.exp(-day.fireDistance/(inside?6:3))
    fire(heat*.34*gust)
    if(heat>.025&&t>pop){
      burst(random(960,4300),heat*random(.16,.42),random(.045,.17))
      pop=t+random(.11,.88)
    }
  }
  return {ctx,volume,mute,update,strike,call}
}
