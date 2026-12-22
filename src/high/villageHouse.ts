import * as T from 'three'
import {Lot,parcel,wood,bark,ash,sawn,slate,iron,flax,rust,pine,sides,groundY,type Estate,type Point,type Porch} from './villageLot'

import {houses} from './villageRoads'

// Individual split shakes share a single face each over a dark continuous
// backing. Shadow lines along the exposed ends separate the courses.
function ridge(m:Lot,w:number,d:number,h:number,col:number,gable:boolean,publicRoom:boolean){
  const run=(gable?w:d)+.57,span=(gable?d:w)+.63,grade=gable?.646:.737
  const apex=h+grade*(run-.55)
  const pt=(u:number,y:number,v:number):Point=>gable?[u,y,v]:[v,y,u]
  const rowCount=Math.ceil(run/.392),columns=Math.ceil(span*2/.405)
  const stride=span*2/columns
  for(const s of sides){
    const slope=(u:number)=>apex-u*grade
    m.beam(pt(0,apex,0),pt(s*run,slope(run),0),span*2,.162,ash)
    for(let i=0;i<rowCount;i++){
      const start=i*run/rowCount,last=(i+1)*run/rowCount
      for(let j=0;j<columns;j++){
        const seam=-span+j*stride+.06*(i%2),end=last+.03+.104*m.r()
        const p=(u:number,v:number,raise:number)=>new T.Vector3(...pt(s*u,slope(u)+raise,v))
        const patch=publicRoom&&j>=3&&j<7&&i>=3&&i<=4
        const moss=i>rowCount*.63&&Math.sin(i*1.3+j*.631)+Math.cos(j*1.117-i*.813)+m.r()>1.805
        const color=new T.Color(patch?0xa27452:moss?0x615831:col)
        color.multiplyScalar(.72+.55*m.r())
        const a=p(start,seam,.117),b=p(end,seam,.199),c=p(end,seam+stride-.007,.203),e=p(start,seam+stride-.007,.117)
        if(gable===(s>0))m.face(a,e,c,b,color,true)
        else m.face(a,b,c,e,color,true)
      }
    }
    m.beam(pt(s*run,slope(run),-span),pt(s*run,slope(run),span),.204,.224,bark)
    const front=span-.52
    for(const k of sides){
      m.beam(pt(0,apex,s*(span-.036)),pt(run*k,slope(run),s*(span-.036)),.194,.21,publicRoom?sawn:bark)
      m.beam(pt(0,h,s*front),pt((run-.52)*k,h,s*front),.236,.199,bark)
      m.beam(pt(0,h,s*front),pt((run-.52)*.56*k,h+(apex-h)*.407,s*front),.147,.166,wood)
    }
    for(let u=.0;u<run-.53;u+=.299){
      const width=Math.min(.3,run-.53-u),x=s*(u+width*.5)
      m.beam(pt(x,h-.048,-.001),pt(x,slope(u+width)-.046,-.001),gable?width:2*front-.204,gable?2*front-.204:width,0x78462c,4,0,bark,0)
    }
  }
  m.beam(pt(0,apex+.132,-span-.125),pt(0,apex+.132,span+.125),.265,.21,bark)
}

function chimney(m:Lot,x:number,z:number,h:number,lit:boolean){
  m.box(x,h/2,z,.84,h,.77,0x584d44)
  for(let y=h-2.98;y<h-.15;y+=.27){
    m.box(x,y,z,.899+.08*m.r(),.246,.827+.065*m.r(),slate)
    m.box(x+(m.r()-.5)*.54,y,z+.426,.337,.254,.089,0x9b8975)
  }
  m.box(x,h,z,1.125,.201,1.057,0x776555)
  m.box(x,h+.108,z,.72,.041,.61,ash)
  if(lit)m.estate.chimneys.push([m.x+x,groundY+h,m.z+z,m.active])
}

function counter(m:Lot,x:number,z:number,w:number){
  m.block(x,z,w,.83)
  m.box(x,.431,z,w,.86,.79,wood)
  for(let u=-w*.5;u<w*.5-.18;u+=.26)m.box(x+u+.13,.41,z+.398,.245,.838,.058,bark)
  m.box(x,.906,z,w+.1,.127,.94,sawn)
  m.box(x,.099,z+.429,w,.162,.116,sawn)
}

function shelf(m:Lot,x:number,z:number,w:number,wares:boolean){
  m.block(x,z,w,.633)
  m.box(x,1.214,z-.227,w,2.462,.07,ash)
  for(const s of sides)m.box(x+s*w*.5,1.215,z,.187,2.542,.566,wood)
  for(let i=0;i<4;i++){
    const y=.22+i*.602
    m.box(x,y,z,w,.112,.561,sawn)
    for(let u=-w*.5+.32;u<w*.5-.19;u+=.34){
      if(m.r()<.15)continue
      if(wares&&(i%2===0||u>0)){
        for(let j=0;j<3;j++)m.box(x+u,y+.116+j*.102,z+.069,.292,.101,.41,[pine,rust,flax][(j+i)%3])
      }else{
        const bottle=m.r()>.6,c=bottle?0x465637:0xaf7447
        m.beam([x+u,y+.046,z],[x+u,y+.311,z],.232,.226,c,7)
        m.beam([x+u,y+.309,z],[x+u,y+(bottle?.44:.35),z],bottle?.102:.265,bottle?.09:.263,c,7)
      }
    }
  }
}

function furnish(m:Lot,pane:Lot,w:number,d:number,inn:boolean){
  const rows=Math.ceil(2*d/.313)
  for(let i=0;i<rows;i++)m.box(0,-.042,-d+(i+.5)*2*d/rows,w*2,.125,2*d/rows-.003,0x905936)
  // Wool runner and narrow contrasting woven borders, aligned with the door.
  m.box(0,.028,1.37,1.54,.009,3.43,inn?0x864334:pine)
  for(const s of sides)for(const u of [.59,.674])m.box(u*s,.035,1.37,.038,.008,3.41,flax)
  m.window(pane,.12,1.8,-d+.163)
  if(inn){
    // The two floor pallets use the same height and footprint as the
    // travelling blanket. Reuse the actual sleep pose without a height warp.
    for(const x of [-3.4,-1.92]){
      const z=-1.7
      m.box(x,.047,z,1.151,.056,2.331,0x66583a)
      m.box(x,.09,z+.264,1.112,.073,1.77,0x914938)
      m.box(x,.112,z-.766,.807,.159,.392,flax)
      for(const a of [-.367,-.242,.867,.973])m.box(x,.131,z+a,1.124,.009,.053,flax)
    }
    const x=m.x-3.4,z=m.z-1.7
    m.estate.sites.push({kind:'bed',id:'inn',x,z,stand:{x,z,yaw:0}})
    shelf(m,3,-d+.571,2.854,false)
    counter(m,3.19,-1.506,3.43)
    m.barrel(1.12,-3.1,0,.963)
    m.block(-2.84,2.011,2.51,.954)
    for(const s of sides){
      for(const k of sides)m.box(-2.84+s, .38,2.01+.31*k,.122,.76,.124,bark)
      m.beam([-2.84+s*.693,.81,2],[-2.84+s*.693,.865,2],.419,.419,flax,9)
    }
    m.box(-2.84,.765,2.01,2.49,.101,.94,sawn)
    m.box(-2.84,.973,2,.074,.297,.074,flax)
    pane.box(-2.84,1.175,2,.067,.119,.067,0xffde83)
    m.light(-2.84,1.17,2)
    // A low iron stove opposite the sleeping pallets. A split billet
    // resting on the tiled hearth, a kettle and a glint behind the grate.
    m.block(-4.57,1.49,.879,.892)
    m.box(-4.567,.042,1.51,1.088,.052,1.286,slate)
    m.box(-4.59,.544,1.519,.737,.946,.773,iron)
    m.box(-4.59,1.021,1.52,.847,.132,.854,ash)
    m.beam([-4.78,1.071,1.368],[-4.78,2.626,1.368],.208,.21,iron,8)
    m.beam([-4.78,2.52,1.368],[-5.148,2.52,1.368],.228,.214,iron,8)
    pane.box(-4.576,.511,1.919,.459,.387,.05,0xff7e21)
    for(const x of [-4.774,-4.632,-4.495,-4.354])m.box(x,.505,1.947,.054,.422,.041,iron)
    m.light(-4.568,.521,2.016)
    m.beam([-4.445,1.092,1.636],[-4.445,1.327,1.636],.34,.37,ash,8)
    m.beam([-4.445,1.327,1.636],[-4.445,1.362,1.636],.249,.249,slate,8)
    m.beam([-4.963,.159,2.141],[-4.537,.156,2.186],.161,.176,bark,6,0,sawn)
    for(let i=0;i<4;i++){
      const x=-4.184+i*.621
      m.box(x,1.659,-d+.221,.542,.121,.206,bark)
      m.box(x,1.665,-d+.338,.065,.127,.212,sawn)
      if(i%2===0)m.box(x,1.245,-d+.316,.393,.86,.202,i?pine:0x744031)
    }
    m.bench(-2.84,.833,'commons')
    m.bench(2.97,1.87,'settle')
    m.box(2.97,.764,1.624,1.436,.316,.104,wood)
  }else{
    shelf(m,2.64,-d+.532,3.43,true)
    shelf(m,-2.65,-d+.532,3.238,true)
    counter(m,1.57,-1.198,5.17)
    for(let i=0;i<3;i++)m.barrel(-4.12,-1.995+i*1.036,0,1.13-i*.08)
    for(let i=0;i<2;i++)for(let j=0;j<2;j++)m.crate(3.857-i*.974,1.797,j*.793,.888)
    for(let i=0;i<4;i++)m.box(2.899,1.026+i*.116,-1.298,.714,.11,.41,i%2?flax:pine)
    m.box(-.327,.998,-1.014,.467,.064,.376,ash)
    m.box(-.335,1.033,-1.014,.419,.032,.32,flax)
    for(const s of sides)m.beam([.4,1,-1.11],[.4+s*.49,1.511,-1.11],.06,.06,iron)
  }
  // Tall tallow candle and tankards.
  for(let i=0;i<3;i++)m.beam([1.871+.26*i,.96,-1.38],[1.871+.26*i,1.194,-1.38],.17,.17,slate,7)
  m.box(2.95,1.153,-1.37,.069,.39,.07,flax)
  pane.box(2.95,1.4,-1.37,.069,.12,.066,0xffdb74)
  m.light(2.95,1.4,-1.37)
}

export function* homes(scene:T.Scene,estate:Estate,porches:Porch[]=[]){
  for(const [kind,x,z,width,depth,h,tint,tiles,gable=false] of houses){
    const {m,pane,group,finish}=parcel(scene,estate,x,z)
    const inn=kind==='inn',walkIn=inn||kind==='store',shed=kind==='barn'||kind==='shed'||kind==='mill'
    const w=width/2,d=depth/2,gap=walkIn?1.157:shed?1.484:.683
    const leaf=kind==='house'?new Lot(estate,x,z):m
    const base=walkIn?new Lot(estate,x,z):m
    const boards=kind==='mill'||kind==='barn'
    for(const s of sides){
      const wall=s>0?m:base
      for(let i=0,n=Math.ceil(h/.255);i<n;i++){
        const y=(i+.5)*h/n,end=w+.22+m.r()*.12
        const side:Point=[s*w,y,.23+d+.08*m.r()]
        wall.beam([s*w,y,-side[2]],side,.281,h/n+.015,tint,4,0,sawn)
        if(s<0)wall.beam([-end,y,-d],[end,y,-d],.27,h/n+.02,tint,4,0,sawn)
        if(y>2.32){if(s>0)m.beam([-end,y,d],[end,y,d],.27,h/n+.026,tint)}
        else m.beam([s*gap,y,d],[s*end,y,d],.27,h/n+.023,tint,4,0,sawn)
      }
      if(boards)for(let a=gap+.25;a<w;a+=.366)m.box(s*a,h/2,d+.123,.344,h,.066,tint)
      m.box(s*gap,1.2,d+.072,.21,2.41,.377,bark)
      m.box(s*w,h*.5,d+.061,.203,h,.358,bark)
      if(!shed)m.window(pane,s*(w+gap)*.52,1.526,d+.163)
      if(!walkIn){
        leaf.box(s*gap*.5,1.13,d,gap,2.271,.28,kind==='smith'?ash:kind==='house'?pine:wood)
        for(const y of [.34,1.859])leaf.box(s*gap*.5,y,d+.151,gap-.027,.106,.065,bark)
        leaf.beam([s*(gap-.087),.35,d+.183],[s*.028,1.791,d+.17],.057,.082,bark)
      }
      if(walkIn){
        if(s<0)m.block(0,-d,width,.295)
        m.block(s*w,0,.323,depth)
        m.block((gap+w)*s*.5,d,w-gap,.34)
        m.block(s*1.95,d+.998,.199,.199)
        base.box((gap+w)*s*.5,.157,d,w-gap,.314,.313,bark)
        base.box(w*s,.157,0,.295,.314,depth,bark)
      }
    }
    if(!walkIn)m.block(0,0,width+.174,depth+.2)
    // Side-door brace, foundation stones and loft vents.
    const sideTint=kind==='mill'?0x664532:bark
    for(const s of sides){
      for(let j=0;j<4;j++){
        const u=(j+.5)*(w-gap)/4+gap
        m.rock(s*u,.062,d+.031,(w-gap)*.287,.337,.472,slate)
      }
      if(boards){
        m.beam([s*w,1.911,d+.184],[s*(gap+.114),h-.21,d+.184],.139,.19,bark)
        m.box(s*w,1.26,0,.211,2.411,.246,bark)
      }
      if(gable&&h>=2.7){
        const a=walkIn?1.55:.958
        m.box(s*a,h+.386,d+.187,.76,.666,.09,ash)
        for(let k=0;k<3;k++)m.box(s*a,h+.159+k*.187,d+.243,.72,.074,.087,0x966344)
      }
      for(let j=0;j<4;j++){
        m.box(w+.108,.61+j*.548,s*(d-.552),.138,.113,.558,sideTint)
      }
    }
    m.box(w+.131,.146,0,.164,.274,depth+.285,bark)
    if(kind==='mill'){
      m.box(w+.173,h*.579,0,.117,h*.834,.242,sideTint)
      for(const s of sides){
        m.beam([w+.172,h*.659,0],[w+.172,h-.122,d*s],.165,.189,bark)
        m.box(w+.157,2.458,s*1.568,.098,1.253,1.118,ash)
        for(let k=0;k<4;k++)m.box(w+.239,2.082+k*.247,s*1.568,.097,.096,1.076,sawn)
      }
    }
    m.box(0,2.39,d+.151,gap*2+.6,.206,.28,bark)
    m.box(0,.013,d+.259,2*gap+.21,.067,.901,sawn)
    ridge(m,w,d,h,tiles,gable,walkIn)
    if(!shed)chimney(m,-w+.763,-.95,h+(gable?2.172:3.581),walkIn||kind==='smith'||x===308||x===362)
    if(walkIn){
      if(inn)base.bench(-4.653,5.783,'porch')
      const inside=new Lot(estate,x,z),light=new Lot(estate,x,z)
      furnish(inside,light,w,d,inn)
      base.add(group)
      const floor=inside.add(group,false,'warm'),flame=light.add(group,true)
      // Warm from reflected lamplight. Avoid adding any scene-wide point lights.
      // Glaze the boards with warm pools around the candle and hearth.
      const mat=floor.material,prepare=mat.onBeforeCompile
      mat.customProgramCacheKey=()=> inn?'inn-candle':'store-candle'
      mat.onBeforeCompile=(shader,r)=>{
        prepare.call(mat,shader,r)
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 delta=woodSurface.xyz-vec3(2.95,1.41,-1.37);
          vec3 glow=vec3(1.,.43,.079)*(.315/(.46+dot(delta,delta)));
          ${inn?`
          vec3 table=woodSurface.xyz-vec3(-2.84,1.17,2.);
          vec3 stove=woodSurface.xyz-vec3(-4.57,.53,1.92);
          glow+=vec3(1.,.52,.18)*(.34/(.54+dot(table,table))+.19/(.55+dot(stove,stove)));`:''}
          outgoingLight+=glow*(.31+diffuseColor.rgb)+vec3(.032,.016,.006);
          #include <opaque_fragment>
        `)
      }
      for(const s of sides){
        m.lamp(pane,s*1.943,1.904,d+1.323)
        m.box(s*1.95,1.18,d+.998,.171,2.36,.177,bark)
        m.beam([s*1.95,1.759,d+.974],[s*1.231,2.265,d+.974],.123,.135,sawn)
      }
      m.beam([0,2.739,d+.131],[0,2.396,d+1.418],4.787,.167,bark)
      const trim=inn?rust:pine
      for(let i=0;i<12;i++)m.beam([-2.192+.398*i,2.814,d+.122],[-2.192+.398*i,2.503,d+1.495],.399,.122,trim)
      m.box(0,2.437,d+1.404,4.856,.147,.149,sawn)
      // Painted trade boards. A crescent over the inn, a strapped bale at the store.
      m.box(0,3.077,d+.35,1.572,.807,.284,trim)
      for(const s of sides)m.box(0,3.077+s*.388,d+.415,1.722,.083,.201,sawn)
      if(inn){
        for(let i=0;i<2;i++)m.beam([i*.142,3.077+i*.07,d+.494+i*.05],[i*.142,3.077+i*.07,d+.545+i*.05],.62,.62,i?trim:flax,12)
      }else{
        m.box(0,3.077,d+.535,.784,.432,.068,flax)
        for(const s of sides)m.box(s*.184,3.077,d+.587,.056,.445,.028,bark)
      }
      // The mercantile's low eave hides the wall from above, so repeat
      // its bale emblem on a trade board projecting over the step.
      if(!inn){
        for(const s of sides)m.box(s*.613,2.752,d+1.444,.082,.816,.078,bark)
        m.box(0,3.037,d+1.441,1.55,.688,.132,pine)
        m.box(0,3.037,d+1.537,.926,.458,.086,flax)
        for(const s of sides)m.box(s*.243,3.037,d+1.601,.067,.462,.039,bark)
      }
      finish()
      const outer=group.children.slice(3),insideLight=inside.active,outsideLight=m.active
      estate.rooms.push((u,v)=>{
        const dx=Math.abs(u-x),dz=v-z
        const enter=dx<w-.13&&dz>-d&&dz<d+.19||dx<gap&&dz>=d&&dz<d+1.386
        for(const obj of outer)obj.visible=!enter
        flame.visible=insideLight.value=enter
        outsideLight.value=!enter
        return enter
      })
    }else{
      if(!shed)m.stack(-w-.724,.196,4,1.861)
      if(x===308||kind==='smith'||kind==='mill')m.lamp(pane,1.814,1.827,d+.49)
      if(leaf!==m){
        // Drop the complete braced leaf onto its left hinge. The shadowed
        // recess is shallow. Players still use only the two public rooms.
        m.box(0,1.14,d-1.36,3.13,2.31,.114,0x241b15)
        const door=leaf.add(group)
        door.geometry.translate(gap,0,-d)
        door.position.set(-gap,0,d)
        finish()
        porches.push({x,z:z+d+.4,door,glass:estate.glass.at(-1)!,active:m.active})
      }else finish()
    }
    yield
  }
}
