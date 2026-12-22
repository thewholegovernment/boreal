// Exercise the walk-in threshold, bed interaction and sheltered night without
// bypassing the actual controls, collision response or accelerated clock.
import assert from 'node:assert/strict'
import {setup,walkKeys} from './high-browser.mjs'

const {page,at,close}=await setup(844,390,true)
try{
  await at(350,980,21,221,'rain')
  const walk=points=>walkKeys(page,points)
  const arrival=await walk([[354,976],[354,973],[354,968.3],[351.3,968.3]])
  console.log("Arrived",arrival)
  assert.equal(arrival.nearest,'inn')
  assert(arrival.underCover)
  const settle=()=>page.evaluate(()=>{
    const {step,play,day,ui,player:p}=window.boreal
    if(!play.active)throw Error('Work did not start')
    for(let i=0;i<720&&play.active;i++)step(1/30)
    if(play.active||day.body.cause)throw Error(day.body.cause||'Unfinished '+play.active.id)
    const {minutes,fatigue,wetness}=day.body
    return {x:p.x,z:p.z,minutes,fatigue,wetness,screen:ui.screen,shelter:day.sheltered}
  })
  // The HUD throttles idle proximity scans to one every 70 ms.
  await page.waitForTimeout(90)
  await page.evaluate(()=>window.boreal.step(0))
  await page.tap('#interact')
  await page.tap('[data-action=bed]')
  const night=await settle()
  assert.equal(night.screen,'sleep')
  await page.locator('.menu-choice').filter({hasText:'Sleep until'}).tap()
  const dawn=await settle()
  assert(dawn.minutes-night.minutes>=479.99)
  assert(dawn.shelter&&dawn.fatigue<night.fatigue&&dawn.wetness<=night.wetness+.01)
  const outside=await walk([[354,968.3],[354,974],[354,976],[350,980]])
  assert(!outside.underCover)
  console.log('Alderwick inn', {arrival,night,dawn,outside})
}finally{await close()}
