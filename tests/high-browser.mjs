import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
export async function setup(width=960,height=540,touch=false){
  const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',
    args:['--disable-gpu-compositing','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  const errors=[]
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,450));errors.push(m.text().slice(0,200))}})
  page.setDefaultTimeout(90000)
  await page.goto((process.env.URL||'http://127.0.0.1:4193/')+'?test&survival')
  await page.waitForFunction(()=>window.boreal?.ui)
  async function at(x,z,hour=13,date=257,weather='clear',level=.12){
    await page.evaluate(({x,z,hour,date,weather,level})=>{
      const {day,play,ui}=window.boreal
      if(ui.screen)ui.close()
      const e=day.env
      e.speed=0;e.automatic=false;e.seek(date);e.setHour(hour);e.setWeather(weather)
      day.reach.level=level
      play.relocate(false,{x,z},.37,'crossing')
    },{x,z,hour,date,weather,level})
    await ready()
  }
  async function ready(){
    await page.waitForFunction(()=>{
      const {play,player:p}=window.boreal
      const c=play.crossing()
      if(c.outer?.stream.error)throw Error(c.outer.stream.error)
      return c.ready()&&(Math.max(Math.abs(p.x),Math.abs(p.z))<120||c.outer?.stream.full)
    })
  }
  async function close(){await browser.close();assert.deepEqual(errors,[])}
  return {page,at,ready,close}
}

// Walk to a short series of unobstructed landmarks using camera-relative keys.
export const walkKeys=async(page,points)=>page.evaluate(points=>{
    const {player:p,step,play,day}=window.boreal
    const angle=24*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle)
    const pressed=new Set()
    function key(code,on){
      if(on===pressed.has(code))return
      if(on)pressed.add(code)
      else pressed.delete(code)
      dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}))
    }
    for(const [x,z] of points){
      let done=false
      for(let i=0;i<320;i++){
        const dx=x-p.x,dz=z-p.z,side=dx*cos-dz*sin,forward=dx*sin+dz*cos
        if(Math.hypot(dx,dz)<.196){done=true;break}
        key('KeyA',side<-.11);key('KeyD',side>.11)
        key('KeyW',forward<-.11);key('KeyS',forward>.11)
        step(1/30)
      }
      for(const code of pressed)key(code,false)
      for(let i=0;i<12;i++)step(1/30)
      if(!done)throw Error('Stopped at '+[p.x,p.z]+' approaching '+[x,z])
    }
    return {x:p.x,z:p.z,underCover:day.sheltered,nearest:play.nearby()[0]?.id}
  },points)
