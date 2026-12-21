// Follow world coordinates with the camera-relative movement keys.
export const walkRoute=(page,points)=>page.evaluate(points=>{
  const {player,step}=window.boreal
  const held=new Set()
  function press(code,on){
    if(held.has(code)===on)return
    if(on)held.add(code)
    else held.delete(code)
    window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
  }
  for(const [x,z] of points){
    for(let n=0;n<300;n++){
      const dx=x-player.x,dz=z-player.z
      if(Math.hypot(dx,dz)<.08)break
      const a=Math.round((Math.atan2(dx,dz)-24*Math.PI/180)*4/Math.PI)*Math.PI/4
      press('KeyA',Math.sin(a)<-.35)
      press('KeyD',Math.sin(a)>.35)
      press('KeyW',Math.cos(a)<-.35)
      press('KeyS',Math.cos(a)>.35)
      step(1/30)
    }
    if(Math.hypot(x-player.x,z-player.z)>.12)throw Error('Blocked on the route at '+player.toArray())
  }
  for(const code of held)press(code,false)
  for(let i=0;i<12;i++)step(1/30)
},points)
