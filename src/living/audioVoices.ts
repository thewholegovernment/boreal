import {rng,smooth} from '../land'

// One synthesized mono clip per sound. A wingbeat, for
// instance, can have six separate strokes without starting six audio nodes.
// Fields are duration (including the tail), peak level, audible distance,
// and minimum gap in seconds between successive calls of this kind.
const work={
  hammer:   [.78,.20,32,.62],
  saw:      [.46,.083,25,.4],
  chop:     [.42,.245,29,.61],
  crate:    [.31,.129,14,.41],
  carpentry:[.29,.195,23,.46]
} as const
export type WorkSound=keyof typeof work
export const voices={
  loon:   [2.68,.109,80,3],
  duck:   [.52,.125,32,.21],
  wings:  [.82,.179,26,.46],
  splash: [.72,.205,25,.22],
  beaver: [1.39,.31,44,1],
  chatter:[.5,.071,18,.34],
  knock:  [.97,.216,61,.37],
  crow:   [.64,.104,49,.31],
  rustle: [.54,.14,19,.22],
  hawk:   [1.81,.076,87,3],
  hoof:   [.245,.231,21,.095],
  bough:  [.95,.24,36,.7],
  drip:   [.196,.07,10,.11],
  thrush: [1.46,.049,52,5],
  finch:  [1.11,.043,42,4],
  owl:    [2.37,.065,69,13],
  frog:   [1.17,.068,27,1.25],
  cricket:[1.84,.028,21,2],
  creak:  [1.6,.069,34,4],
  paddle: [.89,.186,25,.52],
  wave:   [2.27,.105,14,1.8],
  ...work
} as const
export type Voice=keyof typeof voices
export const sampleRate=24000
const {sin,cos,exp,PI,min,max,floor}=Math,tau=2*PI

export function synth(name:Voice){
  const data=new Float32Array(Math.round(voices[name][0]*sampleRate))
  const rand=rng(4874+name.charCodeAt(0)*13421+name.length)
  // Each gesture uses a phase-continuous fundamental and one auxiliary
  // noise band. Bright hiss, hollow wood or breath follow the moving pitch.
  function layer(start:number,seconds:number,signal:(t:number,u:number)=>number){
    const base=floor(start*sampleRate),n=min(data.length-base,floor(seconds*sampleRate))
    for(let i=0;i<n;i++){
      const u=i/n
      data[i+base]+=signal(i/sampleRate,u)*min(1,i/18,(n-i)/80)
    }
  }
  function air(band:number){
    // State-variable bandpass. Keep the transition well below Nyquist.
    const f=2*sin(PI*band/sampleRate)
    let low=0,mid=0
    return ()=>{
      low+=f*mid
      mid+=f*(rand()-.5-low-.55*mid)
      return mid
    }
  }
  function breath(start:number,seconds:number,band:number,gain:number,attack=.25){
    const bandpass=air(band)
    layer(start,seconds,(_,u)=>bandpass()*gain*smooth(0,attack,u)*smooth(1,attack,u))
  }
  function pipe(start:number,seconds:number,gain:number,pitch:(u:number)=>number,reed=0){
    const band=air(1550),jitter=air(49)
    let phase=0
    layer(start,seconds,(t,u)=>{
      phase+=tau*pitch(u)*(1+.057*jitter())/sampleRate
      const edge=sin(phase)+(.047+reed)*sin(2*phase)+reed*(sin(3*phase)+.53*sin(4*phase))
      return gain*smooth(0,.16,u)*smooth(1,.59,u)*(edge*(1+.08*sin(53*t))+.241*band())
    })
  }
  function hit(start:number,freq:number,gain:number,ring:number){
    const crack=air(2810),knuckle=air(freq*1.52)
    layer(start,ring*5,(t)=>{
      const p=t*tau*freq
      // Irregular modes decay much faster than the low thud. Let the
      // scrape of the bark outlast the highest resonances.
      return gain*((.23*sin(p)+1.65*knuckle())*exp(-t/ring)
        +exp(-t*2/ring)*(.2*sin(1.661*p)+.13*sin(3.168*p+.48)+.11*sin(2.34*p+1.3))
        +crack()*1.52*exp(-t*3/ring))
    })
  }
  function drops(start:number,count:number,trailing:number){
    for(let i=0;i<count;i++){
      const hz=644+rand()**2*3360
      const at=start+.028+rand()**2*trailing
      pipe(at,.004+rand()*.008,.019+rand()*.036,u=>hz*(1+u*.15))
      breath(at,.012+rand()*.023,hz,.037+rand()*.077,.13)
    }
  }
  switch(name){
    case 'hammer':
      // The anvil has a short, hard attack with unevenly spaced
      // resonances. The high partials die away well before the body.
      hit(0,247,.72,.032)
      layer(0,.78,t=>
        (.26*sin(t*tau*917)+.12*sin(t*tau*925))*exp(-t/.135)
        +.45*sin(t*tau*1687)*exp(-t/.086)+.32*sin(t*tau*3023)*exp(-t/.047))
      break
    case 'saw':{
      // Teeth bite more rapidly in the middle of the stroke. Let the
      // board resonate beneath the rasp, then leave air at each reversal.
      const timber=air(381),teeth=air(2120),grain=air(118)
      let phase=0
      layer(0,.46,(_,u)=>{
        const pressure=sin(PI*u)
        phase+=tau*(34+93*pressure+38*grain())/sampleRate
        return pressure*(.56*timber()+teeth()*(.76+.38*sin(phase)+.16*sin(2*phase)))
      })
      break
    }
    case 'chop':
      hit(0,184,1,.058)
      hit(.012,343,.44,.023)
      breath(.012,.125,1870,.56,.07)
      for(let i=0;i<6;i++)hit(.061+rand()**2*.24,438+rand()*420,.06+.09*rand(),.012)
      break
    case 'crate':
      hit(0,118,.84,.04)
      hit(.042,229,.3,.024)
      breath(.02,.25,672,.41,.14)
      break
    case 'carpentry':
      hit(0,371,.97,.032)
      layer(0,.19,t=>.4*sin(t*tau*2138)*exp(-t/.027))
      hit(.079,317,.23,.018)
      break
    case 'loon':
      pipe(0,1.82,.88,u=>493+88*smooth(.04,.24,u)+156*smooth(.244,.32,u)-88*smooth(.69,1,u)+5*sin(49*u)+9*sin(9*u))
      pipe(.19,1.29,.053,u=>498+242*smooth(.04,.36,u)-56*smooth(.76,1,u)+7*sin(48*u))
      break
    case 'hawk':
      pipe(0,1.12,.47,u=>2195-942*u+302*sin(u*3)+32*sin(81*u)+14*sin(222*u),.215)
      breath(.09,.86,2904,.32)
      break
    case 'thrush':
      pipe(0,.27,.82,u=>1880+518*u+160*sin(5*u))
      pipe(.276,.14,.7,u=>2280+675*u)
      pipe(.44,.36,.63,u=>2928-869*u+173*sin(u*19))
      pipe(.72,.22,.34,u=>2650+547*u)
      break
    case 'finch':
      for(let k=0;k<5;k++)pipe(k*.159+.032*rand(),.089+.042*rand(),.49+.45*rand(),u=>3000+442*sin(k*3.6)+841*sin(u*3.6+k))
      break
    case 'owl':
      pipe(0,.52,.96,u=>387+59*sin(PI*u)-52*u,.12)
      pipe(.69,.169,.64,u=>386-39*u)
      pipe(.92,.62,.79,u=>346+37*sin(PI*u)-63*u,.15)
      break
    case 'frog':
      for(let k=0;k<3;k++){
        const p=435+36*rand()
        for(let i=0;i<7;i++){
          const at=k*.34+.026*i
          pipe(at,.021,.47+rand()*.4,u=>p-50*u+11*i,.51)
          breath(at,.026,770,.68)
        }
      }
      break
    case 'cricket':
      for(let i=0;i<4;i++){
        const p=4090+rand()*175
        for(let j=0;j<5;j++)pipe(i*.447+j*.031,.022,.8+rand()*.31-j*.055,u=>p*(1+.014*sin(u*2.6)))
      }
      break
    case 'duck':
    case 'crow':{
      const crow=name==='crow',band=air(crow?1740:1120),rattle=air(136)
      let phase=0
      layer(0,crow?.37:.241,(t,u)=>{
        const pitch=crow?536+123*sin(PI*u)-103*u:308+62*sin(PI*u)-146*u
        phase+=tau/sampleRate*pitch*(1+.046*sin(t*72)+rattle()*1.13)
        const reed=.31*sin(phase)+.43*sin(2*phase)+.36*sin(3*phase)+.22*sin(5*phase)
        return smooth(0,.067,u)*smooth(1,.48,u)*(reed*(.71+.29*cos(2*PI*33*t))+.49*band())
      })
      break
    }
    case 'chatter':
      for(let i=0;i<4;i++){
        const p=2040+rand()*375
        pipe(i*.085,.061,.6,u=>p+740*sin(u*5.4),.15)
        breath(i*.085,.05,3210,.56)
      }
      break
    case 'knock':
      for(let j=0;j<6;j++)hit(.105*j-.0004*j*j,491+rand()*37,.86-.059*j,.018)
      break
    case 'wings':
      for(let j=0;j<6;j++){
        const a=.84-.12*j
        breath(j*.111,.142,218,2.4*a,.43)
        breath(j*.111+.047,.067,1570,.42*a)
        breath(j*.111+.09,.075,880,.39*a)
      }
      break
    case 'rustle':
      for(let j=0;j<23;j++)breath(rand()*.36,.036+rand()*.133,810+2980*rand(),.23+rand()*.21)
      break
    case 'hoof':
      hit(0,177,.76,.024)
      hit(.022,260,.54,.019)
      breath(.015,.158,732,.79)
      break
    case 'bough':
      hit(.035,211,.78,.041)
      hit(0,417,.86,.026)
      hit(.061,249,.31,.031)
      breath(.022,.204,2530,.35)
      breath(.207,.52,819,.32)
      for(let i=0;i<11;i++)breath(rand()**2*.39,.039+rand()*.12,310+2814*rand(),.31)
      break
    case 'creak':
      // Bark under strain slips in short, catching runs. More frequent
      // slips while the load builds, then two or three knocks as it eases.
      for(let t=0;t<1.16;){
        const load=sin(PI*t/1.16)**2
        hit(t,413+174*load,.19+rand()*.23,.013)
        t+=(.075-.064*load)*(.52+rand())
      }
      breath(.08,1.43,106,1.12,.41)
      break
    case 'wave':
      breath(0,2.2,287,1.32,.41)
      breath(.46,1.54,1446,.327,.28)
      drops(.64,166,.97)
      break
    case 'paddle':
      hit(0,149,.84,.053)
      breath(.008,.39,510,.86,.13)
      breath(.118,.61,1700,.235)
      drops(0,43,.45)
      break
    case 'drip':
      pipe(0,.011,.24,u=>1068+315*u)
      breath(0,.077,2905,.44,.08)
      break
    case 'splash':
    case 'beaver':{
      const slap=name==='beaver'
      if(slap)hit(0,118,1.07,.078)
      breath(0,.242,450,1.43,.08)
      breath(.014,slap?.97:.43,1644,.48,.11)
      drops(0,slap?157:108,slap?.77:.31)
      break
    }
  }
  // A little reflection off a distant bank lets long calls carry.
  if(name==='loon'||name==='hawk'||name==='owl'||name==='knock'||name==='crow'){
    for(const [delay,gain] of [[.083,.087],[.148,.075],[.257,.061],[.39,.041],[.538,.022]]){
      const offset=floor(sampleRate*delay)
      for(let i=data.length-1;i>=offset;i--)data[i]+=gain*data[i-offset]
    }
  }
  let peak=.001
  for(let i=0;i<data.length;i++)peak=max(peak,Math.abs(data[i]))
  for(let i=0;i<data.length;i++)data[i]=data[i]/peak*min(1,(data.length-i)/240)
  return data
}
