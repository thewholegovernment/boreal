import {strict as assert} from 'node:assert'
export async function continueChecks(page){
 const before=await page.evaluate(()=>{
   const {day,saves,play,step}=window.boreal
   play.relocate(true)
   day.stores.equip('axe')
   const total=day.stores.pack.bread+day.stores.chest.bread
   day.stores.transfer('bread',2,true)
   if(day.stores.pack.bread||day.stores.chest.bread!==total)throw Error('Stack transfer')
   day.stores.transfer('bread',1,false)
   if(day.stores.pack.bread!==1||day.stores.chest.bread!==total-1)throw Error('Single withdrawal')
   for(let i=0;i<20;i++)step(.05)
   if(!saves.save())throw Error(saves.error)
   const snap=JSON.parse(saves.inspect())
   if(!snap.stores.equipped.axe||!snap.position.inside||snap.stores.records['tree-0']!==4)throw Error('Snapshot incomplete')
   history.replaceState(null,'','?test&survival&title')
   return snap
 })
 await page.reload()
 await page.waitForFunction(()=>window.boreal?.saves)
 const after=await page.evaluate(()=>{
   const {day,play,saves,ui}=window.boreal
   if(!ui.paused||!saves.pending||!saves.resume())throw Error('Unable to continue '+saves.error)
   ui.close()
   if(!day.inside||!play.sites.some(t=>t.kind==='bed'))throw Error('Cabin resume')
   if(!play.wild.sites.find(t=>t.id==='tree-0').disabled)throw Error('Felled tree regenerated')
   saves.save()
   return JSON.parse(saves.inspect())
 })
 assert.deepEqual(after,before)
 const death=await page.evaluate(()=>{
   const {day,play,saves,step}=window.boreal
   day.body.thirst=100;day.body.health=1
   day.env.speed=1440
   step(.1)
   if(saves.save())throw Error('Death overwrote save')
   if(!day.body.cause)throw Error('No death after dehydration')
   return {cause:day.body.cause,health:JSON.parse(saves.inspect()).body.health}
 })
 assert.equal(death.cause,'Dehydration')
 assert.equal(death.health,before.body.health)
 const fresh=await page.evaluate(()=>{
   const {day,saves,ui,play}=window.boreal
   saves.begin();ui.close()
   return [day.inside,day.body.health,day.days,play.wild.sites.find(t=>t.id==='tree-0').kind]
 })
 assert.deepEqual(fresh,[false,100,1,'tree'])
 console.log('Storage, save, reload, continue, death and restart passed')
}
