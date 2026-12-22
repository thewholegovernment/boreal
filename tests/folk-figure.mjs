// Test the actual residents' joint matrices and shaft contacts. The matching
// edge-to-station tests are in folk-worksites.mjs.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
const code=await build({stdin:{resolveDir:process.cwd(),contents:`
  export {Vector3} from 'three'
  export {figure,workTime} from './src/folk/figure'
  export {roster} from './src/folk/roster'
`},bundle:true,platform:'node',format:'esm',write:false})
const api=await import('data:text/javascript;base64,'+Buffer.from(code.outputFiles[0].contents).toString('base64'))
const {figure,workTime,roster,Vector3}=api
let frames=0,worst=0
const hand=(sleeve)=>new Vector3(0,-.337,0).applyQuaternion(sleeve.quaternion).add(sleeve.position)
const people=roster(0,false)
for(const [index,p] of people.entries()){
  const {root,pose}=figure(index,p.woman,p.trade)
  const item=root.getObjectByName('Handwork')
  const joints=root.getObjectByName('Resident').skeleton.bones
  const arms=['right','left'].map(side=>root.getObjectByName(side+'Sleeve'))
  const actions=new Set(['walk','wave',...p.visits.flatMap(v=>[v.action,v.load]).filter(Boolean)])
  for(const action of actions){
    let previous
    for(let step=0;step<=180;step++){
      const t=step/60
      pose(action,t,1.3*t,.4*Math.sin(t),index%2===1)
      root.updateMatrixWorld()
      const label=p.name+' / '+action+' frame '+step
      for(const joint of joints)assert(joint.matrixWorld.elements.every(Number.isFinite),label)
      if(previous)for(let i=0;i<2;i++)assert(previous[i].distanceTo(arms[i].position)<.115,label+' elbow')
      previous=arms.map(a=>a.position.clone())
      if(['chop','hoe','sweep','fish','hammer','saw'].includes(action)){
        assert(item.visible,label)
        assert(hand(arms[0]).distanceTo(item.position)<.015,label+' dominant grip')
        if(action!=='hammer'&&action!=='saw'){
          const local=item.worldToLocal(hand(arms[1]))
          const gap=Math.hypot(local.x,local.z)
          worst=Math.max(worst,gap)
          assert(local.y>.12&&local.y<.37&&gap<.02,label+' supporting grip')
        }
      }
      if(action==='walk'){
        const foot=root.getObjectByName((1.3*t%1.35<.675?'right':'left')+'Foot')
        assert(Math.abs(foot.position.y-.1)<1e-6,label+' stance foot')
      }
      frames++
    }
  }
}
// A returning walker eases into a greeting. A clock jump should instead
// go straight to the destination pose, even halfway through that blend.
const greeting=figure(5,false,'carpenter')
const forearm=greeting.root.getObjectByName('rightSleeve')
greeting.pose('idle',0,0,0,false)
const initial=hand(forearm)
greeting.pose('wave',.016,0,0,false,.016)
assert(hand(forearm).distanceTo(initial)<.025)
greeting.pose('wave',.256,0,0,false,.24)
assert(hand(forearm).y>1.67)
greeting.pose('idle',.272,0,0,false,.016)
greeting.pose('idle',0,0,0,false)
assert(hand(forearm).distanceTo(initial)<1e-5)
for(const action of ['hammer','chop','hoe','sweep','saw','stitch']){
  let last=workTime(action,0),rests=0
  for(let i=1;i<=1800;i++){
    const now=workTime(action,i/60)
    assert(now>=last-1e-8&&now-last<.01667,action+' eased work clock')
    if(Math.abs(now-last)<1e-8)rests++
    last=now
  }
  assert(rests>100,action+' breaks')
}
console.log(people.length+' residents, '+frames+' poses, worst supporting grip error '+(worst*1000).toFixed(1)+' mm')
