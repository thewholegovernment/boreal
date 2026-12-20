// Run with node tests/rig.mjs [--summary] [actionId ...]. No canvas or browser.
// Distances in the JSON report are millimetres. Times are normalized clip phase.
import { strict as assert } from 'node:assert'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const args = process.argv.slice(2)
const summary = args.includes('--summary')
const ids = new Set(args.filter(a => a !== '--summary'))

// Build only the animator and the player. Keeping native Three imports outside
// the data URL also avoids creating a second instance of the Three classes.
const root = fileURLToPath(new URL('../', import.meta.url))
const { outputFiles } = await build({
  stdin: { resolveDir: root, contents: `
    export { clips } from './src/animation/catalog'
    export { sample } from './src/animation/director'
    export { solve } from './src/animation/rig'
    export { createPlayer } from './src/player'
  ` },
  plugins: [{name:'three',setup(b) {
    b.onResolve({filter:/^three([/]|$)/}, ({path}) => ({path:import.meta.resolve(path), external:true}))
  }}],
  platform:'node', format:'esm', bundle:true, write:false
})
const { clips, sample, solve, createPlayer } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const { Scene, Vector3, Quaternion, Euler } = await import('three')
const player = createPlayer(new Scene())
player.root.rotation.y = 0
const joints = [player.pelvis,player.body,player.head,...player.legs.flatMap(
  l => [l.hip,l.knee,l.heel,l.shoulder,l.elbow,l.wrist]
)]
const restShoulders = player.legs.map(l => l.shoulder.position.clone())
const world = node => new Vector3().setFromMatrixPosition(node.matrixWorld)
const mm = distance => Math.round(distance*10000)/10
const phase = t => Math.round(t*10000)/10000
const degrees = angle => Math.round(angle*1800/Math.PI)/10

// Ground is y=0. Measure actual sole vertices so a pitched boot is tested at
// its lowest point rather than assuming a constant offset below the ankle.
const boots = player.legs.map(({heel}) => {
  const meshes = []
  heel.traverse(node => { if(node.isMesh)meshes.push(node) })
  assert(meshes.length, 'Missing boot geometry')
  return meshes
})
function soleHeight(meshes) {
  let y = Infinity
  for (const mesh of meshes) {
    const {array, itemSize} = mesh.geometry.attributes.position
    const m = mesh.matrixWorld.elements
    for(let i=0;i<array.length;i+=itemSize){
      y=Math.min(y,array[i]*m[1]+array[i+1]*m[5]+array[i+2]*m[9]+m[13])
    }
  }
  return y
}

// Model-local axes measured independently of the socket definitions.
// Compare the actual mesh frame, including twist around the handle.
const bores={
  axe:[0,1,0],hatchet:[0,1,0],'hunting-knife':[0,-1,0],'obj-knife':[0,-1,0],
  cookBlade:[0,0,1],'fish-knife':[0,0,1],'farm-sickle':[0,0,1],tailFlesher:[1,0,0]
}
const edges={
  'hunting-knife':[[0,0,0],[-.02,.14,0]],'obj-knife':[[0,-.21,.013],[0,0,.02]],
  cookBlade:[[0,0,.098],[0,0,-.082]],'fish-knife':[[0,-.021,.26],[0,-.021,.08]]
}
function checkFist(prop,i,rotation,frames,hands){
  const axis=bores[prop.id]
  if(!axis)return
  const {fist,relaxed}=player.legs[i]
  assert(fist.visible&&!relaxed.visible,'missing gripping hand')
  const local=rotation.clone().invert().multiply(fist.getWorldQuaternion(new Quaternion()))
  const expected=new Vector3(...axis)
  if(prop.id==='tailFlesher'&&i===1)expected.negate()
  assert(new Vector3(0,0,1).applyQuaternion(local).angleTo(expected)<1e-5,'shaft misses bore')
  const key=prop.key+i
  if(!frames.has(key))frames.set(key,local)
  assert(frames.get(key).angleTo(local)<1e-5,'hand rolled on handle')
  if(prop.id==='axe'&&prop.l&&prop.r)assert(prop.r[1]-prop.l[1]>.12,'hands crossed or overlapped')
  if(edges[prop.id]){
    const [a,b]=edges[prop.id].map(v=>new Vector3(...v))
    const support=hands[1].clone().sub(new Vector3(...prop.pos)).applyQuaternion(rotation.clone().invert())
    const line=b.sub(a)
    const t=Math.max(0,Math.min(1,support.clone().sub(a).dot(line)/line.lengthSq()))
    assert(support.distanceTo(a.addScaledVector(line,t))>.065,'blade too close to supporting hand')
  }
}

function check(clip) {
  assert(clip.id && clip.duration>0 && Number.isFinite(clip.duration), 'Bad clip metadata')
  const times = new Set(Array.from({length:61},(_,i)=>i/60))
  for(const t of [...(clip.events??[]).map(c=>c.at), ...(clip.breaks??[])]) {
    assert(t>=0 && t<=1,'Event or break outside clip')
    times.add(t)
  }
  const maxima = {bone:0,shoulder:0,reach:0,hand:0,ankle:0,belowGround:0,plantedGap:0,grip:0}
  const peaks = {}
  const tools = new Map(), frames=new Map(), previous=[]
  let samples=0, contacts=0, t, seam=0, angle=0, start
  const failure = new Set()
  let maxBend=0
  function peak(key, value, part) {
    assert(Number.isFinite(value), 'Nonfinite '+key)
    if(value>maxima[key]){
      maxima[key]=value
      if(value>.00005)peaks[key]=[phase(t),part]
    }
  }
  try {
    for(t of [...times].sort((a,b)=>a-b)) {
      const p = sample(clip,t)
      for(const [key,v] of Object.entries(p)) {
        if(key!=='props' && Array.isArray(v))assert(v.every(Number.isFinite),'Bad pose '+key)
      }
      // These tools use the centre of the cutting edge as the model origin.
      if(['chop','alternate','split','trim'].includes(clip.id) &&
          clip.events.some(c=>c.at===t&&['wood-impact','top-cut','under-cut'].includes(c.name))){
        const edge=p.props.find(item=>item.id==='axe'||item.id==='hatchet')
        assert(new Vector3(...edge.pos).distanceTo(new Vector3(...p.target))<.001,'blade misses wood')
      }
      const cue=clip.events?.find(c=>c.at===t)?.name
      if((clip.id.startsWith('drink-cup')||clip.id.startsWith('drink-canteen'))&&cue==='sip'){
        const vessel=p.props.find(item=>item.id==='mess-cup'||item.id==='travel-flask')
        assert(new Vector3(...vessel.pos).distanceTo(new Vector3(...p.target))<.003,'vessel off lips')
      }
      if(clip.category==='Field dressing'&&['cut','portion','set blade'].includes(cue)){
        const knife=p.props.find(item=>item.id==='hunting-knife')
        assert(new Vector3(...knife.pos).distanceTo(new Vector3(...p.target))<.003,'knife off surface')
      }
      if(['gun-aim','gun-crouch','gun-breathe','gun-fire','gun-recover'].includes(clip.id)||cue==='stock-contact'){
        const gun=p.props.find(item=>item.id==='long-gun')
        const pocket=new Vector3(-.153,.484,.091).applyEuler(new Euler(...p.body)).add(new Vector3(...p.pelvis))
        assert(pocket.distanceTo(new Vector3(...gun.pos))<.013,'butt off shoulder')
      }
      solve(player,p)
      player.root.updateMatrixWorld(true)
      player.root.traverse(node => {
        assert(node.matrixWorld.elements.every(Number.isFinite),'Bad transform '+node.name)
      })
      const hands=[]
      for(const [i,leg] of player.legs.entries()){
        const side=i===0?'R':'L'
        const shoulder=world(leg.shoulder), elbow=world(leg.elbow)
        const wrist=world(leg.wrist), hand=world(leg.grip)
        const hip=world(leg.hip), knee=world(leg.knee), ankle=world(leg.heel)
        hands.push(hand)
        peak('bone',Math.abs(shoulder.distanceTo(elbow)-.313),side+' upper arm')
        peak('bone',Math.abs(elbow.distanceTo(wrist)-.263),side+' forearm')
        peak('bone',Math.abs(wrist.distanceTo(hand)-.073),side+' palm')
        const bend=wrist.clone().sub(elbow).angleTo(hand.clone().sub(wrist))
        assert(bend<.821,'excess wrist flexion')
        if(leg.fist.visible){
          const rotation=leg.wrist.getWorldQuaternion(new Quaternion())
          if(previous[i]){
            const [time,last]=previous[i]
            assert(rotation.angleTo(last)<.002+23*(t-time)*clip.duration,'wrist rotation jump')
          }
          previous[i]=[t,rotation]
        }else previous[i]=undefined
        if(i===0)maxBend=Math.max(maxBend,bend)
        peak('bone',Math.abs(hip.distanceTo(knee)-.443),side+' thigh')
        peak('bone',Math.abs(knee.distanceTo(ankle)-.443),side+' shin')
        peak('shoulder',leg.shoulder.position.distanceTo(restShoulders[i]),side)
        const goal=new Vector3(...(i===0?p.right:p.left))
        const hipGoal=new Vector3(...(i===0?p.footR:p.footL))
        const rest=restShoulders[i].clone().applyMatrix4(leg.shoulder.parent.matrixWorld)
        peak('reach',goal.distanceTo(rest)-(.649+.07),side+' hand')
        peak('reach',hipGoal.distanceTo(hip)-.886,side+' ankle')
        peak('hand',hand.distanceTo(goal),side)
        peak('ankle',ankle.distanceTo(hipGoal),side)
        const sole=soleHeight(boots[i])
        peak('belowGround',-sole,side)
        if(Math.abs(hipGoal.y-.1)<1e-6)peak('plantedGap',sole,side)
      }
      for(const prop of p.props) {
        const pos=new Vector3(...prop.pos)
        const q=new Quaternion().setFromEuler(new Euler(...prop.rot))
        const scale=new Vector3(...(prop.scale??[1,1,1]))
        assert([...pos,...q,...scale].every(Number.isFinite),'Bad prop '+prop.key)
        if(!prop.r && !prop.l)continue
        let tool=tools.get(prop.key)
        if(!tool){
          tool={start:pos,travel:0,closest:Infinity}
          tools.set(prop.key,tool)
        }
        tool.travel=Math.max(tool.travel,tool.start.distanceTo(pos))
        if(p.target)tool.closest=Math.min(tool.closest,pos.distanceTo(new Vector3(...p.target)))
        for(const [i,g] of [prop.r,prop.l].entries()){
          if(!g)continue
          checkFist(prop,i,q,frames,hands)
          const point=new Vector3(...g).multiply(scale).applyQuaternion(q).add(pos)
          peak('grip',point.distanceTo(hands[i]),prop.key+':'+(i===0?'R':'L'))
          contacts++
        }
      }
      if(clip.mode!=='once' && (t===0 || t===1)){
        const frame = joints.map(j=>[world(j),new Quaternion().setFromRotationMatrix(j.matrixWorld)])
        for(const hand of hands)frame.push([hand,new Quaternion()])
        if(t===0)start=frame
        else for(const [i,[pos,rotation]] of frame.entries()){
          seam=Math.max(seam,pos.distanceTo(start[i][0]))
          angle=Math.max(angle,rotation.angleTo(start[i][1]))
        }
      }
      samples++
    }
  }catch(error){
    failure.add('t='+phase(t)+' '+error.message)
  }
  if(['chop','split','trim','skin-deer','skin-hare','fish-clean','cook-cut'].includes(clip.id)){
    if(maxBend<.25)failure.add('rigid tool wrist')
  }
  if(maxima.bone>1e-6)failure.add('bone length')
  if(maxima.shoulder>.070001)failure.add('shoulder translation')
  if(maxima.grip>.003)failure.add('grip offset above 3 mm')
  if(maxima.reach>.012)failure.add('unreachable hand or foot')
  if(maxima.belowGround>.006||maxima.plantedGap>.006)failure.add('boot contact')
  if(seam>.002||angle>.01)failure.add('pose discontinuity at loop')
  const result={
    action:clip.id, samples, contacts,
    ...Object.fromEntries(Object.entries(maxima).map(([k,v])=>[k,mm(v)])),
    peaks
  }
  if(clip.mode!=='once')Object.assign(result,{seam:mm(seam),seamDegrees:degrees(angle)})
  // Tool origins are model-specific and may be offset from the striking face.
  // Report travel from the first held pose and closest approach to the target.
  if(tools.size)result.tools=Object.fromEntries([...tools].map(([key,tool])=>[key,{
    travel:mm(tool.travel),...(Number.isFinite(tool.closest)?{closest:mm(tool.closest)}:{})
  }]))
  if(failure.size)result.failures=[...failure]
  return result
}

assert(clips.length && new Set(clips.map(c=>c.id)).size===clips.length,'Missing or duplicate clips')
for(const id of ids)assert(clips.some(c=>c.id===id),'Unknown clip '+id)
const results=clips.filter(c=>!ids.size||ids.has(c.id)).map(check)
const failed=results.filter(r=>r.failures)
const totals={actions:results.length,samples:0,contacts:0,failures:failed.length}
for(const r of results){
  totals.samples+=r.samples
  totals.contacts+=r.contacts
}
const worst={}
for(const key of ['grip','hand','reach','ankle','belowGround','plantedGap','bone','shoulder','seam','seamDegrees']){
  const measured=results.filter(r=>r[key]!==undefined && (key!=='grip'||r.contacts))
  if(!measured.length)continue
  const r=measured.reduce((a,b)=>b[key]>a[key]?b:a)
  worst[key]=[r[key],r.action,...(r.peaks[key]??[])]
}
if(summary) {
  const grip=results.filter(r=>r.contacts).sort((a,b)=>b.grip-a.grip).slice(0,12)
    .map(r=>[r.action,r.grip,...(r.peaks.grip??[])])
  console.log(JSON.stringify({totals,worst,grip,failed}))
} else {
  console.log(JSON.stringify({totals,worst,results}))
}
if(failed.length)process.exitCode=1
