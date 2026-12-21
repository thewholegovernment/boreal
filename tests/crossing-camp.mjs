// Controlled survival and persistence checks in the built game. The companion
// crossing-walk test uses the keyboard and the full path from the cabin.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(120000)
try{
  await page.goto((process.env.URL||'http://localhost:4173/')+'?test&survival')
  await page.waitForFunction(()=>window.boreal?.ui)
  const log=await page.evaluate(()=>{
    const g=window.boreal,{day,play,player,step,saves}=g
    const {body,stores,reach,env}=day
    const check=(ok,label)=>{if(!ok)throw Error(label+' at '+JSON.stringify(g.state())+' · '+body.danger)}
    const frames=n=>{for(let i=0;i<n;i++)step(1/30)}
    const finish=()=>{
      for(let i=0;i<720&&play.active;i++)step(1/30)
      check(!play.active,'Unfinished action')
    }
    const start=(id,verb)=>{
      const site=play.nearby().find(s=>s.id===id)
      check(site,'Missing '+id)
      const choice=play.tools.choices(site).find(c=>c.id===verb)
      check(choice&&play.start(choice,site),'Could not '+verb)
    }
    const place=(x,z,yaw=0)=>play.relocate(false,{x,z},yaw,'crossing')
    env.setWeather('clear')
    env.temperature=17
    play.relocate(false,{x:23,z:-.82},Math.PI/2)
    start('outbound','travel')
    frames(44)
    play.cancel()
    check(!day.away&&body.minutes>0&&body.minutes<60,'Travel cancellation')
    const spent=body.minutes
    body.thirst=94
    start('outbound','travel')
    finish()
    check(!day.away&&body.thirst>=95&&body.minutes-spent<50,'Interrupted by thirst')
    check(play.start(play.tools.sip()),'Need drink')
    finish()
    start('outbound','travel')
    finish()
    check(day.away,'Recovered and travelled')
    const scene=play.crossing().scene
    const site=play.sites.find(s=>s.kind==='branches'),n=stores.pack.branches
    place(site.x,site.z+.65,Math.PI)
    start(site.id,'branches')
    finish()
    check(stores.pack.branches===n+3&&site.disabled,'Gather once')
    place(-4.6,1)
    start('ford','fill')
    finish()
    check(day.water===3&&!day.boiled,'Collected river water')
    for(const sign of [-1,1]){
      place(sign*.63,1)
      reach.level=.98
      check(saves.save()&&saves.resume(),'Reload mid-wade')
      play.crossing().move(-sign*.09,0)
      check(player.x===sign*.63,'Flood should only allow retreat')
      for(let i=0;i<95;i++)play.crossing().move(sign*.05,0)
      check(Math.abs(player.x)>4.8,'Reach nearer bank')
    }
    place(12,-10.28,Math.PI)
    for(const action of ['light','fuel','boil']){
      start('lee',action)
      finish()
    }
    check(day.boiled&&day.fire.fuel>100&&!body.hearth.fuel,'Shelter cooking')
    const fuel=reach.fire.fuel
    body.fatigue=67
    env.setHour(23)
    env.setWeather('downpour')
    const wet=body.wetness
    place(10.3,-13.95)
    check(day.sheltered,'Dry spot')
    check(play.start(play.tools.sleep(120),play.sites.find(s=>s.id==='bedroll')),'Sleep')
    finish()
    check(env.hour>=1&&env.hour<1.1&&body.fatigue<52&&body.wetness<=wet+.01,'Sheltered sleep')
    check(reach.fire.fuel<fuel-90&&reach.level>.62,'Overnight runoff and fuel')
    const overnight=env.hour
    check(saves.save()&&saves.resume()&&day.sheltered&&site.disabled&&day.boiled,'Restore camp')
    check(play.crossing().scene===scene,'Keep region instance')
    check(saves.begin()&&!day.away,'Fresh start')
    place(site.x,site.z+.65)
    check(!site.disabled&&!day.reach.fire.fuel&&day.reach.level<.2,'Fresh camp')
    return {spent,overnight}
  })
  console.log('Interrupted travel, harvest, escape to either bank, boiling, overnight shelter and new game passed',log)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
