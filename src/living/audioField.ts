import {smooth,marsh,bank} from '../land'
import {crossing,deep,meadow,fen,scar,vale,overlook,town} from '../high/land'
import {bank as upstream,onLogs,bridgeZ,span,crest} from '../crossing/land'
import type {Day} from '../survival/day'
import type {Call} from './frame'
import {sampleRate,voices,type Voice,type WorkSound} from './audioVoices'

const {max,min,hypot,cos,sin,abs,PI}=Math
const random=(a:number,b:number)=>a+Math.random()*(b-a)

// Orthographic right axis for the game's 24° camera yaw. Keep close
// sources centred while a bird crossing the screen changes sides.
export const bearing=(dx:number,dz:number)=>(dx*.913545-dz*.406737)/(2+hypot(dx,dz))
export function timber(x:number,z:number){
  return crossing(x,z)||onLogs(x,z)||abs(z-bridgeZ)<1&&abs(x)<=span/2
}

// The banks are also the audio geography. Listen along the local normal
// so the river moves from one ear to the other when crossing a bridge.
export function soundField(day:Day,x:number,z:number,trialBank?:number){
  const outer=day.away&&trialBank===undefined,home=!day.away&&trialBank===undefined
  const shore=outer?upstream:bank
  const edge=trialBank??shore(x,z)
  const dx=edge<22&&trialBank===undefined?shore(x-1,z)-shore(x+1,z):0
  const dz=edge<22&&trialBank===undefined?shore(x,z-1)-shore(x,z+1):0
  const riverPan=.56*bearing(dx*6,dz*6)
  const fallX=outer?-115:13,fallZ=outer?-816:-23
  const falls=trialBank===undefined?smooth(outer?65:31,3,hypot(x-fallX,z-fallZ)):0
  const mill=outer?smooth(36,4,hypot(x-386,z-959)):0
  const lake=outer?max(smooth(193,89,abs(z+421)),smooth(37,16,abs(z+61)),smooth(-473,-624,x)*smooth(-393,-522,z))
    :home?smooth(21,6,abs(z+72)):0
  const swamp=outer?max(fen(x,z),smooth(26,8,hypot(x+11,z-46))):home?marsh(x,z):0
  const fir=outer?deep(x,z):home?smooth(31,62,abs(x))*.56:0
  const grass=outer?max(meadow(x,z),smooth(19,7,hypot(x+66,z-26))):0
  const burn=outer?max(scar(x,z),smooth(22,8,hypot(x+76,z+52))):0
  const ridge=outer?max(crest(x,z),overlook(x,z)):0
  const birch=outer?max(vale(x,z),smooth(22,6,hypot(x-56,z-19))):0
  const roof=day.inside||outer&&day.sheltered&&!day.inBedroll
  return {edge,riverPan,falls,fallPan:bearing(fallX-x,fallZ-z),mill,lake,swamp,fir,grass,burn,ridge,birch,roof,
    village:outer&&town(x,z)}
}
export type SoundField=ReturnType<typeof soundField>

type Emitter={x:number,z:number,source:AudioBufferSourceNode,gain:GainNode,pan:StereoPannerNode,level:number,range:number}

export function soundStage(ctx:BaseAudioContext,out:AudioNode){
  const cache=new Map<Voice,AudioBuffer>()
  function store(name:Voice,audio:Float32Array){
    const clip=ctx.createBuffer(1,audio.length,sampleRate)
    clip.getChannelData(0).set(audio)
    cache.set(name,clip)
  }
  const ready=new Map<Voice,number>()
  const live=new Set<Emitter>()
  let x=0,z=0,cover=1
  function place(v:Emitter,first:boolean){
    const dx=v.x-x,dz=v.z-z,d=hypot(dx,dz)
    const amp=v.level*cover*smooth(v.range,v.range*.23,d)/(1+d*.068)
    if(first){
      v.pan.pan.value=bearing(dx,dz)
      v.gain.gain.value=amp
    }else{
      v.pan.pan.setTargetAtTime(bearing(dx,dz),ctx.currentTime,.057)
      v.gain.gain.setTargetAtTime(amp,ctx.currentTime,.062)
    }
  }
  function emit(name:Voice,u:number,v:number,strength=1){
    const now=ctx.currentTime
    if(live.size>=8||now<(ready.get(name)??0))return
    const [,peak,range,gap]=voices[name]
    if(!(strength>0)||hypot(u-x,v-z)>=range)return
    const clip=cache.get(name)
    if(!clip)return
    ready.set(name,now+gap)
    const source=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
    source.buffer=clip
    // Repeated blows land on the same anvil, so keep its ring in tune.
    source.playbackRate.value=name==='hammer'?random(.986,1.014):random(.93,1.07)
    source.connect(gain).connect(pan).connect(out)
    const voice={x:u,z:v,source,gain,pan,level:peak*min(1.45,strength),range}
    place(voice,true)
    live.add(voice)
    source.onended=()=>{
      live.delete(voice)
      source.disconnect();gain.disconnect();pan.disconnect()
    }
    source.start()
  }
  // No backlog of calls when leaving a journal or during time compression.
  // The next quiet interval runs on the audio clock, independently of speed.
  let next=0,paddle=0,wave=0,hush=0
  function strike(){hush=ctx.currentTime+random(9,18)}
  function call(kind:Call|WorkSound,u:number,v:number,strength=1){
    if(ctx.currentTime<hush&&['loon','knock','chatter','hawk','crow'].includes(kind))return
    emit(kind,u,v,strength)
  }
  function update(day:Day,u:number,v:number,field:SoundField){
    const {swamp,fir,grass,burn,lake,birch,ridge,mill,roof,edge,village}=field
    x=u;z=v;cover=roof?.24:day.sheltered?.65:1
    for(const voice of live)place(voice,false)
    const t=ctx.currentTime,e=day.air
    // Eighteen paddles at .387 radians per second, slowing as the mill ices.
    if(mill>.02&&e.ice<.9&&t>=paddle){
      paddle=t+2*PI/(18*.387*(1-e.ice))
      emit('paddle',386,959,(1-e.ice)*mill)
    }
    if(lake>.3&&edge<8&&t>=wave&&e.ice<.53){
      wave=t+random(2.37,6.74)
      const d=2+max(0,edge)
      const shore=day.away?upstream:bank
      emit('wave',x+d*(shore(x-1,z)-shore(x+1,z))*.5,z+d*(shore(x,z-1)-shore(x,z+1))*.5,
        lake*(.5+.68*e.wind)*(1-e.ice))
    }
    if(t<next)return
    const dawn=abs(e.hour-e.sunrise)<1.4,dusk=abs(e.hour-e.sunset)<1.8
    next=t+random(6,17)*(1+e.winter*1.55)*(dawn||dusk?.62:1)
    // The distances are real. If a player moves, a distant call stays put.
    const a=random(0,PI*2)
    function nearby(name:Voice,d:number,amount=1){
      emit(name,x+d*cos(a),z+d*sin(a),amount)
    }
    if(roof){
      next=t+random(11,40)
      if(Math.random()<.6)nearby('creak',random(2,5),1+e.wind)
      return
    }
    const r=Math.random()
    if(!village&&grass<.43&&r<.12+.31*e.wind+.14*burn+.08*fir){
      const snap=Math.random()<.34
      nearby(snap?'bough':'creak',random(7,21),.49+fir*.45+burn*.32+e.wind*.43)
      return
    }
    // Wind and storms mask small callers. Bare winter woods have longer rests.
    if(t<hush||e.rain>.18||e.snowfall>.15||e.wind>.66||r>.93)return
    if(e.temperature>9&&e.ice<.25&&(dusk||e.daylight<.58)){
      if(swamp>.27||edge<4){
        nearby('frog',random(4,15),.54+swamp*.55)
        next=t+random(2.6,7.5)
        return
      }
      if(grass+birch>.31||(!day.away&&r<.73)){
        nearby('cricket',random(3,11))
        return
      }
    }
    if(e.daylight<.15&&!village&&r<.51)nearby('owl',random(15,36))
    else if(e.daylight>.55&&!village&&ridge<.67)
      nearby(r<.52?'finch':'thrush',random(6,22),(.73+birch*.41)*(dawn?1.4:1))
  }
  function reset(){
    next=ctx.currentTime+random(3,9)
    paddle=wave=hush=0
    for(const voice of live)voice.source.stop()
    live.clear()
    ready.clear()
  }
  return {call,update,reset,strike,store}
}
