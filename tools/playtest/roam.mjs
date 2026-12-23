// A deliberately small closed-loop browser player. Only senses the HUD's
// nearby choices and its own motion. It has an idea of the lay of the land,
// but no collision queries, teleportation or list of resource placements.
import {setup} from '../../tests/high-browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {load} from './load.mjs'
const {random}=await load("export {random} from './src/playtest/config'")
const dir=process.env.OUT||'/tmp/boreal-roam',seed=Number(process.env.SEED||1765),rng=random(seed)
const {page,close}=await setup(844,390,true)
const log={seed,steps:[],decisions:[],bumps:0}
mkdirSync(dir,{recursive:true})
const snapshot=async label=>{
  const saved=await page.evaluate(()=>{
    const {draw,saves}=window.boreal
    draw()
    return saves.save()?localStorage.getItem('boreal.survival.test'):null
  })
  if(saved)writeFileSync(dir+'/'+label+'.json',saved)
  await page.screenshot({path:dir+'/'+label+'.jpg',quality:89})
}
const sense=async (frames=1,finish=false)=>page.evaluate(({frames,finish})=>{
  const {day,player:p,play,step,ui}=window.boreal
  for(let i=0;i<frames&&(!finish||play.active);i++)step(1/30)
  if(day.body.cause)throw Error(day.body.cause)
  return {x:p.x,z:p.z,minute:day.body.minutes,active:play.active?.id,screen:ui.screen,
    sites:play.nearby().map(s=>({id:s.id,kind:s.kind})),pack:{...day.stores.pack},
    water:day.water,stamina:day.body.stamina}
},{frames,finish})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
let s
try{
  s=await sense(8)
  await snapshot('departure')
  const harvested=new Set()
  const goals=[[-4,3],[-1,6],[4,5],[6,1],[9,0],[12,-4.6],[12.8,-4.6],[6,-4],[-4,0]]
  // Vary the walk through the clearing. The bridge is a fixed landmark.
  for(const [u,v] of goals){
    const x=u+(u<10?rng()*1.2-.6:0),z=v+(u<10?rng()*1.2-.6:0)
    let bumps=0
    for(let i=0;i<35;i++){
      const site=s.sites.find(t=>['branches','berries','mushrooms'].includes(t.kind)&&s.pack[t.kind]<5||
        t.kind==='water'&&s.water<3)
      if(site){
        const verb=site.kind==='water'?'fill':site.kind
        assert(!harvested.has(site.id),'Spent site offered twice '+site.id)
        // Prompts rescan on a 70 ms wall clock. A stepped client can
        // walk several metres in that interval, then stop rendering.
        await page.evaluate(async()=>{
          await new Promise(resolve=>setTimeout(resolve,90))
          window.boreal.ui.update()
        })
        const before=s
        await page.locator('#interact').tap({timeout:12000})
        s=await sense()
        if(s.screen==='action'){
          const btn=page.locator('[data-action='+verb+']')
          for(let j=0;j<before.sites.length&&!await btn.count();j++)await page.locator('#verbs .another').tap({timeout:12000})
          await btn.tap({timeout:12000})
        }
        s=await sense(630,true)
        assert(!s.active,'Action stalled '+verb)
        const delta=verb==='fill'?s.water-before.water:s.pack[verb]-before.pack[verb]
        log.decisions.push({site:site.id,verb,minute:s.minute,delta,x:s.x,z:s.z})
        assert.equal(delta,verb==='branches'?3:verb==='fill'?3-before.water:2,'Unexpected yield '+site.id)
        harvested.add(site.id)
        if(harvested.size===1)await snapshot('first-find')
        continue
      }
      const dx=x-s.x,dz=z-s.z,distance=Math.hypot(dx,dz)
      if(distance<.62)break
      // If motion stalls, try a lateral step. Replan from the observed
      // position after every short pulse, even when sliding along a rock.
      let a=Math.atan2(dx,dz)-24*Math.PI/180
      if(bumps)a+=(rng()<.5?-1:1)*(1.18+rng()*.65)
      const keys=[Math.sin(a)>.38?'d':Math.sin(a)<-.38?'a':'',Math.cos(a)>.38?'s':Math.cos(a)<-.38?'w':''].filter(Boolean)
      const prev=s
      for(const k of keys)await page.keyboard.down(k)
      await sense(bumps?18:Math.min(16,Math.ceil(10*distance)))
      for(const k of keys)await page.keyboard.up(k)
      s=await sense(7)
      log.steps.push({x:s.x,z:s.z,keys,minute:s.minute,stamina:s.stamina})
      if(Math.hypot(s.x-prev.x,s.z-prev.z)<.19){bumps++;log.bumps++}
      else bumps=0
      if(bumps>=4||i===34)throw Error('Route needs review near '+[s.x,s.z]+' heading to '+[x,z])
    }
  }
  assert(log.decisions.some(d=>d.verb==='branches')&&log.decisions.some(d=>d.verb==='berries'),'Expected branches and berries on the cabin circuit')
  await snapshot('return')
  await page.evaluate(()=>{if(!window.boreal.saves.resume())throw Error('Could not reopen save');window.boreal.ui.close()})
  const resumed=await sense()
  assert.deepEqual(resumed.pack,s.pack)
  assert(Math.hypot(resumed.x-s.x,resumed.z-s.z)<.2)
  assert.deepEqual(errors,[])
  console.log(log.steps.length+' moves, '+log.decisions.length+' interactions, '+log.bumps+' blocked moves, restored pack and position')
}catch(e){
  log.error=String(e)
  await snapshot('failure').catch(()=>{})
  throw e
}finally{
  writeFileSync(dir+'/route.json',JSON.stringify(log))
  await close()
}
