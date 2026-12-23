import type {Action,Trade} from './types'
import type {Place} from './lanes'

type Load='basket'|'crate'
type Task=Exclude<Action,Load|'walk'|'wave'>
export type Cottage='farm'|'orchard'|'forge'|'lane'|'west'|'garden'|'hill'|'court'|'riverside'
export interface Visit {
  at:number
  to:Place
  action:Task
  load?:Load
}
export interface Resident {
  name:string
  woman:boolean
  trade:Trade
  home:Cottage
  pace:number
  shelter?:Place
  visits:Visit[]
}

// Times are departures. Carry only on the indicated leg. Outside of a
// shift a resident goes through their own front door, including at midday.
type Call=[hhmm:number,to:Place|'home',action?:Task,load?:Load]
const indoors:Partial<Record<Place,true>>={
  keeper:true,stove:true,bench:true,supper:true,end:true,greet:true,guest:true,
  corner:true,factor:true,order:true,bales:true,pelts:true
}
export function roster(date:number,winter:boolean){
  const people:Resident[]=[]
  const market=date%3===0
  function add(name:string,woman:boolean,trade:Trade,home:Cottage,...calls:Call[]){
    const i=people.length
    const pace=1.18+(i*17%11)*.035
    const shift=(date*7+i*13)%11-5
    const visits:Visit[]=[{at:0,to:home,action:'idle'}]
    for(const [when,to,action='idle',load] of calls){
      visits.push({at:60*Math.floor(when/100)+when%100+shift,to:to==='home'?home:to,action,load})
    }
    people.push({name,woman,trade,home,pace,visits})
  }

  // Sweep before opening. The ledger, cup and accounts stay behind the
  // counter, leaving its aisle clear throughout the Moon's trading hours.
  add('Mara Vale',true,'keeper','court',[505,'sign','sweep'],[540,'keeper','read'],
    [820,'keeper','chat'],[1030,'keeper','read'],[1410,'keeper','cup'],
    [1440,'keeper','read'],[1725,'keeper','chat'],[2205,'home'])
  add('Tomas Vale',false,'cook','court',[505,'stove','sweep'],[745,'well'],[804,'stove','idle','basket'],
    [935,'order','read'],[1018,'stove','sweep','basket'],[1355,'home'],[1610,'stove','idle'],[2135,'home'])
  // Nell takes her sewing down to the fur stall by the wharf. Her oilcloth
  // keeps the hides dry even on a wet day. Luc brings his coat at dinner.
  add('Nell Vale',true,'tailor','court',[719,'porch','stitch'],[828,'pelts','stitch','basket'],
    [1152,'pelts','chat'],[1255,'pelts','read'],[1437,'pelts','stitch'],
    [1708,'rail','idle','basket'],[1757,'corner','stitch'],[2030,'home'])
  add('Gideon Moss',false,'factor','riverside',[632,'yard','sweep'],[708,'factor','read'],
    [1220,'factor','cup'],[1310,'factor','read'],[1815,'cases'],[1840,'home'])
  add('Ruth Moss',true,'fisher','riverside',[544,'fisher','fish'],[825,'pier'],[845,'fisher','fish'],
    [1108,'bales','idle','basket'],[1203,'home'],[1411,'fisher','fish'],[1725,'yard','idle','basket'],[1815,'home'])
  add('Bastien Roy',false,'carpenter','riverside',[703,'carpenter','hammer'],[943,'lumber','read'],
    [1016,'carpenter','hammer'],[1227,'home'],[1346,'carpenter','hammer'],[1740,'planks'],[1819,'home'])

  // The smith and the mill hand meet by the bar after the last cut.
  add('Hector Bell',false,'smith','forge',[610,'fire'],[645,'smith','hammer'],[1100,'smith','chat'],[1134,'smith','hammer'],
    [1206,'home'],[1306,'fire'],[1347,'smith','hammer'],[1710,'smith','read'],[1808,'greet','chat'],[2020,'home'])
  add('Esther Bell',true,'potter','forge',[717,'back','sweep'],[837,'bales','read','basket'],[927,'yard','sweep'],
    [1128,'order'],[1214,'home'],[1501,'pump'],[1542,'sign','chat'],[1627,'home','idle','basket'])
  add('Abel Pike',false,'sawyer','hill',[615,'sawyer','saw'],[1022,'planks'],[1043,'sawyer','saw'],
    [1155,'dock'],[1223,'cases','idle','crate'],[1304,'sawyer','saw'],[1757,'guest','cup'],[1942,'home'])
  add('Ada Pike',true,'farmer','hill',[647,'plots','hoe'],[801,'wash'],[842,'well','idle','basket'],
    [928,'plots','hoe'],[1235,'home'],[1421,'plots','hoe'],[1612,'wash','idle','basket'],[1734,'home'])
  add('Rose Pike',true,'tailor','hill',[815,'lower','stitch'],[1042,'porch','stitch','basket'],
    [1222,'home'],[1405,'bales','read'],[1510,'rail','stitch'],[1702,'lower'],[1824,'home'])

  // Freight arrives along the narrow pier. Leave time to set each case
  // down before heading back empty. An extra run on market days.
  add('Luc Cole',false,'porter','garden',[708,'fishBox'],[749,'cases','idle','crate'],
    [842,'dock'],[915,'cases','idle','crate'],[954,'dock'],[1009,'cases','idle','crate'],
    [1040,'pier'],[1105,'cases','idle','crate'],[1151,'fitting','chat'],[1250,'dock'],
    [1318,'cases','idle','crate'],[1412,'pier'],[1433,'yard','idle','crate'],
    [1515,market?'dock':'lumber'],[1550,market?'cases':'yard','idle',market?'crate':undefined],[1711,'home'])
  add('Josie Cole',true,'cook','garden',[730,'path','sweep'],[900,'pump','idle','basket'],[945,'home','idle','basket'],
    [1102,'end','idle','basket'],[1146,'end','sweep'],[1247,'home'],[1621,'well'],[1652,'home','idle','basket'])
  add('Henri Reed',false,'woodcutter','orchard',[652,'woodcutter','chop'],[1037,'pump'],[1055,'woodcutter','chop'],
    [1207,'supper','cup'],[1250,'woodcutter','chop'],[1555,'cart'],[1619,'woodcutter','chop'],[1747,'home'])
  add('Elise Reed',true,'tailor','orchard',[808,'turn','stitch'],[1012,'back','sweep'],
    [1142,'home'],[1405,'lower','stitch'],[1612,'grave'],[1703,'home'])
  add('Rafe Hall',false,'fisher','west',[610,'pier','read'],[805,'cleat'],[858,'home','idle','basket'],
    [1132,'fisher','fish'],[1351,'order','idle','basket'],[1435,'home'],[1739,'supper','cup'],[2012,'home'])
  add('Joan Hall',true,'potter','west',[830,'westPath','sweep'],[952,'meet','idle','basket'],[1045,'home'],
    [1311,'grave'],[1357,'home'],[1735,'bench','chat'],[2022,'home'])
  add('Oren Finch',false,'porter','lane',[618,'planks'],[720,'lumber','idle','crate'],[841,'mill'],
    [932,'cart','idle','crate'],[1041,'fire'],[1121,'home'],[1313,'lumber'],[1407,'planks','idle','crate'],
    [1528,'home'],[1740,'sign'],[1812,'home'])
  add('Lydia Finch',true,'farmer','lane',[726,'cabbage','hoe'],[914,'post','sweep'],[1020,'well','idle','basket'],
    [1127,'home'],[1358,'cabbage','hoe'],[1555,'meet','idle','basket'],[1648,'home'])

  add('Kit March',true,'farmer','farm',[601,'farmer','hoe'],[925,'barn'],[1002,'farmer','hoe'],
    [1128,'home'],[1310,'farmer','hoe'],[1616,'barn','idle','basket'],[1724,'home'])
  add('Simon March',false,'farmer','farm',[553,'barn','sweep'],[718,'gate'],[825,'freight','idle','basket'],
    [951,'barn'],[1118,'home'],[1308,'barn','sweep'],[1512,'gate'],[1632,'home'])
  add('Ines March',true,'tailor','farm',[751,'line','stitch'],[925,market?'sign':'forkFarm','idle','basket'],
    [1100,'home'],[1332,'line','stitch'],[1508,'home'])

  // Dry places for hands caught near the green during a squall.
  const refuge:Partial<Record<Trade,Place>>={smith:'greet',sawyer:'guest',woodcutter:'supper',keeper:'keeper',factor:'factor'}
  for(const p of people)p.shelter=refuge[p.trade]??(p.trade==='cook'&&p.home==='court'?'stove':undefined)

  // No tilling frozen plots or dangling lines through ice. Mend, sort or
  // wait indoors on those shifts. Keep the forge and splitting block busy.
  if(winter)for(const person of people)for(const v of person.visits){
    if(v.action==='hoe'||v.action==='fish'||v.to==='cleat'||v.to==='pier'&&person.trade==='fisher'){
      v.to=person.home;v.action='idle'
    }
  }
  return people
}

export function destination(person:Resident,v:Visit,storm:boolean):Place{
  if(!storm||v.to===person.home||indoors[v.to])return v.to
  return person.shelter??person.home
}
