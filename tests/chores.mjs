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
     if(typeof action==='string')check(target,'Missing site')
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
   const withLog=day.stores.weight
   doWork(block,'place')
   check(day.stores.round&&!pack.log,'Placement')
   doWork(block,'split')
   check(!day.stores.round&&pack.wood===9&&day.stores.weight===withLog,'Split wood and offcuts must weigh as much as log')
   play.relocate(false,{x:.4,z:-5.09})
   const pile=find('pile')
   doWork(pile,'store')
   check(day.stores.pile===7&&pack.wood===5,'Store firewood')
   doWork(pile,'take')
   check(day.stores.pile===6&&pack.wood===6,'Take firewood')
   for(const kind of ['berries','mushrooms']){
     const plant=find(kind)
     play.relocate(false,{x:plant.x,z:plant.z+.55},Math.PI)
     doWork(plant,kind)
     check(plant.disabled&&pack[kind]===2,'Foraging '+kind)
     check(!play.start(play.tools.choices(plant)[0],plant),'Reused depleted site')
     doWork(undefined,play.tools.meal(kind),true)
     check(pack[kind]===2,'Consumed before bite')
     doWork(undefined,play.tools.meal(kind))
     check(pack[kind]===1,'Consumed once')
   }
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
   check(day.fire.fuel>0&&pack.tinder===3,'Light')
   doWork(fire,'fuel')
   check(day.fire.fuel>100&&pack.wood===5,'Fuel')
   check(!day.boiled&&day.water===3,'Untreated water')
   doWork(fire,'boil')
   check(day.boiled,'Boil')
   day.stores.transfer('raw',1,false)
   day.body.hunger=98
   const roast=play.tools.choices(fire).find(c=>c.id==='cook')
   check(roast&&play.start(roast,fire),'Start cooking at critical hunger')
   const start=day.body.minutes
   for(let i=0;i<300&&play.active&&day.body.minutes-start<5;i++)step(1/30)
   check(play.active&&day.body.minutes-start>=5,'Time spent cooking')
   play.cancel()
   check(pack.raw===1&&pack.cooked===0,'Interrupted cooking exchanged meat too early')
   const retry=day.body.minutes
   doWork(fire,'cook')
   check(pack.cooked===1&&!pack.raw&&day.body.minutes-retry>=15,'Cook last meal')
   day.body.hunger=67
   doWork(fire,play.tools.meal('cooked'))
   check(pack.cooked===0&&day.body.hunger<20,'Eating')
   const rested=day.body.minutes
   doWork(fire,'sit')
   doWork(find('bench'),'rest')
   check(day.body.minutes-rested>=60,'Incomplete rest')
   day.env.setHour(21)
   day.body.fatigue=84
   const before=day.body.minutes
   doWork(find('bed'),play.tools.sleep(480))
   check(day.body.minutes-before>=480&&day.body.fatigue<15&&day.env.hour>=5&&day.env.hour<5.3,'Sleep '+(day.body.minutes-before))
   doWork(find('exit'),'exit')
   check(!day.inside,'Still in cabin')
   // Two more sunrises on the ordinary game clock. Only speed changes.
   // Use the river, canteen, meals and bed through their actual cues.
   for(let i=0;i<2;i++){
     const morning=day.days
     play.relocate(false,{x:12,z:1.8})
     doWork(stream,'water')
     doWork(stream,'fill')
     day.env.speed=240
     tick(4)
     day.env.speed=.45
     doWork(undefined,play.tools.meal('dried'))
     doWork(undefined,play.tools.sip())
     check(pack.dried===1-i&&day.water===2,'Provisions')
     play.relocate(false,{x:-3.08,z:.35})
     doWork(find('door'),'door')
     const bedtime=day.body.minutes
     doWork(find('bed'),play.tools.sleep(480))
     check(day.body.minutes-bedtime>=480&&day.days===morning+1&&!day.body.cause,'Second journey '+day.body.danger)
     doWork(find('exit'),'exit')
   }
   check(!day.body.hearth.fuel&&records[tree.id]===4,'Burnout or harvested tree')
   return history
 })
 console.log('Chores passed',log.join(', '))
}
