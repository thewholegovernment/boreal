import * as T from 'three'
import type {Trade} from './types'

type Point = [x:number,y:number,z:number]
type Ring = [y:number,width:number,depth:number,z?:number,x?:number,light?:number]
const tau=Math.PI*2

// Bone-local clothing, all cut into one indexed mesh. Each vertex belongs to
// one joint so hems, hard brims and the boot soles don't stretch with a bend.
export class Cut {
  private xyz:number[]=[]
  private colors:number[]=[]
  private skin:number[]=[]
  private index:number[]=[]
  private joint=0
  private dye=new T.Color()

  on(bone:number) { this.joint=bone; return this }

  private point(x:number,y:number,z:number,light:number) {
    this.xyz.push(x,y,z)
    this.colors.push(this.dye.r*light,this.dye.g*light,this.dye.b*light)
    this.skin.push(this.joint,0,0,0)
  }

  // Elliptical profiles like the woodsman's, wound from hem to neckline.
  loft(color:string,rings:Ring[],n=10,pleats=0) {
    this.dye.set(color)
    const first=this.xyz.length/3
    rings.forEach(([y,w,d,z=0,x=0,light=1],row)=>{
      for(let j=0;j<n;j++) {
        const a=j*tau/n
        const r=1+pleats*Math.sin(5*a+y*4)
        this.point(x+Math.sin(a)*w*r,y,z+Math.cos(a)*d*r,light*(3*r-2))
        if(row){
          const lo=first+(row-1)*n, u=lo+j,v=lo+(j+1)%n
          this.index.push(u,v,u+n,v,v+n,u+n)
        }
      }
    })
    const top=first+n*(rings.length-1)
    for(let j=1;j<n-1;j++) this.index.push(first,first+j+1,first+j,top,top+j,top+j+1)
    return this
  }

  // A straight stave or a narrow rail with a square section.
  bar(color:string,from:Point,to:Point,width:number,depth=width) {
    this.dye.set(color)
    const a=new T.Vector3(...from),b=new T.Vector3(...to),dir=b.clone().sub(a).normalize()
    const u=new T.Vector3(0,0,1)
    if(Math.abs(dir.z)>.99) u.set(0,1,0)
    u.cross(dir).normalize()
    const v=new T.Vector3().crossVectors(dir,u)
    const edge=[a.clone().addScaledVector(u,width/2),a.clone().addScaledVector(u,-width/2)]
    const corners=edge.flatMap(p=>[p.clone().addScaledVector(v,depth/2),p.clone().addScaledVector(v,-depth/2)])
    corners.push(...corners.map(p=>p.clone().add(b).sub(a)))
    for(const face of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]]) {
      const k=this.xyz.length/3
      for(const i of face) {const p=corners[i]; this.point(p.x,p.y,p.z,1)}
      this.index.push(k,k+1,k+2,k,k+2,k+3)
    }
    return this
  }

  geometry(skinned=false) {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    if(skinned){
      g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.skin,4))
      g.setAttribute('skinWeight',new T.Float32BufferAttribute(this.skin.map((_,i)=>i%4?0:1),4))
    }
    g.setIndex(this.index)
    g.computeVertexNormals()
    return g
  }
}

export const joints=['body','head','mantle','hem','rightThigh','rightBoot','rightFoot','rightArm','rightSleeve','leftThigh','leftBoot','leftFoot','leftArm','leftSleeve'] as const
export type Rig=Record<typeof joints[number],T.Bone>

const linen='#e9d8b3', leather='#563124', brass='#d9a05a', boots='#382526', trim='#805036'
const flesh=['#d7916f','#b8724e','#965837','#e4a87d','#bc7955','#e2a482']
const locks=['#36221e','#5a3827','#8c4829','#a59780','#2b2222','#926032','#493026']
// Profession governs the silhouette. Dye lots vary by household.
const coats:Record<Trade,[string,string]>={
  smith:['#5c5660','#744939'],sawyer:['#8b4535','#34625e'],porter:['#6e5131','#536653'],
  keeper:['#25625c','#783a42'],factor:['#314460','#703b38'],farmer:['#976032','#6f874e'],
  fisher:['#496878','#743b32'],tailor:['#724563','#305667'],carpenter:['#395b5f','#8a5d36'],
  potter:['#834838','#545d77'],cook:['#45716e','#754139'],woodcutter:['#7c3f2e','#475841'],
}

function portrait(c:Cut,trade:Trade,woman:boolean,i:number,skin:string,hair:string,wool:string) {
  const beard=!woman&&(trade==='smith'||trade==='woodcutter'||i%3!==0)
  const straw=trade==='farmer'&&i%4!==3||trade==='fisher'&&woman||trade==='tailor'&&i%5===0
  const cap=woman&&!straw&&trade!=='factor'
  c.on(1)
  c.loft(skin,[[-.024,.052,.077,.07,0,.6],[.006,.096,.12,.04],[.076,.134,.134,.03],[.16,.14,.137,.021],[.241,.119,.114]],12)
  c.loft(skin,[[.065,.022,.02,.164],[.086,.023,.033,.17],[.139,.012,.012,.154]],6)
  c.loft(beard?hair:'#874334',[[.029,.029,.009,.16],[.04,.039,.013,.159]],6)
  if(beard) c.loft(hair,[[-.052-i%3*.021,.045,.052,.107],[.004,.109,.118,.056],[.051,.129,.123,.046],[.063,.126,.105,.037]],12,.03)
  for(const s of [-1,1]){
    c.loft(skin,[[.046,.012,.015,.021,s*.132],[.083,.024,.031,.017,s*.135],[.123,.016,.024,.023,s*.129]],6)
    c.loft('#352322',[[.1,.012,.012,.152,s*.051],[.127,.013,.012,.15,s*.051]],6)
    c.bar(hair,[.029*s,.149,.16],[.083*s,.157,.139],.014,.013)
    c.loft(hair,[[beard?.018:.078,.014,.022,.083,.112*s],[.158,.033,.066,.079,.12*s],[.221,.052,.076,.062,.094*s]],7)
  }
  c.loft(hair,[[.027,.103,.081,-.076],[.101,.154,.109,-.051],[.192,.16,cap?.133:.167,.01],[.251,.144,cap?.126:.159,.018],[.29,.075,.081]],14,.034)
  if(woman||trade==='factor'){
    c.loft(hair,[[-.051,.049,.045,-.117],[.031,.098,.087,-.135],[.113,.082,.08,-.116]],10,.04)
  }
  if(straw) {
    c.loft('#bd9050',[[.177,.305,.297,0,0,.65],[.199,.303,.295],[.235,.174,.186],[.322,.141,.151],[.336,.096,.111]],16,.012)
    c.loft(leather,[[.217,.19,.199],[.25,.177,.179]],14)
  } else if(cap){
    // Gathered linen coif over a bun, or tied printed kerchief.
    const cloth=trade==='cook'||trade==='keeper'||i%3===0?linen:['#c67645','#aac5b6','#ad5342','#c4ae7f','#8a5861'][i%5]
    c.loft(cloth,[[.014,.087,.057,-.14],[.107,.171,.165,-.044],[.194,.178,.202,-.014],[.27,.171,.202,-.026],[.321,.117,.119,-.058],[.337,.044,.059,-.074]],16,.033)
    c.loft(cloth,[[.164,.176,.192,0,0,.78],[.189,.19,.208],[.212,.18,.193]],16,.039)
    c.loft(wool,[[-.068,.029,.025,-.18,.071],[.023,.05,.049,-.19],[.056,.043,.019,-.206]],6)
  } else if(trade==='factor'||trade==='keeper'||trade==='carpenter'){
    c.loft('#382c29',[[.18,.253,.236,0,0,.68],[.206,.264,.255],[.235,.17,.183],[.336,.146,.159],[.347,.13,.148]],14)
    c.loft(trade==='factor'?brass:trim,[[.226,.18,.19],[.254,.174,.184]],14)
  } else if(trade!=='smith'&&i%5!==0){
    c.loft(wool,[[.163,.168,.182],[.255,.168,.185],[.318,.111,.126,-.056,.03],[.343,.031,.049,-.123,.043]],12,.025)
    c.loft(wool,[[.156,.176,.197,0,0,.75],[.173,.18,.201],[.217,.177,.19]],12,.021)
  } else {
    for(let j=-2;j<=2;j++) c.loft(hair,[[.164,.021,.018,.162-.017*Math.abs(j),j*.045-.03],[.215,.051,.036,.151-.016*Math.abs(j),j*.045],[.27,.052,.058,.077,j*.042+.015]],6)
  }
}

export function costume(i:number,woman:boolean,trade:Trade) {
  const c=new Cut()
  const skin=flesh[(i*5+3)%flesh.length]
  const hair=locks[(i*3+1)%locks.length]
  const wool=coats[trade][(i+Math.floor(i/4))%2]
  const plain=trade==='smith'||trade==='cook'||trade==='porter'
  const sleeve=trade==='porter'&&i%3===2?'#9a7a57':plain||woman||trade==='sawyer'?i%2?'#e2c6a1':'#d8ceaf':wool
  const apron=trade==='smith'||trade==='cook'||trade==='keeper'||trade==='potter'||trade==='carpenter'
  const bib=trade==='cook'||trade==='keeper'?linen:trade==='smith'?'#482b23':'#9c6237'
  const scarf=trade==='smith'?'#874234':i%3===1?'#b98543':i%3===2?'#884033':linen
  const broad=trade==='smith'||trade==='porter'
  const width=broad?1.13:woman?.873+.037*(i%4):i%3===0?1.04:.98

  c.loft(plain?sleeve:wool,[[-.067,.226,.177,0,0,.65],[.008,.217,.157],[.156,.17,.126],[.245,.182,.133],[.377,.224,.165,.013],[.458,.245,.138],[.501,.185,.116],[.522,.113,.099]],16,.015)
  c.loft(skin,[[.478,.082,.08],[.621,.085,.085,.017]])
  c.loft(scarf,[[.385,.026,.014,.183],[.485,.112,.076,.076],[.522,.139,.119,.022],[.555,.123,.11,.015]],12,.025)
  c.loft(leather,[[.107,.2,.15],[.166,.181,.139]],12)
  c.bar(brass,[-.039,.137,.151],[.036,.137,.151],.044,.014)
  if(apron){
    c.loft(bib,[[.029,.157,.046,.131],[.15,.128,.04,.111],[.297,.106,.04,.136],[.412,.114,.045,.146]],10)
    for(const s of [-1,1]) c.bar(bib,[s*.089,.373,.159],[s*.134,.504,.063],.038,.03)
  } else {
    for(let j=0;j<3;j++) c.loft(brass,[[.204+j*.066,.013,.017,.143+j*.017],[.225+j*.066,.013,.017,.143+j*.017]],5)
  }
  portrait(c,trade,woman,i,skin,hair,wool)
  // Separate winter shoulder layer carried on the same skeleton.
  c.on(2).loft(i%2?'#51433b':'#48484a',[[.314,.346,.21,0,0,.69],[.357,.35,.216],[.456,.353,.198],[.514,.299,.192],[.548,.199,.157]],16,.033)
  c.loft(i%2?'#b5a080':'#96816d',[[.448,.239,.195],[.522,.246,.195],[.57,.156,.17]],16,.042)

  c.on(3)
  if(woman) {
    const skirt=i%2?wool:['#494c56','#8b4933','#4c6045','#883f37','#3e5553'][i%5]
    c.loft(skirt,[[-.682,.344,.346,0,0,.62],[-.641,.35,.351],[-.468,.32,.303],[-.146,.253,.219],[.013,.221,.173],[.117,.191,.139]],20,.047)
    c.loft(trade==='tailor'?scarf:trim,[[-.626,.352,.355],[-.605,.353,.355]],20,.038)
    if(apron) c.loft(bib,[[-.573,.21,.044,.297],[-.35,.19,.049,.246],[-.079,.174,.051,.182],[.087,.133,.04,.132]],12,.038)
  } else {
    c.loft('#474041',[[-.093,.192,.133],[-.031,.201,.138],[.042,.186,.122]])
    if(apron) c.loft(bib,[[-.343,.172,.037,.203],[-.141,.191,.048,.167],[.077,.148,.044,.13]],10,.02)
    else if(trade==='factor'||trade==='fisher') c.loft(wool,[[-.317,.263,.179,-.062],[-.278,.256,.181,-.058],[.047,.222,.157]],14,.025)
  }
  for(const side of [-1,1]){
    const slot=side<0?4:9
    if(!woman)c.on(slot).loft('#484445',[[-.478,.061,.085],[-.41,.089,.106],[-.316,.08,.102],[-.157,.105,.119],[.032,.097,.122]],8,.027)
    c.on(slot+1)
    // The skirt hides the stocking. End the boot below the swinging hem
    // instead of drawing the shin through the fabric on a high step.
    if(woman)c.loft(boots,[[-.47,.067,.08],[-.395,.078,.08],[-.296,.074,.089]],8)
    else c.loft(boots,[[-.47,.067,.08],[-.395,.078,.08],[-.343,.073,.08],[-.244,.087,.096],[-.094,.085,.093],[.03,.078,.095]],8)
      .loft(trim,[[-.185,.095,.107],[-.154,.098,.111],[-.117,.093,.102]],8)
    c.on(slot+2).loft('#402822',[[-.098,.088,.166,.057],[-.062,.09,.171,.061],[-.025,.09,.145,.054],[.024,.066,.08]],10)
    c.on(slot+3).loft(sleeve,[[-.347,.061,.072],[-.286,.076,.078],[-.218,.094,.089],[-.166,.083,.088],[-.028,.098,.102],[.039,.08,.079],[.066,.045,.046]],10,.039)
    c.on(slot+4).loft(skin,[[-.388,.031,.026],[-.347,.055,.057],[-.319,.055,.061],[-.268,.039,.043],[-.104,.062,.063],[.012,.049,.051]],8)
    c.loft(skin,[[-.356,.014,.022,.037,-side*.035],[-.323,.024,.02,.044,-side*.03],[-.304,.014,.013,.028,-side*.022]],6)
    c.loft(sleeve,[[-.131,.071,.075],[-.101,.083,.086],[-.084,.068,.075],[-.035,.081,.086],[.031,.063,.068]],10,.031)
    c.loft(leather,[[-.274,.044,.048],[-.223,.05,.055]],8)
  }
  const geometry=c.geometry(true)
  geometry.boundingSphere=new T.Sphere(new T.Vector3(0,.96,0),1.35)
  return {geometry,width}
}
