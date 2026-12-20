import {strict as assert} from 'node:assert'
export async function clockChecks(page){
  const check=await page.evaluate(()=>{
    const e=window.boreal.environment
    const {day,hour,speed}=e
    const speedControl=document.getElementById('speed')
    speedControl.value='0'
    speedControl.dispatchEvent(new Event('change'))
    e.advance(10)
    const paused=hour===e.hour
    const time=document.getElementById('hour')
    time.value='1439'
    time.dispatchEvent(new Event('input'))
    const night=e.moon>.9 && e.dusk===1 && Math.abs(e.hour-1439/60)<.001
    e.speed=1
    e.advance(2)
    const nextDay=e.day===day+1 && Math.abs(e.hour-1/60)<.001
    e.setHour(7)
    const east=e.sunX
    e.setHour(17)
    const west=e.sunX
    const sun=east>.8&&west<-.8
    e.day=day;e.speed=speed;e.setHour(hour)
    return {paused,night,nextDay,sun}
  })
  assert.deepEqual(check,{paused:true,night:true,nextDay:true,sun:true})
}
