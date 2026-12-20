import {strict as assert} from 'node:assert'

// Drive the same controls as the user. Leave a fresh world for the route.
export async function environmentChecks(page,mobile){
  const click=async selector=>{
    const control=page.locator(selector)
    if(mobile)await control.tap({timeout:8000})
    else await control.click({timeout:8000})
  }
  await click('#menu');await click('#dev')
  const env=()=>page.evaluate(()=>{
    const {day,hour,weather,temperature,snow,ice,rain,snowfall,fog,automatic,speed,wind,dayLength}=window.boreal.environment
    return {day,hour,weather,temperature,snow,ice,rain,snowfall,fog,automatic,speed,wind,dayLength}
  })
  const choose=(id,key)=>page.selectOption('#'+id,key)
  await choose('preset','dusk')
  const winter=await env()
  assert(!winter.automatic&&winter.snow>.65&&winter.snowfall>.8&&winter.speed===0)
  await click('#climate summary')
  await choose('season','1')
  const summer=await env()
  assert(summer.dayLength>winter.dayLength+6 && summer.snow===0)
  await page.fill('#date','1765-04-14')
  const thaw=await env()
  assert.equal(thaw.day,104)
  assert(thaw.ice>0&&thaw.ice<1)
  await choose('weather','storm')
  await page.fill('#temperature','11')
  await page.fill('#fog','55')
  await page.fill('#wind','11')
  await page.fill('#intensity','65')
  const storm=await env()
  assert(storm.rain===.65&&storm.wind===.5&&storm.temperature===11&&storm.fog===.55)
  assert(await page.evaluate(()=>document.querySelector('#panel').scrollWidth<=document.querySelector('#panel').clientWidth))
  await click('#climate summary')
  await click('#automatic')
  assert((await env()).automatic)
  await choose('speed','1')
  await click('#close')
  await page.evaluate(()=>{
    const e=window.boreal.environment
    e.setHour(14.25);e.seek(231)
  })
  console.log('Environment controls passed')
}

// A fresh instance runs independently of the scene, without moving the avatar.
export async function calendarChecks(page){
  const result=await page.evaluate(()=>{
    const Climate=window.boreal.environment.constructor
    const a=new Climate(),b=new Climate()
    a.speed=1440;b.speed=1440
    let types=new Set(),cold=40,warm=-40,maxIce=0,maxSnow=0
    for(let i=0;i<365*4;i++){
      a.advance(.25)
      b.advance(.125);b.advance(.125)
      types.add(a.weather)
      cold=Math.min(cold,a.temperature);warm=Math.max(warm,a.temperature)
      maxIce=Math.max(maxIce,a.ice);maxSnow=Math.max(maxSnow,a.snow)
      for(const k of ['ice','snow','wetness','daylight','leaves','fog','cloud','wind','rain','snowfall']){
        if(!(a[k]>=0&&a[k]<=1&&Math.abs(a[k]-b[k])<1e-7))throw Error('Invalid '+k+' at '+a.date)
      }
    }
    return {day:a.day,year:a.year,hour:a.hour,types:types.size,cold,warm,maxIce,maxSnow}
  })
  assert(result.day===231&&result.year===1766&&result.hour===14.25)
  assert(result.types===11&&result.cold<0&&result.warm>16&&result.maxSnow>.8&&result.maxIce>.8)
  console.log('Annual simulation passed',result)
}
