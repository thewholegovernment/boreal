import type {Finding,Result} from './record'
import {add} from './record'
import {people,type Trial} from './config'

export type Check={name:string,ok:boolean,seconds:number,detail:string}
export type Report={runs:Result[],checks:Check[],revision:string,seconds:number,requested:number}
const label=(k:string)=>k.replace(/[A-Z]/g,l=>' '+l.toLowerCase())
const pct=(n:number,total:number)=>Math.round(100*n/Math.max(1,total))+'%'
const days=(r:Result)=>r.minutes/1440
const fixed=(n:number)=>n.toFixed(1)
const mean=(ns:number[])=>ns.reduce((a,b)=>a+b,0)/Math.max(1,ns.length)
const sum=(runs:Result[],key:string)=>runs.reduce((n,r)=>n+(r.counts[key]??0),0)
const top=(c:Record<string,number>)=>Object.entries(c).sort((a,b)=>b[1]-a[1])
const escape=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const complete=(r:Result)=>r.end==='completed'
const fatal=(r:Result)=>r.findings.some(f=>f.kind==='death')
export function faults(r:Result){
  return r.findings.filter(f=>f.kind!=='death'&&f.kind!=='repetition')
}
const recipe=(c:Trial)=>new URLSearchParams({...c,seed:String(c.seed),days:String(c.days),players:'1'}).toString()
const url='https://thewholegovernment.github.io/boreal/playtest.html?'
export function replay(c:Trial){
  return 'npm run playtest -- '+Array.from(new URLSearchParams(recipe(c)),([k,v])=>'--'+k+' '+v).join(' ')+' --browser none'
}
function study(runs:Result[]){
  const ends:Record<string,number>={},diet:Record<string,number>={},reasons:Record<string,number>={}
  const signals:string[]=[]
  for(const r of runs){
    add(ends,r.end)
    for(const [k,n] of Object.entries(r.calories))add(diet,k,n)
    for(const [k,n] of Object.entries(r.counts))if(k.startsWith('failed.'))add(reasons,k.slice(7),n)
  }
  // The first inspection of a frozen bank stops before a cast. Keep those
  // visits in the log, out of the failure rate for attempts on open water.
  const ice=sum(runs,'icebound')
  if(ice)reasons.fish=Math.max(0,(reasons.fish??0)-ice)
  if(runs[0]?.config.season==='winter')
    signals.push('January start. Players have their starting kit and cabin stores, with no autumn to build reserves.')
  const early=runs.filter(r=>fatal(r)&&days(r)<3).length
  const entries=top(diet),total=Object.values(diet).reduce((a,b)=>a+b,0)
  if(early)signals.push(early+' deaths in the first 72 hours. Review starting kit and first decisions.')
  if(total>500&&entries[0][1]>.55*total)signals.push('One food, '+label(entries[0][0])+', supplied '+pct(entries[0][1],total)+' of nutrition. Compare access to other foods.')
  const loops=sum(runs,'flag.repetition')
  if(loops)signals.push('Repeated stationary decisions in '+runs.filter(r=>r.counts['flag.repetition']).length+' runs. Inspect bot behavior.')
  const attempts=(k:string)=>sum(runs,k)-(k==='fish'?ice:0)
  const failure=top(reasons).find(([k,n])=>n>=10&&n>attempts(k)*.5)
  if(failure)signals.push(failure[0]+' unsuccessful '+failure[1]+' of '+attempts(failure[0])+' attempts. Check bot choices and resource availability.')
  const deaths=runs.filter(fatal).sort((a,b)=>a.minutes-b.minutes)
  const exposed=deaths.filter(r=>r.end==='Hypothermia')
  if(exposed.length){
    const empty=exposed.filter(t=>{
      const f=t.last.at(-1)!
      return !f.wood&&(f.region!=='home'||!f.storedWood)
    }).length
    signals.push(empty+' of '+exposed.length+' hypothermia deaths had no split wood in the pack or local cabin stores. Check tinder, heat and shelter in the last decisions.')
  }
  if(deaths.length>=3&&deaths.length>=runs.length*.4)
    signals.push('Frequent deaths. Median time to death among those lost was '+fixed(days(deaths[Math.floor(deaths.length/2)]))+' days.')
  const rows=people.flatMap(person=>{
    const group=runs.filter(r=>r.config.persona===person)
    return group.length?[[person,group.filter(complete).length+'/'+group.length,
      fixed(mean(group.map(days))),fixed(mean(group.map(r=>r.metres/1000)))]]:[]
  })
  return {rows,signals,entries:entries.map(([k,n])=>label(k)+' '+pct(n,total)),deaths,
    totals:top(ends).map(([k,n])=>n+' '+k).join(' · '),days:fixed(runs.reduce((a,r)=>a+days(r),0)),
    problems:runs.filter(r=>faults(r).length),first:runs[0]?.config}
}
function tradeSummary(runs:Result[]){
  const preset=runs[0]?.config.preset
  if(preset!=='wilderness'&&preset!=='economy')return []
  const care='Field repairs '+sum(runs,'field repairs')+' · Charges loaded '+sum(runs,'action.reload')
  if(preset==='wilderness'){
    const independent=runs.filter(r=>!r.counts['flag.independence']&&!r.counts['flag.purse'])
    return [independent.length+'/'+runs.length+' stayed independent · '+independent.filter(complete).length+' reached the horizon',care]
  }
  const rows=runs.flatMap(r=>r.quotes)
  const reached=runs.filter(r=>r.counts['market visits']).length
  const totals=['sell','buy','service'].map((kind,i)=>{
    const orders=rows.filter(q=>q.kind===kind)
    const units=orders.reduce((n,q)=>n+q.filled,0),wanted=orders.reduce((n,q)=>n+q.requested,0)
    return ['Sold','Bought','Services'][i]+' '+units+'/'+wanted
  })
  const opening=runs.reduce((n,r)=>n+r.opening,0)
  const closing=runs.reduce((n,r)=>n+(r.last.at(-1)?.coins??r.opening),0)
  const limited=rows.filter(q=>q.requested>q.stock)
  return [
    'Alderwick reached by '+reached+'/'+runs.length+' players · Visits '+sum(runs,'market visits')+
      ' · Round trips '+sum(runs,'village returns')+' · Turned back '+sum(runs,'turned back'),
    'Purses in pence · Started with '+opening+' · Earned '+sum(runs,'earned')+' · Spent '+sum(runs,'spent')+' · Ended with '+closing,
    'Units filled / requested · '+totals.join(' · ')+' · Sold at a premium '+sum(runs,'premium sales'),
    'Orders above merchant demand '+limited.filter(q=>q.kind==='sell').length+
      ' · Requests above supply '+limited.filter(q=>q.kind!=='sell').length+' · Sleeps at the Moon '+sum(runs,'inn nights'),
    care+' · Paid repairs '+sum(runs,'paid repairs')+' · Fittings '+sum(runs,'fittings')
  ]
}
function header(r:Report,a:ReturnType<typeof study>){
  const c=a.first
  return [
    (c?[c.preset,c.season,c.weather,c.kit,c.days+' days', 'seed '+c.seed].join(' · '):'No simulations completed'),
    r.runs.length+'/'+r.requested+' trials · '+a.days+' player-days · '+fixed(r.seconds)+' s · '+r.revision,
    a.totals,
    'Checks needing review — '+a.problems.length+' simulation runs, '+r.checks.filter(t=>!t.ok).length+' browser checks',
    'Hares trapped '+sum(r.runs,'action.takeCatch')+' · Portions put by '+sum(r.runs,'put by')+' · Larder visits '+sum(r.runs,'larder'),
    'Frozen banks found '+sum(r.runs,'icebound')+' · Fur linings made '+sum(r.runs,'action.sewLining')+
      ' · Windfalls trimmed '+sum(r.runs,'action.limb')+' · Players entering High Water '+r.runs.filter(t=>Object.keys(t.cells).some(k=>k.startsWith('crossing,'))).length,
    'Camps raised '+sum(r.runs,'action.pitch')+' · Trout caught '+sum(r.runs,'action.fish')+' · Game dressed '+sum(r.runs,'action.dress')+' · Portions spoiled '+sum(r.runs,'spoiled'),
    ...tradeSummary(r.runs)
  ]
}
const note='Seeded policies use the game clock, body and activities. Travel, spotting, aim and camp placement are estimates. Browser checks are separate fixed scenarios. Death and diet patterns are prompts for investigation.'
function conditions(f:Finding['frame']){
  return f.shelter+' · '+f.temp+' °C · Warmth '+f.warmth+' · Hunger '+f.hunger+' · Thirst '+f.thirst+
    ' · Wood '+f.wood+' · Tinder '+f.tinder+' · Sticks '+f.sticks+' · Lining '+(f.lining?'on':'off')+
    (f.region==='home'?' · Wood at home '+f.storedWood+' · Hearth '+f.hearth+' min':' · Fire '+f.fuel+' min')
}
const incidents=(r:Report,a:ReturnType<typeof study>)=>Array.from(new Set([...a.problems,...a.deaths,...r.runs.filter(t=>t.findings.length)])).slice(0,6)
export function markdown(r:Report){
  const a=study(r.runs)
  return ['# Boreal · Field report','',...header(r,a).map(t=>t+'  '),'',
    '### What to review',...a.signals.map(t=>'- '+t),a.signals.length?'':'No thresholds crossed.',
    '',a.entries.length?'Nutrition by food · '+a.entries.join(' · '):'','',
    'Player | Finished | Mean days | Mean km','---|---:|---:|---:',...a.rows.map(row=>row.join(' | ')),
    '', '### Browser checks',r.checks.length?'':'Skipped for this run.',
    ...r.checks.map(t=>'- '+(t.ok?'Passed':'**Review**')+' · '+t.name+' · '+t.seconds+' s  \n  '+t.detail.replace(/[^\w., ·%/()+=-]/g,' ').slice(0,210)),
    '', '### Incidents',...incidents(r,a).map(t=>{
      const f=t.findings.find(item=>item.kind==='death')??t.findings[0],p=f.frame
      return '- ['+t.config.persona+' '+t.config.seed+']('+url+recipe(t.config)+') · '+f.kind+' · '+f.detail+' · '+fixed(p.minute/1440)+' d · '+p.region+' ('+p.x+', '+p.z+')  \n  '+conditions(p)+'  \n  '+f.trace.slice(-4).map(e=>e.choice+(e.outcome==='ok'?'':' ×')).join(' → ')
    }),'','Incident links prefill a single repeat run. Download the artifact and open **index.html** for maps and decision histories.','',note,''].join('\n')
}

// Equal area cells. View bounds include the trail network, even if a run
// never leaves home. Log scale prevents a frequently revisited hearth from
// hiding brief stops along a distant route.
function map(runs:Result[],region:string,size:number){
  const cells:Record<string,number>={}
  for(const r of runs)for(const [key,n] of Object.entries(r.cells))if(key.startsWith(region+','))add(cells,key,n)
  if(!Object.keys(cells).length)return ''
  const bound=region==='home'?22:25,peak=Math.log1p(Math.max(...Object.values(cells)))
  const rects=Object.entries(cells).map(([key,n])=>{
    const [,x,z]=key.split(',')
    return '<rect x="'+Number(x)+'" y="'+Number(z)+'" width="1" height="1" fill-opacity="'+(.15+.85*Math.log1p(n)/peak).toFixed(2)+'"><title>'+Number(x)*size+', '+Number(z)*size+' m · '+n+' samples</title></rect>'
  }).join('')
  return '<figure><figcaption>'+(region==='home'?'Cabin woods':'High Water')+' · '+size+' m cells</figcaption><svg viewBox="'+[-bound,-bound,bound*2,bound*2].join(' ')+'" fill="#ebbf76">'+rects+'<path d="M-1,0H1 M0,-1V1" stroke="ivory" stroke-width=".17"/></svg></figure>'
}
export function report(r:Report,files=false){
  const a=study(r.runs)
  const escList=(arr:string[])=>arr.map(t=>'<p>'+escape(t)+'</p>').join('')
  const table=(rows:string[][])=>'<table>'+rows.map(row=>'<tr>'+row.map(c=>'<td>'+escape(c)+'</td>').join('')+'</tr>').join('')+'</table>'
  return '<h2>Field report</h2>'+escList(header(r,a))+'<h3>What to review</h3>'+escList(a.signals.length?a.signals:['No thresholds crossed.'])+
    table([['Player','Finished','Mean days','Mean km'],...a.rows])+'<p>Nutrition · '+a.entries.join(' · ')+'</p><small>'+note+'</small>'+
    (r.checks.length?'<h3>Browser checks</h3>'+r.checks.map(t=>'<details><summary>'+(t.ok?'Passed':'Review')+' · '+escape(t.name)+' · '+t.seconds+' s</summary><p>'+escape(t.detail)+'</p></details>').join(''):'')+
    (files&&r.checks.some(c=>c.name==='Birch Vale'&&c.ok)?'<div class="maps"><img alt="Before" src="sight/before.jpg"><img alt="After" src="sight/after.jpg"></div>':'')+
    '<h3>Travel density</h3><div class="maps">'+map(r.runs,'home',5)+map(r.runs,'crossing',50)+'</div><small>North is up. Brighter cells have more samples. Cross marks the regional origin.</small>'+
    '<h3>Trial records</h3>'+[...r.runs].sort((x,y)=>faults(y).length-faults(x).length||x.minutes-y.minutes).map(t=>{
      const c=t.config
      return '<details><summary>'+c.persona+' '+c.seed+' · '+fixed(days(t))+' d · '+escape(t.end)+(faults(t).length?' · Review':'')+'</summary>'+
        '<p>'+t.metres+' m · Lowest health '+t.minHealth+' · <a href="'+url+escape(recipe(c))+'">Repeat in lab</a></p>'+
        '<code>'+escape(replay(c))+'</code>'+t.findings.map(f=>'<h4>'+escape(f.kind+' · '+f.detail)+'</h4>'+table([['Hours','Action','Reason','Result'],...f.trace.map(e=>[fixed(e.minute/60),e.choice,e.reason,e.outcome==='unsuccessful'?'failed':'ok'])])+
          '<small>Hours since start · '+f.frame.region+' ('+f.frame.x+', '+f.frame.z+') · '+f.frame.weather+' · '+escape(conditions(f.frame))+'</small>').join('')+
        (t.quotes.length?'<h4>Last orders · pence</h4>'+
          table([['Day','Counter and order','Filled','Each','Purse'],...t.quotes.slice(-12).map(q=>[
            String(1+Math.floor((480+q.minute)/1440)),q.merchant+' · '+(q.kind==='service'?'':q.kind+' ')+q.name+
              (q.refused||q.note?' · '+(q.refused||q.note):''),
            q.filled+'/'+q.requested,String(q.price),String(q.purse)])]):'')+
        '<p>'+top(t.counts).map(([k,n])=>escape(k)+' '+n).join(' · ')+'</p></details>'
    }).join('')
}
