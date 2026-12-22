// The permanent harvest ledger owns trunks and both logs. Only the patina
// needs dates. An undated stump (old save, expired or evicted) is fully aged.
const lifetime=120*1440,limit=128
export function newCuts():Record<string,number>{return {}}

export function markCut(cuts:Record<string,number>,id:string,now:number){
  if(Object.hasOwn(cuts,id))return
  const minute=Math.floor(now)
  let count=0,oldest=''
  for(const key of Object.keys(cuts)){
    if(minute-cuts[key]>=lifetime){delete cuts[key];continue}
    if(!oldest||cuts[key]<cuts[oldest])oldest=key
    count++
  }
  if(count>=limit)delete cuts[oldest]
  cuts[id]=minute
}

export function validCuts(value:unknown,now:number,records:Record<string,number>):boolean{
  if(!value||typeof value!=='object'||Array.isArray(value))return false
  const entries=Object.entries(value)
  return entries.length<=limit&&entries.every(([id,at])=>
    /^tree-(0|[1-9]\d*)$/.test(id)&&Number.isSafeInteger(Number(id.slice(5)))&&
    Object.hasOwn(records,id)&&(records[id]===3||records[id]===4)&&Number.isSafeInteger(at)&&at>=0&&at<=now)
}
