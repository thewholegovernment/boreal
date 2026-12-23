import {execFile,execFileSync} from 'node:child_process'
import {parseArgs,promisify} from 'node:util'
import {mkdirSync,readFileSync,writeFileSync,appendFileSync,existsSync} from 'node:fs'
import {load} from './load.mjs'

const names=['preset','players','days','persona','season','weather','kit','seed','browser','out']
const {values}=parseArgs({options:Object.fromEntries(names.map(k=>[k,{type:'string'}]))})
const {options,trial,simulate,report,markdown,faults}=await load(`
  export * from './src/playtest/config'
  export * from './src/playtest/run'
  export * from './src/playtest/report'`)
const config=options(values)
const coverage=values.browser||(config.preset==='overnight'?'full':'none')
if(!['none','quick','full'].includes(coverage))throw Error('Choose none, quick or full browser coverage')
const dir=values.out||'playtest-results'
mkdirSync(dir+'/trials',{recursive:true})
const start=Date.now(),elapsed=()=>Math.round((Date.now()-start)/100)/10
let revision='local'
try{revision=execFileSync('git',['rev-parse','--short','HEAD'],{encoding:'utf8'}).trim()}catch{}
const data={runs:[],requested:config.players,checks:[],seconds:0,revision,config}
function save(){
  data.seconds=elapsed()
  const css=readFileSync('src/playtest/lab.css','utf8')
  const body=report(data,true)
  writeFileSync(dir+'/index.html','<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Boreal · Field report</title><style>'+css+'</style><main>'+body+'</main></html>')
  writeFileSync(dir+'/summary.md',markdown(data))
  writeFileSync(dir+'/results.json',JSON.stringify(data))
}
function checks(){
  const selected=[['Cabin circuit','roam','tools/playtest/roam'],['Birch Vale','sight','tools/playtest/sight']]
  if(coverage==='full')selected.push(
    ['Touch, journal and sleep','touch','tests/survival-touch'],
    ['Hunt and recover','hunting','tests/hunting'],
    ['Camp, cook and cache','camp','tests/camping'],
    ['Fishing','fishing','tests/fishing'],
    ['Seasonal sightlines','seasons','tests/living-sight'],
    ['Cabin to Alderwick and back','trail','tests/high-walk','--overnight'])
  return selected
}
async function browser(){
  const {preview}=await import('vite')
  if(!existsSync('dist/index.html'))throw Error('Run npm run build before browser checks')
  const server=await preview({preview:{host:'127.0.0.1',port:4321,open:false}})
  try{
    const URL='http://127.0.0.1:'+server.httpServer.address().port+'/'
    for(const [name,id,file,...args] of checks()){
      const tick=Date.now(),out=dir+'/'+id
      mkdirSync(out,{recursive:true})
      console.log('Checking '+name)
      let ok=true,log,detail
      try{
        log=(await promisify(execFile)(process.execPath,[file+'.mjs',...args],{timeout:15*60000,encoding:'utf8',
          stdio:'pipe',env:{...process.env,URL,OUT:out,SEED:String(config.seed),MEASURE:'check'}})).stdout
        if(id==='sight'){
          const {before,after}=JSON.parse(readFileSync(out+'/visibility.json','utf8'))
          detail='Visible deer pixels '+before.fraction+'% before, '+after.fraction+'% after. Field dressing passed.'
        }else detail=log.trim().split('\n').at(-1)||'Passed'
      }catch(e){
        ok=false
        log=[e.stdout,e.stderr,e.message].join('\n').slice(0,16000)
        detail=log.split('\n').find(x=>/Error|Timeout/.test(x))||'See '+id+'/log.txt'
      }
      writeFileSync(out+'/log.txt',log)
      data.checks.push({name,ok,detail:detail.slice(0,350),seconds:Math.round((Date.now()-tick)/1000)})
      console.log(name,ok?'passed':'failed',detail.slice(0,160))
      save()
    }
  }finally{server.httpServer.closeAllConnections();await new Promise(resolve=>server.httpServer.close(resolve))}
}
try{
  for(let i=0;i<config.players;i++){
    const r=simulate(trial(config,i))
    writeFileSync(dir+'/trials/'+r.config.seed+'.json',JSON.stringify(r))
    data.runs.push(r)
    console.log((i+1)+'/'+config.players,r.config.persona,r.config.seed,(r.minutes/1440).toFixed(1)+'d',r.end)
    if(i%12===11)save()
  }
  save()
  if(coverage!=='none')await browser()
}finally{
  save()
  if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,markdown(data))
  console.log('Report written to '+dir+'/index.html in '+data.seconds+'s')
}
if(data.checks.some(c=>!c.ok)||data.runs.some(r=>faults(r).length))process.exitCode=1
