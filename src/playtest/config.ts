// Identical experiment definitions for the worker, CLI and replay recipes.
export const people=['Newcomer','Homesteader','Explorer','Hunter','Cautious','Wanderer'] as const
export type Persona=typeof people[number]
export const seasons={spring:91,summer:180,autumn:247,winter:9}
export const skies=['natural','clear','rain','storm','fog','blizzard'] as const
export const kits=['standard','lean','outfitted'] as const
export const presets={
  quick:[6,2,'autumn'],first:[12,7,'autumn'],autumn:[12,75,'autumn'],winter:[12,30,'winter'],
  expedition:[12,14,'summer'],exploration:[18,21,'spring'],hunting:[12,7,'autumn'],
  economy:[6,21,'autumn'],wilderness:[6,30,'winter'],
  annual:[6,365,'spring'],overnight:[60,90,'autumn']
} as const
export type Preset=keyof typeof presets
type Options={preset:Preset,players:number,days:number,season:keyof typeof seasons,seed:number,
  persona:Persona|'mixed',weather:typeof skies[number],kit:typeof kits[number]}
export function options(raw:Record<string,unknown>):Options{
  const preset=(raw.preset||'quick') as Preset
  if(!Object.hasOwn(presets,preset))throw Error('Unknown preset')
  const [players,days,season]=presets[preset]
  const pick=(key:string,values:readonly string[],fallback:string)=>{
    const value=raw[key]||fallback
    if(typeof value!=='string'||!values.includes(value))throw Error('Invalid '+key)
    return value
  }
  const integer=(key:string,value:number,max:number)=>{
    const n=Number(raw[key]||value)
    if(!Number.isSafeInteger(n)||n<1||n>max)throw Error(key+' must be between 1 and '+max)
    return n
  }
  return {preset,players:integer('players',players,120),days:integer('days',days,365),
    season:pick('season',Object.keys(seasons),season),seed:integer('seed',1765,2147483647),
    persona:pick('persona',['mixed',...people],'mixed'),weather:pick('weather',skies,'natural'),
    kit:pick('kit',kits,'standard')} as Options
}
export type Trial=Omit<Options,'players'|'persona'>&{persona:Persona}
export function trial(c:Options,i:number):Trial{
  const {players,persona,...base}=c
  const mix=c.preset==='hunting'?['Hunter','Newcomer','Hunter'] as const:
    c.preset==='expedition'||c.preset==='exploration'?['Explorer','Wanderer','Cautious'] as const:people
  return {...base,seed:(c.seed-1+i)%2147483647+1,persona:persona==='mixed'?mix[i%mix.length]:persona}
}
export function random(seed:number){
  let state=seed
  return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
}
