import type {Day} from './survival/day'
import {deep,meadow,crossing,fen} from './high/land'
import {bank,onBridge} from './land'
import {bank as upstream} from './crossing/land'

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
export function quiet(){mix?.mute()}
export function impact(gun=false){if(level)mix?.strike(gun)}

const random=(a:number,b:number)=>a+Math.random()*(b-a)
function createMix(ctx:AudioContext){
  const master=ctx.createGain()
  master.gain.value=0
  master.connect(ctx.destination)
  // A single stereo noise field. Separate play heads, rates and resonances
  // keep the continuous layers independent of one another and the frame rate.
  const field=ctx.createBuffer(2,ctx.sampleRate*3,ctx.sampleRate)
  for(let i=0;i<2;i++){
    const data=field.getChannelData(i)
    for(let j=0;j<data.length;j++)data[j]=random(-1,1)
  }
  function noise(freq:number,rate=1){
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
    source.buffer=field
    source.loop=true
    source.playbackRate.value=rate
    filter.type='bandpass'
    filter.frequency.value=freq
    filter.Q.value=.85
    gain.gain.value=0
    source.connect(filter).connect(gain).connect(master)
    return {source,filter,gain:gain.gain}
  }
  function bed(freq:number,rate:number){
    const n=noise(freq,rate)
    n.source.start(0,random(0,3))
    return (amount:number,tone=freq)=>{
      n.gain.setTargetAtTime(amount,ctx.currentTime,.32)
      n.filter.frequency.setTargetAtTime(tone,ctx.currentTime,.4)
    }
  }
  const wind=bed(240,.69),leaves=bed(1700,.92),rain=bed(3400,1),water=bed(710,.81),fire=bed(330,.59)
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
    if(gun)burst(320,.28,1.55,.19,.06)
    else note(random(180,220),90,.12,.18)
  }
  let active=false,next=0,step=0,pop=0,bird=0,chirp=0,thunder=0,drop=0
  function volume(){master.gain.setTargetAtTime(active?volumes[level]:0,ctx.currentTime,.055)}
  function mute(){if(active){active=false;volume();step=0}}
  function update(day:Day,x:number,z:number,distance:number,shoreDistance?:number){
    if(ctx.state!=='running')return
    const t=ctx.currentTime,e=day.air,inside=day.inside
    if(!active){active=true;volume();next=t;bird=t+random(3,10)}
    step+=distance
    if(step>.81){
      step%=.81
      const boards=inside||day.away&&crossing(x,z)||(shoreDistance===undefined&&!day.away&&onBridge(x,z))
      burst(boards?153:225,random(.22,.34),.22)
      if(boards)note(120,78,.041,.15)
      else burst(day.wading?3100:e.snow>.25?1480:930,day.wading?.14:.081,.28,.018,.026)
    }
    if(t>thunder&&e.flash>.025){
      thunder=t+6
      burst(98,inside?.56:1.1,4.5,.84,.18)
      burst(168,inside?.24:.47,2.9,1.35,.25)
    }
    if(t<next)return
    next=t+.085
    const gust=.83+.13*Math.sin(t*.74)+.09*Math.sin(t*1.73)
    const breeze=gust*(.19+e.wind)
    const wild=day.away&&shoreDistance===undefined
    const fir=wild?deep(x,z):0,grass=wild?meadow(x,z):0
    const fall=wild?Math.exp(-Math.hypot(x+115,z+816)/22):0
    wind(breeze*(inside?.21:.55+.13*grass-.12*fir),150+190*breeze+260*fir)
    leaves(inside?0:breeze*(.035+.092*e.leaves)*(1+.64*fir-.74*grass),1400+450*gust)
    rain(e.rain*(inside?.12:.18),inside?710:3350)
    if(e.rain>.08&&t>drop){
      burst(inside?480:random(1700,4200),.073*e.rain,.12)
      drop=t+random(.04,.36)/e.rain
    }
    const shore=shoreDistance??(day.away?upstream(x,z):bank(x,z))
    water(inside?0:.275*Math.exp(-Math.max(0,shore)/5)*(1-.8*e.ice)+fall*.62,690+gust*180+fall*490)
    const heat=day.fire.intensity*Math.exp(-day.fireDistance/(inside?6:3))
    fire(heat*.34*gust)
    if(heat>.025&&t>pop){
      burst(random(960,4300),heat*random(.16,.42),random(.045,.17))
      pop=t+random(.11,.88)
    }
    if(wild&&t>chirp&&e.temperature>11&&e.rain<.1&&e.daylight<.62&&fen(x,z)>.35){
      const hz=random(3300,4250)
      for(let i=0;i<3;i++)note(hz,hz*1.045,.008,.074,i*.111)
      chirp=t+random(3.4,14)
    }
    if(t>bird&&!inside&&e.daylight>.66&&e.wind<.48&&e.rain<.12&&e.snowfall<.1){
      const f=random(1640,2820),v=random(.012,.028)
      note(f,f*1.23,v,.21)
      note(f*1.16,f*.84,v*.8,.29,.19)
      if(Math.random()<.45)note(f*.94,f*1.18,v*.55,.19,.47)
      bird=t+random(12,38)*(1+e.winter*2)
    }
  }
  return {ctx,volume,mute,update,strike}
}
