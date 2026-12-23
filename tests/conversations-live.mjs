// Meet actual workers at the wharf, store, inn and green. Only move the
// clock and traveller with the inspection harness. Use real UI for talk.
import {setup} from './high-browser.mjs'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

const out=process.env.OUT
if(out)mkdirSync(out,{recursive:true})
const modes={desktop:[1280,720],landscape:[844,390,true],portrait:[390,844,true],compact:[568,320,true],small:[320,568,true]}
const args=process.argv.slice(2)
for(const mode of args.length?args:Object.keys(modes)){
  const [w,h,touch]=modes[mode]
  const {page,at,close}=await setup(w,h,touch)
  try{
    const panel=page.locator('#conversation')
    const answer=()=>panel.locator('p').textContent()
    async function capture(name){
      const geometry=await panel.evaluate(el=>[el.clientWidth,el.scrollWidth,el.clientHeight,el.scrollHeight])
      console.log(mode,name,geometry.join(' '),await answer())
      assert.equal(geometry[0],geometry[1])
      assert(await panel.evaluate(el=>{
        const r=el.getBoundingClientRect()
        return r.top>innerHeight/2||r.bottom<innerHeight/2||r.right<innerWidth/2||r.left>innerWidth/2
      }),'Panel covers centre of screen')
      if(out)await page.screenshot({path:out+'/'+mode+'-'+name+'.jpg',quality:93})
      assert(geometry[3]<=geometry[2]+1,'Vertical overflow '+geometry)
    }
    async function speak(name,...params){
      await at(...params)
      const nearby=await page.evaluate(()=>{
        const {step,draw,play,day,player}=window.boreal
        day.env.temperature=16
        if(!play.crossing().passable(player.x,player.z))throw Error('Blocked at '+[player.x,player.z])
        for(let i=0;i<12;i++)step(1/15)
        draw()
        return play.crossing().outer.residents().filter(a=>a.visible).map(a=>a.name)
      })
      await page.waitForTimeout(105)
      await page.evaluate(()=>window.boreal.step(0))
      const button=page.locator('#interact')
      for(let i=0;i<2&&!await panel.isVisible();i++){
        assert(await button.isVisible(),name+' near '+nearby)
        if(touch)await button.tap()
        else await page.keyboard.press('e')
        if(await page.locator('#verbs').isVisible()){
          assert(await page.locator('#verbs [data-action=talk]').isVisible(),'No speaker among '+nearby)
          assert((await page.locator('#verbs .pick').first().getAttribute('data-action'))!=='talk')
          await page.click('#verbs [data-action=talk]')
        }else if(!await panel.isVisible()){
          await page.evaluate(()=>{
            const {step,draw}=window.boreal
            for(let i=0;i<14;i++)step(1/30)
            draw()
          })
        }
      }
      assert(await panel.isVisible(),'Missing conversation with '+name+' near '+nearby)
      assert.equal(await panel.locator('h2').textContent(),name)
      assert.equal(await panel.locator('.pick').count(),4)
      assert.equal(await panel.locator('.cameo svg').count(),1)
      const elapsed=await page.evaluate(()=>{
        const g=window.boreal
        const t=g.day.body.minutes
        g.day.env.speed=.45
        for(let i=0;i<30;i++)g.step(1/30)
        return g.day.body.minutes-t
      })
      assert(Math.abs(elapsed-.45)<.001,'Conversation should advance at ordinary speed')
      await page.waitForTimeout(275)
    }
    async function ask(id){
      const b=panel.locator('[data-topic='+id+']')
      if(touch)await b.tap()
      else await page.keyboard.press(await b.locator('kbd').textContent())
    }
    if(mode==='desktop'||mode==='portrait'||mode==='small'){
      await speak('Ruth Moss',392,989.7,7.15,187,'mist')
      await capture('wharf')
      if(mode==='desktop'){
        await page.keyboard.press('ArrowDown')
        await page.keyboard.press('Tab')
        assert.equal(await page.locator(':focus').getAttribute('data-topic'),'fish')
        await page.keyboard.press('Enter')
        assert.match(await answer(),/bend/)
        await page.keyboard.press('ArrowUp')
        await page.keyboard.press('Enter')
      }
      await ask('fish')
      await capture('fishing')
      await ask('fish')
      assert.match(await answer(),/mill wheel/)
      await capture('bend')
      await ask('neighbour')
      assert.match(await answer(),/Gideon/)
      await capture('storekeeper')
      await page.keyboard.press('Escape')
      assert(!await panel.isVisible())
      assert.match(await page.locator('#interact').innerText(),/Talk/i)
    }
    if(mode!=='portrait'&&mode!=='small'){
      const porter=level=>speak('Luc Cole',371.55,983.82,10.37,218,'clear',level)
      await porter(.1)
      await ask('river')
      assert.match(await answer(),/Low enough/)
      await capture('low')
      await ask('road')
      await capture('daylight')
      await ask('river')
      await panel.locator('.farewell').click()
      await porter(.48)
      assert.match(await answer(),/Back to ask/)
      await capture('return')
      await ask('river')
      assert.match(await answer(),/soaking/)
      await panel.locator('.farewell').click()
      await porter(.84)
      await ask('river')
      assert.match(await answer(),/drowned/)
      await capture('flood')
      await ask('river')
      assert.match(await answer(),/timber bridge/)
      await capture('detour')
      await panel.locator('.farewell').click()
      assert(!await panel.isVisible())
      await speak('Mara Vale',356.15,969.34,17.24,248)
      await ask('shelter')
      await capture('inn')
      await ask('road')
      await capture('evening')
      await page.keyboard.press('Escape')
    }
    if(mode==='landscape'){
      await speak('Hector Bell',354,970,19.15,215)
      await ask('work')
      assert.match(await answer(),/plank/)
      await capture('supper')
      await ask('work')
      await capture('counter')
      await page.tap('.farewell')
      await speak('Hector Bell',354,970,10,172,'storm')
      assert.equal(await panel.locator('[data-topic=work]').count(),0)
      await capture('storm')
      await ask('personal')
      await ask('personal')
      await capture('old-burn')
      await page.tap('.farewell')
      await speak('Rafe Hall',352.5,972.96,19.1,215)
      await ask('work')
      await capture('cup')
      await page.tap('.farewell')
    }
  }finally{await close()}
}
