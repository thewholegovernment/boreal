// Drive actual world sites, approach paths, cue callbacks and time advancement.
// Relocation between work areas keeps this independent of the camera yaw.
export async function chores(page){
 const log=await page.evaluate(()=>{
   const {step,day,play}=window.boreal
   const {pack,records}=day.stores
   const history=[]
   function check(v,hint){
     if(!v)throw Error(hint+' after '+history.join(' → '))
   }
   function tick(seconds){
     for(let i=0;i<Math.round(seconds*30);i++)step(1/30)
   }
   const find=kind=>play.sites.find(t=>t.kind===kind&&!t.disabled)
   function doWork(target,action,short=false){
     check(target,'Missing site')
     const c=typeof action==='string'?play.tools.choices(target).find(c=>c.id===action):action
     check(c,'Missing choice '+action)
     check(play.start(c,target),'Could not start '+action+' '+(c.reason||''))
     if(short){
       tick(.23);play.cancel()
       return
     }
     for(let i=0;i<900&&play.active;i++)step(1/30)
     check(!play.active,'Timed out '+c.id)
     tick(.4)
     history.push(c.id)
   }
   day.body.warmth=88
   play.relocate(false,{x:2.3,z:-1.15})
   const branches=find('branches')
   doWork(branches,'branches',true)
   check(!records[branches.id]&&pack.branches===2,'Early collection')
   doWork(branches,'branches')
   check(records[branches.id]===1&&branches.disabled&&pack.branches===5,'Gather failed')
   play.relocate(false,{x:4,z:-2.75})
   const tree=find('tree')
   doWork(tree,'chop',true)
   check(!records[tree.id],'Early damage')
   for(let i=1;i<=3;i++){
     doWork(tree,'chop')
     check(records[tree.id]===i,'No impact '+i)
   }
   tick(2)
   check(tree.kind==='trunk'&&!tree.disabled,'Tree fall')
   play.relocate(false,tree.stand)
   doWork(tree,'buck')
   const log=find('log')
   play.relocate(false,log.stand)
   doWork(log,'log')
   check(pack.log===1&&log.disabled,'Pickup')
   play.relocate(false,{x:-.28,z:-.31})
   const block=find('block')
   doWork(block,'place')
   check(day.stores.round&&!pack.log,'Placement')
   doWork(block,'split')
   check(!day.stores.round&&pack.wood===6,'Splitting')
   play.relocate(false,{x:.4,z:-5.09})
   const pile=find('pile')
   doWork(pile,'store')
   check(day.stores.pile===7&&pack.wood===2,'Store firewood')
   doWork(pile,'take')
   check(day.stores.pile===6&&pack.wood===3,'Take firewood')
   play.relocate(false,{x:12,z:1.8})
   const stream=play.nearby().find(t=>t.kind==='water')
   doWork(stream,'water')
   doWork(stream,'fill')
   play.relocate(false,{x:-3.08,z:.35})
   doWork(find('door'),'door')
   check(day.inside,'Not in cabin')
   const fire=find('fire')
   doWork(fire,'light',true)
   check(!day.fire.fuel,'Premature fire')
   doWork(fire,'light')
   check(day.fire.fuel>0&&pack.tinder===2,'Light')
   doWork(fire,'fuel')
   check(day.fire.fuel>100&&pack.wood===2,'Fuel')
   check(!day.boiled&&day.water===3,'Untreated water')
   doWork(fire,'boil')
   check(day.boiled,'Boil')
   day.stores.transfer('raw',1,false)
   doWork(fire,'cook')
   check(pack.cooked===1&&!pack.raw,'Cook')
   day.body.hunger=67
   doWork(fire,play.tools.meal('cooked'))
   check(pack.cooked===0&&day.body.hunger<20,'Eating')
   day.env.setHour(21)
   day.body.fatigue=84
   const before=day.body.minutes
   doWork(find('bed'),play.tools.sleep(480))
   check(day.body.minutes-before>=480&&day.body.fatigue<15&&day.env.hour>=5&&day.env.hour<5.3,'Sleep '+(day.body.minutes-before))
   doWork(find('exit'),'exit')
   check(!day.inside,'Still in cabin')
   return history
 })
 console.log('Chores passed',log.join(', '))
}
