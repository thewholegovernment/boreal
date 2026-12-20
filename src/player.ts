import * as T from 'three'

const { sin, cos, PI, abs } = Math
const TAU = PI*2
const mix = T.MathUtils.lerp
const clamp = T.MathUtils.clamp

// Each profile is a stack of elliptical sections, from hem to neckline.
// Positions are in metres, facing +Z. Centre offsets shape drape and folds.
type Ring = [y:number, rx:number, rz:number, z?:number, x?:number, value?:number]
class Tailor {
  private p:number[] = []
  private c:number[] = []
  private i:number[] = []

  loft(dye:string, rings:Ring[], folds=0, sides=14) {
    const start = this.p.length / 3
    const tint = new T.Color(dye)
    rings.forEach(([y,w,d,z=0,x=0,value=1],row)=>{
      for (let j=0;j<sides;j++){
        const a = j * TAU/sides
        const crease = sin(6*a+4*y) + .5*cos(4*a-11*y)
        const r = 1+folds*crease
        const gain = value * (1+2*folds*crease)
        this.p.push(x+w*r*sin(a),y,z+d*r*cos(a))
        this.c.push(tint.r*gain,tint.g*gain,tint.b*gain)
        if (row>0) {
          const a0=start+(row-1)*sides+j, b=start+(row-1)*sides+(j+1)%sides
          this.i.push(a0,b,b+sides,a0,b+sides,a0+sides)
        }
      }
    })
    const top=start+(rings.length-1)*sides
    for(let j=1;j<sides-1;j++) this.i.push(start,start+j+1,start+j,top,top+j,top+j+1)
    return this
  }

  // Narrow appliqués and straps follow the underlying cloth surface.
  band(dye:string,width:number,...line:[number,number,number][]) {
    return this.loft(dye,line.map(([x,y,z])=>[y,width*.5,.008,z,x]),0,8)
  }

  stitch(parent:T.Group,mat:T.Material) {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
    g.setIndex(this.i)
    g.computeVertexNormals()
    const mesh=new T.Mesh(g,mat)
    mesh.castShadow=true
    mesh.receiveShadow=true
    parent.add(mesh)
  }
}

const shirt='#ffebbf', vest='#c44b1c', seam='#ed9034', leather='#542d20', edge='#9b5230'
const skin='#cf8061', hair='#351c19', hairLight='#623326', brass='#ffc05e'
const trousers='#394143', boot='#352322'

function makeCoat(body:T.Group, mat:T.Material) {
  const t=new Tailor()
  t.loft(vest,[
    [.014,.232,.178,0,0,.55],[.028,.232,.18], [.12,.177,.127], [.23,.178,.137],
    [.39,.23,.16,.009], [.464,.245,.134,-.011], [.507,.19,.124,-.019],[.53,.112,.106],
  ],.022,20)
  t.loft(seam,[[.014,.235,.179],[.028,.236,.181]],.02,20)
  t.loft(shirt,[[.354,.003,.006,.176],[.443,.074,.021,.135],[.52,.119,.102,.027],[.555,.099,.1,.022]])
  t.loft(skin,[[.478,.087,.093],[.62,.085,.088,.017]])
  for (const s of [-1,1]) {
    t.band(seam,.014,[s*.03,.026,.181],[s*.006,.12,.137],[s*.01,.23,.141],[s*.01,.36,.174],[s*.126,.507,.089])
    // Turned collar, with the linen visible above the vest.
    t.loft(shirt,[[.419,.002,.002,.147,s*.11],[.503,.056,.033,.114,s*.093],[.568,.029,.063,.058,s*.093]])
  }
  // Neckerchief
  t.loft('#a63417',[[.493,.126,.108,.018],[.53,.137,.12,.017],[.543,.124,.114,.01],[.567,.132,.108,.018]],.032)
  t.loft('#e6621d',[[.39,.011,.014,.182,.048],[.489,.049,.026,.157,.012],[.513,.038,.023,.159],[.55,.027,.028,.134]])
  t.loft(leather,[[.083,.207,.155],[.097,.202,.152],[.158,.187,.143]],.012)
  t.band(brass,.073,[-.016,.098,.159],[-.016,.155,.148])
  t.band(leather,.049,[-.016,.107,.167],[-.016,.145,.158])
  for(let i=0;i<3;i++) t.band(brass,.017,[-.017,.185+i*.061,.14+i*.012],[-.017,.201+i*.061,.14+i*.012])

  // Leather cross-body strap continues over the shoulder to the back.
  t.band(leather,.062,[.203,.08,.019],[.143,.198,.104],[.056,.301,.165],[-.009,.351,.185],[-.111,.453,.124],[-.159,.49,.087],[-.155,.523,.03])
  t.band(leather,.062,[.215,.06,-.056],[.14,.161,-.1],[.04,.28,-.159],[-.107,.44,-.153],[-.155,.526,-.07],[-.155,.527,.036])
  t.band(brass,.063,[-.082,.397,.167],[-.093,.416,.154])
  t.stitch(body,mat)
}

function makeHead(head:T.Group,tail:T.Group,mat:T.Material) {
  const t = new Tailor()
  t.loft(skin,[
    [-.025,.052,.074,.075,0,.6],[.007,.099,.114,.046],[.082,.134,.132,.032],
    [.156,.137,.143,.024],[.252,.125,.12,.006],[.279,.071,.07],
  ])
  t.loft('#d98461',[[.063,.027,.02,.163],[.082,.023,.031,.172],[.151,.011,.011,.158]],0,8)
  t.loft('#5b3024',[[-.036,.053,.066,.086],[.004,.1,.105,.066],[.038,.12,.107,.053],[.06,.125,.096,.035]],.026)
  t.band(hair,.066,[0,.031,.167],[0,.04,.166])
  for (const s of [-1,1]) {
    t.loft(skin,[[.048,.007,.01,.011,s*.126],[.077,.022,.024,.005,s*.14],[.12,.019,.032,.009,s*.137],[.131,.006,.012,.012,s*.128]])
    t.band(hair,.027,[s*.054,.105,.158],[s*.056,.128,.157])
    t.band(hair,.056,[s*.056,.138,.158],[s*.057,.152,.159])
    t.loft(hair,[[.027,.011,.011,.085,s*.111],[.113,.025,.058,.059,s*.121],[.213,.03,.09,.045,s*.113]])
  }
  // Swept back crown, side part and individually shaped locks.
  t.loft(hair,[[.044,.085,.054,-.071],[.115,.153,.105,-.059],[.189,.16,.178,.004],[.251,.161,.178,.021],[.293,.128,.138,.016],[.304,.071,.079,-.03],[.31,.024,.03,-.032]],.029,20)
  for(let i=-2;i<=2;i++){
    const x=i*.051
    const z=.188-abs(i)*.023
    t.loft(i===-1?hairLight:'#4a241b',[
      [.164+i*.014,.006,.009,z-.014,x-.042],[.212,.053,.054,z-.03,x-.025],
      [.278,.054,.088,z-.071,x],[.314-.012*abs(i),.051,.113,.014,x*.83+.023],[.332-.012*abs(i),.032,.058,-.05,x*.74+.03],[.334-.013*abs(i),.012,.018,-.069,x*.72+.031]
    ],.025,9)
  }
  for(let i=-2;i<=2;i++){
    const x=i*.058
    t.loft(i===1?'#51291e':'#41211a',[
      [.055,.016,.034,-.097,x*.65],[.105,.044,.069,-.101,x*.73],
      [.197,.046,.075,-.104+abs(i)*.025,x],[.269-.009*abs(i),.044,.078,-.089+abs(i)*.024,x*.98+.007],[.303-.011*abs(i),.035,.054,-.068,x*.74+.019],[.321-.014*abs(i),.02,.046,-.061,x*.68+.02]
    ],.026,9)
  }
  t.loft(hair,[[.058,.051,.058,-.165],[.115,.083,.068,-.146],[.179,.065,.041,-.132]])
  t.stitch(head,mat)
  new Tailor().loft(hair,[[-.265,.011,.015,-.105,.034],[-.185,.048,.053,-.089],[-.11,.063,.062,-.058],[-.05,.057,.061,-.018],[.026,.038,.036]],.058)
    .loft('#c37b3b',[[-.037,.054,.055,-.012],[.005,.055,.054]]).stitch(tail,mat)
}

function joint(parent:T.Group,x:number,y:number,z:number) {
  const g=new T.Group()
  g.position.set(x,y,z)
  parent.add(g)
  return g
}

// In the closed hand +Z runs through the bore toward the index finger,
// -Y through the knuckles and +X toward the right thumb (mirrored at left).
// Rounded bands wrap the actual handle, including a recessed inner wall.
function fistGeometry(side:number) {
  const positions:number[]=[],colors:number[]=[],indices:number[]=[]
  const dye=new T.Color(skin)
  const slices=24
  const rings=[
    [-.052,.029],[-.047,.042],[-.031,.048],[-.021,.047],[-.019,.045],
    [-.015,.05],[.004,.052],[.012,.049],[.014,.047],[.018,.051],
    [.037,.05],[.049,.043],[.053,.029],[.045,.018],[-.045,.018],[-.052,.029]
  ]
  rings.forEach(([h,r],i)=>{
    for(let j=0;j<slices;j++){
      const angle=j*TAU/slices, u=cos(angle),v=sin(angle)
      const gain=i>=13?.61:1-(i===4||i===8?.11*Math.max(0,-v):0)
      positions.push(u*r,v*r,h+.007*u*side)
      colors.push(dye.r*gain,dye.g*gain,dye.b*gain)
      if(i){
        const a=(i-1)*slices+j,b=(i-1)*slices+(j+1)%slices
        indices.push(a,b,b+slices,a,b+slices,a+slices)
      }
    }
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
function closedHand(grip:T.Group,side:number,mat:T.Material,closed:T.Group){
  const fist=joint(grip,0,0,0)
  fist.visible=false
  const wrap=new T.Mesh(fistGeometry(side),mat)
  wrap.castShadow=wrap.receiveShadow=true
  fist.add(wrap)
  new Tailor()
    .loft(skin,[[-.034,.012,.012,.014,-side*.036],[-.018,.019,.02,.022,-side*.043],
      [.009,.021,.022,.03,-side*.041],[.037,.02,.026,.017,-side*.031],[.048,.014,.016,0,-side*.022]])
    .stitch(fist,mat)
  // Heel of the palm joins the wrist, behind the handle.
  new Tailor().loft(skin,[[-.049,.037,.034,0],[-.026,.043,.04,0],
    [.003,.037,.037],[.021,.029,.029],[.033,.01,.011]]).stitch(closed,mat)
  return fist
}

function makeArm(body:T.Group, side:number, mat:T.Material, articulated:boolean) {
  const shoulder=joint(body,side*.23,.432,-.012)
  const elbow=joint(shoulder,0,-.313,0)
  new Tailor().loft(shirt,[[-.334,.063,.068],[-.303,.076,.078],[-.278,.068,.074],[-.214,.091,.094,-.003,0,.86],[-.168,.079,.092],[-.108,.093,.099],[-.018,.091,.099],[.042,.065,.08],[.065,.027,.039]],.04)
    .stitch(shoulder,mat)
  const wrist=joint(elbow,0,-.263,0)
  const grip=joint(wrist,0,-.073,0)
  const sleeve=new Tailor()
  // Keep the walking mesh batched. The articulated palm overlaps the cuff
  // with a rounded heel so the wrist stays closed even in a deep bend.
  const palm=articulated?new Tailor():sleeve
  const offset=articulated?.263:0
  const profile:Ring[]=[[-.4,.028,.027,.019],[-.371,.051,.053,.018],[-.314,.047,.056,.013],[-.263,.037,.038]]
  if(articulated)profile.push([-.242,.029,.03],[-.23,.011,.011])
  else profile.push([-.136,.059,.062],[.017,.046,.054])
  for(const ring of profile)ring[0]+=offset
  palm.loft(skin,profile)
    .loft(skin,[[offset-.363,.013,.018,.062,-side*.024],[offset-.326,.023,.022,.052,-side*.027],[offset-.308,.016,.018,.04,-side*.024]])
  const relaxed=joint(wrist,0,0,0)
  const closed=joint(wrist,0,0,0)
  closed.visible=false
  const fist=articulated?closedHand(grip,side,mat,closed):null
  if(articulated){
    palm.stitch(relaxed,mat)
    sleeve.loft(skin,[[-.263,.037,.038],[-.136,.059,.062],[.017,.046,.054]])
  }
  sleeve
    .loft(shirt,[[-.145,.065,.069],[-.128,.081,.085],[-.099,.086,.089],[-.084,.079,.079,0,0,.77],[-.059,.086,.084],[-.018,.07,.074],[.024,.068,.071]],.032)
    .loft(leather,[[-.268,.043,.044],[-.229,.049,.052]]).stitch(elbow,mat)
  return {shoulder,elbow,wrist,grip,relaxed,closed,fist}
}

const boneLength=.443
const ankleHeight=.10
function makeLeg(pelvis:T.Group,side:number,mat:T.Material) {
  const hip=joint(pelvis,side*.108,0,0)
  const knee=joint(hip,0,-boneLength,0)
  const heel=joint(knee,0,-boneLength,0)
  new Tailor().loft(trousers,[[-.492,.054,.052,.014],[-.454,.081,.092,.012],[-.397,.083,.099],[-.362,.078,.093],[-.319,.091,.104],[-.215,.096,.113],[-.079,.108,.14,-.008],[.04,.083,.101]],.038)
    .stitch(hip,mat)
  new Tailor().loft(trousers,[[-.16,.08,.092],[-.103,.091,.096],[-.067,.083,.084],[.014,.078,.089,.008],[.046,.059,.07]],.035)
    .loft(boot,[[-.478,.066,.081],[-.408,.072,.086],[-.385,.078,.087],[-.358,.071,.08],[-.275,.084,.091,-.01],[-.203,.091,.099,-.012],[-.136,.086,.095]],.023)
    .loft('#744432',[[-.197,.096,.104,-.012],[-.183,.1,.11,-.011],[-.119,.093,.1,-.005]],.02)
    .loft(edge,[[-.399,.076,.088],[-.378,.077,.089]]).stitch(knee,mat)
  new Tailor().loft('#462a20',[[-.084,.085,.164,.061],[-.059,.088,.166,.061],[-.018,.085,.149,.049],[.003,.077,.105,.016],[.039,.065,.079]])
    .loft('#251c18',[[-ankleHeight,.085,.161,.061],[-.075,.09,.173,.061]])
    .stitch(heel,mat)
  return {side,hip,knee,heel,forward:0,y:0,pitch:0,roll:0}
}

function satchel(body:T.Group,mat:T.Material) {
  const bag=joint(body,.194,.139,-.108)
  const t=new Tailor()
  t.loft(leather,[[-.263,.085,.054],[-.237,.127,.077],[-.038,.126,.071],[.017,.101,.049]],0,10)
  t.loft(edge,[[-.146,.081,.018,.065],[-.11,.121,.027,.053],[-.014,.13,.046,.036],[.031,.102,.029]],0,10)
  t.band(leather,.041,[0,-.192,.075],[0,-.114,.086],[0,-.049,.088])
  t.band(brass,.044,[0,-.149,.093],[0,-.116,.094])
  t.stitch(bag,mat)
  return bag
}

function contactShadow(parent:T.Group) {
  const geometry=new T.BufferGeometry()
  const xyz=[0,0,0], color=[.022,.008,.004,.54], indices:number[]=[]
  for(let i=0;i<24;i++) {
    xyz.push(.51*cos(i*TAU/24),0,.44*sin(i*TAU/24))
    color.push(.022,.008,.004,0)
    indices.push(0,(i+1)%24+1,i+1)
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(color,4))
  geometry.setIndex(indices)
  const shadow=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}))
  shadow.position.y=.025
  parent.add(shadow)
  return shadow
}

/**
 * Gait is measured in metres travelled. The stance foot tracks backwards at
 * the ground speed while the free foot clears the uphill tread. Two-link IK
 * bends each knee towards the current heading to meet the local ground.
 */
export function createPlayer(scene:T.Scene,articulated=true) {
  const root=new T.Group()
  scene.add(root)
  const mat=new T.MeshLambertMaterial({vertexColors:true,color:new T.Color(1.19,1.14,1.09)})
  const pelvis=joint(root,0,.967,0)
  new Tailor().loft(trousers,[[-.092,.187,.113],[-.031,.202,.137],[.048,.182,.113]]).stitch(pelvis,mat)
  const body=joint(pelvis,0,0,0)
  makeCoat(body,mat)
  const head=joint(body,0,.562,.034)
  const tail=joint(head,0,.085,-.165)
  makeHead(head,tail,mat)
  const bag=satchel(body,mat)
  const legs=[-1,1].map(side=>({...makeLeg(pelvis,side,mat), ...makeArm(body,side,mat,articulated)}))
  root.userData.boots=legs.map(leg=>leg.heel)
  root.userData.head=head
  const shadow=contactShadow(root)
  const planted=new T.Quaternion()
  const anklePose=new T.Euler()
  let time=0, step=.25, motion=0, lean=0
  root.rotation.y=Math.atan2(.45,1)

  function update(dt:number,vx:number,vz:number,ground:(x:number,z:number)=>number) {
    const speed=Math.hypot(vx,vz)
    const run=T.MathUtils.smoothstep(speed,2.25,4.7)
    const active=T.MathUtils.smoothstep(speed,0,.69)
    const target=speed>.04?Math.atan2(vx,vz):root.rotation.y
    const turn=target-root.rotation.y
    const angle=Math.atan2(sin(turn),cos(turn))
    root.rotation.y+=angle*(1-Math.exp(-17*dt))
    lean=mix(lean,clamp(angle,-.62,.62)*active,1-Math.exp(-9*dt))
    motion=mix(motion,active,1-Math.exp(-21*dt))

    const fwdX=sin(root.rotation.y), fwdZ=cos(root.rotation.y)
    const {x,y,z}=root.position
    function floor(right:number,forward:number) {
      return clamp(ground(x+fwdX*forward+fwdZ*right,z+fwdZ*forward-fwdX*right)-y,-.25,.25)
    }
    const incline=Math.atan((floor(0,-.24)-floor(0,.24))/.48)
    shadow.rotation.set(incline,0,Math.atan((floor(.24,0)-floor(-.24,0))/.48))
    time+=dt
    const stride=(mix(.8,1.52,Math.min(1,speed/2.25))+run*1.26)*(1-.31*abs(incline))
    const stance=mix(.54,.305,run)
    step=(step+dt*speed/stride)%1
    const rhythm=sin((step-stance*.5)*TAU)
    const breath=sin(2.4*time)
    const swing=motion*cos((step-stance*.5)*TAU)
    const bounce=motion*cos((step-stance*.5)*2*TAU)
    const weight=.034*swing+.011*sin(1.5*time)*(1-motion)
    // The pelvis settles over the loaded foot, then rises on toe-off.
    let hipY=mix(.983,.917+.016*run,motion)+bounce*(.028-.094*run)
    for(const leg of legs) {
      const progress=(step+(leg.side===1 ? .5 : 0))%1
      const arc=clamp((progress-stance)/(1-stance),0,1)
      const lift=sin(arc*PI)
      const reach=motion*stride*stance
      // Match the horizontal velocity on both sides of heel-strike.
      const freeFoot = -.5*cos(arc*PI)-sin(arc*TAU)*(1-stance)/(TAU*stance*(1+2.65*lift))
      const forward=progress<stance ? .5-progress/stance : freeFoot
      const right=leg.side*.108
      leg.forward=reach*forward+(1-motion)*leg.side*.052
      const slope=clamp(Math.atan((floor(right,leg.forward-.10)-floor(right,leg.forward+.16))/.26),-.57,.57)
      const crossSlope=Math.atan((floor(right+.09,leg.forward)-floor(right-.09,leg.forward))/.18)
      leg.roll=clamp(crossSlope,-.48,.48)*(1-motion*lift)
      leg.pitch=slope+motion*lift*(.77-1.2*arc)*(1+run*.83)
      const offset=ankleHeight/(cos(leg.roll)*cos(slope))
      leg.y=floor(right,leg.forward)+offset+motion*lift*(.18+.177*run)*(1.25-.56*arc)
      hipY=Math.min(hipY,leg.y+Math.sqrt((boneLength*1.993)**2-leg.forward**2-weight**2))
    }
    pelvis.position.set(weight,hipY,0)
    for(const leg of legs){
      const dy=hipY-leg.y
      const drop=Math.hypot(dy,weight)
      const bend=Math.acos(clamp(Math.hypot(drop,leg.forward)/(2*boneLength),.14,1))
      leg.hip.rotation.set(-Math.atan2(leg.forward,drop)-bend,0,Math.atan2(-weight,dy),'ZXY')
      leg.knee.rotation.x=2*bend
      // Cancel pelvis sway at the planted foot, then follow the ground normal.
      planted.setFromEuler(anklePose.set(leg.pitch,0,leg.roll,'XZY'))
      leg.heel.quaternion.copy(leg.hip.quaternion).multiply(leg.knee.quaternion).invert().multiply(planted)
      const sweep=leg.side*motion*rhythm
      leg.shoulder.rotation.set(.134+sweep*(.49+.274*run)+run*.255,0,leg.side*(.105+.048*motion+.021*breath))
      leg.elbow.rotation.x=-.283-.88*run-.21*motion+.11*sweep
    }
    body.rotation.set(.037+.037*motion+.17*run+.016*breath-.16*incline*motion,.127*motion*rhythm,-weight*.71-lean*.22)
    head.rotation.set(-.133-.116*run+.018*breath,.18*sin(.84*time)*(1-motion)-.085*motion*rhythm+lean*.6,-.019*sin(2*time))
    tail.rotation.set(.11+.32*motion+.34*run+.16*bounce,0,.07*sin(1.6*time)+.28*swing)
    bag.rotation.set(.08+.09*motion*rhythm,1.91,.15+.13*swing+.11*bounce,'YXZ')
  }
  update(0,0,0,()=>0)
  return {root, update, pelvis, body, head, tail, bag, legs, shadow}
}
