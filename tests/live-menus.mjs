// Step the real game by hand so slow renderers and background tabs do not
// decide whether a shop closes or a fire dies during a visit.
import {setup} from './high-browser.mjs'
const {page,at,close}=await setup(844,390,true)
try{
  await page.evaluate(()=>{
    const {ui,day,play,step}=window.boreal
    const {env,body}=day
    const check=(ok,label)=>{if(!ok)throw Error(label+' · '+ui.screen)}
    const advance=()=>{for(let i=0;i<120;i++)step(1/30)}
    env.speed=.45
    body.camp.fuel=80
    body.camp.intensity=1
    const fuel=body.camp.fuel,hunger=body.hunger
    ui.open('sleep')
    document.querySelector('[aria-label="One hour more"]').click()
    const until=()=>document.querySelector('.menu-sleep .selected').textContent
    const displayed=until()
    advance()
    check(!ui.paused&&displayed!==until()&&document.querySelector('.rest-hours output').value==='9 hours','Wake time and duration')
    check(body.camp.fuel<fuel&&body.hunger>hunger,'Consumption while choosing')
    ui.close()
    ui.open('chart')
    day.reach.level=.99
    advance()
    check(document.querySelector('.chart-reading.flood'),'Rising water on the sketch')
    ui.close()
    // A previously safe departure must not silently turn into a risky one.
    play.relocate(false,{x:23,z:-.82},Math.PI/2)
    step(0);ui.action()
    const travel=document.querySelector('[data-action=travel]')
    check(travel&&!document.querySelector('.trail-warning'),'Safe departure')
    body.thirst=98
    travel.click()
    check(ui.screen==='action'&&!play.active&&document.querySelector('.trail-warning'),'Fresh risk assessment')
    body.thirst=10
    ui.close()
    ui.open('title')
    const minutes=body.minutes
    advance()
    check(ui.paused&&body.minutes===minutes,'Title simulation')
    ui.close()
  })
  await at(-25,3,10)
  await page.evaluate(()=>{
    const {day,ui,player,step,walk}=window.boreal
    day.env.speed=.45
    dispatchEvent(new CustomEvent('walk-high',{detail:{destination:'Alderwick',pace:3}}))
    const at=player.clone(),start=day.body.minutes
    if(walk.pace!==3)throw Error('Trail did not start')
    ui.open('satchel')
    for(let i=0;i<120;i++)step(1/30)
    if(!walk.active||player.distanceTo(at)>.001||Math.abs(day.body.minutes-start-1.8)>.001)throw Error('Movement or accelerated time in satchel')
    ui.close()
    for(let i=0;i<10;i++)step(1/30)
    if(player.distanceTo(at)<.05)throw Error('Trail did not resume')
    walk.cancel()
  })
  await at(369.38,976.84,17.99)
  await page.evaluate(()=>{
    const {day,ui,play,step}=window.boreal
    day.env.speed=.45
    step(0);play.events.market('store')
    const closed=()=>document.querySelector('[data-confirm]').disabled
    if(closed())throw Error('Store already closed')
    for(let i=0;i<120;i++)step(1/30)
    if(!closed()||!document.querySelector('.mk-hours').textContent.includes('Closed'))throw Error('After-hours transaction')
    day.body.cause='Hypothermia'
    step(.05)
    if(!ui.paused||ui.screen!=='death'||!document.querySelector('#market').hidden)throw Error('Death did not interrupt trade')
    document.querySelector('.menu-death button:last-child').click()
    step(.05)
    if(ui.screen!=='new'||!ui.paused)throw Error('Could not begin again')
    document.querySelector('.menu-new .selected').click()
    step(.05)
    if(day.body.cause||ui.screen||ui.paused)throw Error('Could not restart')
  })
  console.log('Live sleep, fire, map, warning, trail assistance, shop hours and death passed')
}finally{await close()}
