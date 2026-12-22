import {gustGLSL} from './living/gust'
// Understory brushwork. The pieces have baked root-to-tip tones, so the mass
// of a plant stays legible even when its individual leaves are sub-pixel.
import * as T from 'three'
import type { Environment } from './environment'
import type { Tree } from './trees'
import { bundles } from './region'
import { ground, pathDistance, bank, slope, marsh, landmarks, shallowFord } from './land'

type Circle = {x:number, z:number, r:number}
type Point = [number, number, number]
const tau = Math.PI * 2
const tint = new Map<number, T.Color>()
const at = ([x,y,z]:Point, a:number, r:number, h:number):Point =>
  [x+r*Math.cos(a), y+h, z+r*Math.sin(a)]
const mix = (a:Point, b:Point, f:number):Point =>
  [a[0]+(b[0]-a[0])*f, a[1]+(b[1]-a[1])*f, a[2]+(b[2]-a[2])*f]
const up:Point = [0,1,0]
const sights = [...Object.values(landmarks),[-70,-8],[-81,20],[-50,-55],[-57,39]]

// Bucket both roots and blockers into the same 14 m cells as the brushwork.
// Padding includes any cell that a crown or an outcrop can reach.
class Grid<U extends {x:number,z:number}> {
  private cells = new Map<number,U[]>()
  add(item:U,pad:number) {
    for(let x=Math.floor((item.x-pad)/14); x<=Math.floor((item.x+pad)/14); x++)
      for(let z=Math.floor((item.z-pad)/14); z<=Math.floor((item.z+pad)/14); z++){
        const key=x*1024+z
        let group=this.cells.get(key)
        if(!group) this.cells.set(key,group=[])
        group.push(item)
      }
  }
  group(tx:number,tz:number){return this.cells.get(tx*1024+tz) ?? []}
  at(x:number,z:number){return this.group(Math.floor(x/14),Math.floor(z/14))}
}

// Only one extra four-byte attribute per vertex. The signed xyz channels
// encode the vector from the growing tip back to its stem or root. Round the
// shared pivot to sixteenths so even a folded petal collapses to one point.
const enum Growth { Wood, Blade, Rush, Fern, Bloom, Twig, Leaf, Fruit, Litter, Drift }
export class Brush {
  growth:number[]=[]
  mode = Growth.Wood
  pivot:Point=up
  plant(mode:Growth,p:Point){
    this.mode=mode
    this.pivot=[Math.round(p[0]*16)/16,Math.round(p[1]*16)/16,Math.round(p[2]*16)/16]
  }
  pos:number[] = []
  col:number[] = []
  nor:number[] = []
  wt:number[] = []
  idx:number[] = []
  // A brush belongs to one landscape tile. A variation in one tile doesn't
  // shuffle the flora elsewhere.
  constructor(private seed:number, readonly shade?:Shade, readonly heightAt=ground){}
  rand() {
    this.seed = (Math.imul(this.seed,1664525)+1013904223)>>>0
    return this.seed / 4294967296
  }
  point(p:Point, hex:number, value:number, bend = 0, n:Point = up) {
    let c = tint.get(hex)
    if (!c) { c = new T.Color(hex); tint.set(hex,c) }
    this.pos.push(p[0],p[1],p[2])
    this.col.push(Math.min(255,Math.round(255*c.r*value)), Math.min(255,Math.round(255*c.g*value)), Math.min(255,Math.round(255*c.b*value)))
    this.nor.push(n[0]*127,n[1]*127,n[2]*127)
    this.wt.push(Math.min(255,bend*255))
    if(this.mode===Growth.Wood)this.growth.push(0,0,0,0)
    else this.growth.push(Math.round((p[0]-this.pivot[0])*64),Math.round((p[1]-this.pivot[1])*64),
      Math.round((p[2]-this.pivot[2])*64),this.mode)
    return this.wt.length-1
  }
  // One tapered ribbon. Width vector lies in the ground plane.
  shoot(p:Point, q:Point, a:number, w:number, hex:number, value:number, bend:number, baseBend=0) {
    const l = this.point(at(p,a,-w,0),hex,.33*value,baseBend)
    const r = this.point(at(p,a, w,0),hex,.48*value,baseBend)
    const t = this.point(q,hex,value,bend)
    this.idx.push(l,r,t)
  }
  // A folded, lanceolate blade, used for marsh grass and broad leaves.
  leaf(p:Point, a:number, r:number, h:number, w:number, arc:number, hex:number, value:number, bend:number) {
    const m = at(p,a,r*.47,h*.55+arc)
    const root = this.point(p, hex,value*.42,bend*.25)
    const left = this.point(at(m,a-1.57,w,-w*.28), hex,value*.66,bend*.66)
    const mid = this.point(m,hex,value,bend*.66)
    const right = this.point(at(m,a+1.57,w,-w*.48),hex,value*.84,bend*.66)
    const tip = this.point(at(p,a,r,h),hex,value*1.24,bend)
    this.idx.push(root,left,mid, mid,left,tip, root,mid,right, right,tip,mid)
  }
  // Dabs of pigment for berries, petals and seed heads.
  dab(p:Point,a:number,r:number,h:number,hex:number,bend:number) {
    const l=this.point(at(p,a,-r,0),hex,.74,bend)
    const t=this.point(at(p,a+.3,r*.35,h),hex,1.24,bend)
    const b=this.point(at(p,a+1.57,r*.53,-h*.7),hex,.44,bend)
    const right=this.point(at(p,a,r,0),hex,1,bend)
    this.idx.push(l,t,b,b,t,right)
  }
  tuft(p:Point,s:number,wet:boolean,hex:number) {
    this.plant(wet?Growth.Rush:Growth.Blade,p)
    const bearing = tau*this.rand(), count = wet?11:7+this.rand()*6
    for (let i=0;i<count;i++) {
      const a=i*2.4+bearing+this.rand()*.6
      const foot=at(p,a,this.rand()*.13*s,-.035)
      const lean=(.065+this.rand()*.21)*s
      const h=(.22+this.rand()*.23)*s
      const v=.67+this.rand()*.53
      if (wet || i<2) this.leaf(foot,a,lean*1.5,h*.86,.045*s,.092*s,hex,v,h)
      else this.shoot(foot,at(foot,a,lean,h),a+1,.038*s,hex,v,h)
    }
    if (wet && this.rand() < .45) {
      const head=at(p,bearing,.11,s*.53)
      this.shoot(p,at(head,0,0,.08),bearing,.022,0x96894f,.85,s*.53)
      this.dab(head,bearing,.03,.14,0x8a5233,s*.53)
    }
    this.mode=Growth.Wood
  }
  fern(p:Point,s:number,shade=false) {
    this.plant(Growth.Fern,p)
    const offset = this.rand()*tau
    const hex = shade ? 0x637643 : this.rand()<.55 ? 0x80a443:0x689444
    for (let i=0;i<6;i++) {
      const a=offset+2.4*i+this.rand()*.7
      const length=s*(.68+this.rand()*.35)
      const lean=length*(.42+i*.057), rise=length*(.8-i*.077)
      const frond=(t:number)=>at(p,a,lean*t,rise*t+.23*length*Math.sin(t*3.12))
      const value=.95+this.rand()*.22-.049*i
      this.shoot(p,frond(.47),a+1.57,.023,hex,value,.19)
      this.shoot(frond(.45),frond(1),a+1.57,.033,hex,value,.5,.19)
      for(let j=0;j<7;j++){
        const t=.19+j*.11
        const base=frond(t)
        const span=(.16+.043*Math.sin(t*3)-t*t*.155)*length
        const root=this.point(base,hex,value*(t*.5+.23),t*.46)
        const next=this.point(frond(t+.118),hex,value*(t*.71+.36),t*.46+.08)
        for (const side of [-1,1]){
          const lobe=at(base,a+side*(1.16-t*.6),span,.062*length)
          this.idx.push(root,next,this.point(lobe,hex,value*(.68+.56*t),t*.5+.09))
        }
      }
      this.shoot(frond(.77),frond(1.05),a+1.57,.047*length,hex,value*1.2,.56,.36)
    }
    this.mode=Growth.Wood
  }
  shrub(p:Point,s:number,berries:boolean) {
    const tone = berries? 0x70873a : (this.rand()<.5 ? 0xa59942:0x61814a)
    const offset=this.rand()*tau
    for(let i=0;i<8;i++) {
      const a=i*2.4+offset
      const q=at(p,a,(.14+.038*i)*s,(.76-i*.037+this.rand()*.16)*s)
      this.plant(Growth.Twig,p)
      this.shoot(p,q,a+1.1,.037*s,0x785638,.78,.24)
      for(let j=0;j<6;j++){
        const k=j/6
        const stem=mix(p,q,.25+k*.78)
        this.plant(Growth.Leaf,stem)
        this.leaf(stem,a+((j%2)-.5)*2.6+this.rand()*.8,
          (.22+this.rand()*.11)*s,(.012+k*.08)*s,.103*s,.06*s,tone,.48+k*.7,.18+k*.18)
      }
      if(berries && i%2===0) for(let j=0;j<4;j++){
        this.plant(Growth.Fruit,q)
        this.dab(at(q,a+j*1.8,.054,.024+this.rand()*.039),a+j,.046,.05,0xd44825,.36)
      }
    }
    this.mode=Growth.Wood
  }
  flowers(p:Point,s:number,hex:number) {
    for(let i=0;i<6;i++){
      const a=2.4*i+this.rand()*.4
      const foot=at(p,a,i*.06,-.075)
      this.plant(Growth.Bloom,foot)
      const h=(.42+this.rand()*.31)*s
      const head=at(foot,a,.07,h)
      this.leaf(foot,a+.78,.22,.27,.053,.06,0x70873a,.9,.27)
      this.shoot(foot,at(head,0,0,.1),a+.45,.025,0x849145,.68,h)
      if(hex===0xb68cd0) {
        for(let k=0;k<5;k++)this.dab(at(head,a,k*.014,k*.048),a+k*2.4,.077-k*.008,.06,k===4?0xeab7de:hex,h)
      } else {
        for(let k=0;k<5;k++) {
          const b=a+k*1.257
          this.shoot(at(head,b,.074,.018+this.rand()*.023),head,b+1.57,.032,hex,1,h,h)
        }
        this.dab(at(head,0,0,.008),a,.03,.025,0xf4ac33,h)
      }
    }
    this.mode=Growth.Wood
  }
  // Bent sedge in wet soil, with dark velvet seed heads above the blades.
  rush(p:Point,s:number) {
    this.plant(Growth.Rush,p)
    const base=this.rand()*tau
    for(let j=0;j<12;j++){
      const a=base+2.4*j+this.rand()*.4
      const foot=at(p,a,.11*this.rand(),-.04)
      const h=(.34+this.rand()*.49)*s
      this.leaf(foot,a,(.27+this.rand()*.19)*s,h,.038*s,.17*s,j%4?0x797d42:0xa49652,.85,h)
    }
    for(let i=0;i<2;i++){
      const h=(.79+this.rand()*.28)*s,a=base+i*2.4
      const q=at(p,a,.21,h)
      this.shoot(p,q,a+.8,.024,0x8d814a,1,h)
      const lo=at(q,a,-.036,-.16)
      for(let j=0;j<2;j++) {
        const k=a+j*1.57
        this.shoot(lo,q,k,.046,0x663e21,1,h,h)
        this.shoot(q,lo,k,.038,0x925f39,1,h,h)
      }
    }
    this.mode=Growth.Wood
  }
  litter(x:number,z:number,a:number,length:number,hex:number,value:number,fresh=false){
    const p:Point=[x,this.heightAt(x,z)+.024,z]
    this.plant(fresh?Growth.Drift:Growth.Litter,p)
    this.leaf(p,a,length,.012,length*.24,.026,hex,value,0)
    this.mode=Growth.Wood
  }
  mesh(scene:T.Scene,mat:T.Material,depth?:T.MeshDepthMaterial) {
    if(!this.idx.length) return
    const g=new T.BufferGeometry()
    g.setIndex(this.idx)
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('normal',new T.Int8BufferAttribute(this.nor,3,true))
    g.setAttribute('color',new T.Uint8BufferAttribute(this.col,3,true))
    g.setAttribute('bend',new T.Uint8BufferAttribute(this.wt,1,true))
    g.setAttribute('growthData',new T.Int8BufferAttribute(this.growth,4))
    const obj=new T.Mesh(g,mat)
    obj.receiveShadow=true
    obj.castShadow=!!depth
    if(depth)obj.customDepthMaterial=depth
    g.computeBoundingSphere()
    scene.add(obj)
    return obj
  }
}

function paintGrove(b:Brush,x:number,z:number,scale:number,plant:'shrub'|'berry'|'fern'|'grass'|'reed'|'iris'|'gold'|'daisy'){
  b.shade?.(x,z,(plant==='shrub'||plant==='berry'?.81:plant==='grass'?.245:.5)*scale)
  const p:Point=[x,ground(x,z)-.045,z]
  if(plant==='shrub'||plant==='berry') {
    b.shrub(p,scale,plant==='berry')
    b.plant(Growth.Fern,p)
    // A tangle of young shoots at the edge of an established plant.
    for(let i=0;i<6;i++){
      const a=x+z+2.4*i
      b.leaf(p,a,.53*scale,.16*scale,.067*scale,.15*scale,0x739144,.78,.26)
    }
    b.mode=Growth.Wood
  }
  else if(plant==='fern') b.fern(p,scale)
  else if(plant==='grass'||plant==='reed') {
    const wet=plant==='reed'
    const hex = wet ? 0x92a451 : Math.sin(x*.75+z*.39)+Math.cos(z*.52)<-.2 ? 0xb9ac50:0x8e9c44
    b.tuft(p,scale,wet,hex)
  } else b.flowers(p,scale,plant==='iris'?0xb68cd0:plant==='gold'?0xffbe2e:0xfff3bc)
}

function protectedArea(x:number,z:number){
  if((z< -44 || z>27) && shallowFord(x,z))return true
  return bundles.some(([bx,bz])=>(x-bx)**2+(z-bz)**2<1.24) || (x>-8.6 && x<.45 && z> -8.1 && z<.3) ||
    x*x+(z-1)**2<4 || (x-3)**2+(z-1.7)**2<2.56 || (x-3)**2+(z-3.3)**2<1.91
}

// Compose gestures in irregular groups, thinning growth in dark interiors.
// Detail on the verge follows the same distance field as the worn path.
function patches(b:Brush,fine:Brush,tileX:number,tileZ:number,trees:Tree[]) {
  // Less undergrowth far into the screen-edge buffer.
  const frontier=tileX< -3 || tileX>3 || tileZ< -3 || tileZ>2
  if(frontier) return hinterland(b,fine,tileX,tileZ,trees)
  for(let i=0;i<73;i++){
    const x=(tileX+b.rand())*14, z=(tileZ+b.rand())*14
    const shore=bank(x,z)
    if(shore<-.1 || protectedArea(x,z))continue
    const edge=pathDistance(x,z)
    if(edge<-.18 || slope(x,z)>.69)continue
    const wooded=trees.some(t=>(t.x-x)**2+(t.z-z)**2<6.25)
    const value=b.rand()
    const wet=shore<.85 || marsh(x,z)>.36
    const nearTrail=edge<.42
    const planted=wet?'reed':nearTrail?'grass':
      wooded?(value<.39?'fern':value<.5?'berry':value<.58?'shrub':'grass'):
        value<.09?'shrub':value<.15?'berry':value<(x*x+z*z<121?.23:.17)? (value<.157?'iris':value<.164?'gold':'daisy'):'grass'
    if(planted==='grass' && !wooded && Math.sin(x*1.21+z*.38)+Math.cos(z*1.1)<-.4)continue
    const count=planted==='shrub'||planted==='berry'?1:planted==='grass'||wet?4:2
    for(let j=0;j<count;j++){
      const a=b.rand()*tau,d=j===0?0:b.rand()*.86
      const px=x+Math.sin(a)*d,pz=z+Math.cos(a)*d
      if(j && (bank(px,pz)<-.12 || protectedArea(px,pz) || pathDistance(px,pz)<-.08))continue
      const s=(.72+b.rand()*.51)*(nearTrail?.73:wet?1.54:1)
      paintGrove(j===0?b:fine,px,pz,s,planted)
    }
  }
  for(const tree of trees){
    if(Math.floor(tree.x/14)!==tileX || Math.floor(tree.z/14)!==tileZ)continue
    const a=b.rand()*tau
    for(let j=0;j<9;j++){
      const angle=a+b.rand()*2-1
      const d=.47+b.rand()*1.86
      const x=tree.x+Math.cos(angle)*d,z=tree.z+Math.sin(angle)*d
      if(bank(x,z)<0 || protectedArea(x,z))continue
      if(j===0 && pathDistance(x,z)>.45 && slope(x,z)<.56) paintGrove(b,x,z,.68+b.rand()*.4,'fern')
      else if(j===2 && pathDistance(x,z)>.35) {
        // A broken twig lies flat and dark, distinct from pale split wood.
        const y=ground(x,z)
        const end=at([x,y,z],a,.58,0)
        end[1]=ground(end[0],end[2])+.021
        if(Math.abs(end[1]-y)<.11) {
          fine.leaf([x,y+.017,z],a,.58,end[1]-y,.034,.024,0x5a412d,.82,0)
          const fork=mix([x,y+.02,z],end,.52)
          fine.leaf(fork,a+.84,.28,0,.024,.022,0x694a2e,.72,0)
        }
      }
      else fine.litter(x,z,a+b.rand()*4,.14+b.rand()*.12,
        [0xa66627,0xbe8136,0xc19a41,0x82522d][j%4],.73+b.rand()*.28)
    }
  }
}

// Open stands have intermittent bands of dry grass; in old growth, litter
// fills the spaces between low banks of shade ferns. The central meadow
// stays broad and quiet. Marsh reeds gather in lines around the pools.
function hinterland(b:Brush,fine:Brush,tx:number,tz:number,trees:Tree[]){
  const ox=14*tx+7,oz=14*tz+7
  const wetland=(ox+57)**2+(oz-39)**2<28**2
  const periphery=Math.max(Math.abs(ox),Math.abs(oz))>99
  const west=ox< -35 && ox> -100 && oz> -78 && oz<65
  const count=periphery?8:wetland?57:west?39:18
  for(let i=0;i<count;i++){
    const x=(tx+b.rand())*14,z=(tz+b.rand())*14
    const bankDist=bank(x,z), wet=marsh(x,z)
    if(bankDist<-.12 || protectedArea(x,z) || pathDistance(x,z)<.12 || slope(x,z)>.64) continue
    const patch=Math.sin(x*.95+z*.68)+Math.cos(z*1.22-x*.31)
    if(wet>.28 || bankDist<.58){
      if(patch<-.55 || wet>.92 && patch<.65)continue
      const scale=.78+b.rand()*.49
      b.rush([x,ground(x,z)-.034,z],scale)
      b.shade?.(x,z,.43)
      for(let j=0;j<3;j++){
        const px=x+.41*j,pz=z+(b.rand()-.5)*.7
        if(bank(px,pz)>-.08 && !shallowFord(px,pz) && pathDistance(px,pz)>.15)
          fine.tuft([px,ground(px,pz)-.05,pz],scale,true,0x818142)
      }
      continue
    }
    const old=(x+70)**2+(z+8)**2<23**2
    const glade=(x+81)**2+(z-20)**2<13**2
    if(patch<(old?-.05:-.46))continue
    const p:Point=[x,ground(x,z)-.05,z]
    if(!glade && b.rand()<(old?.51:.13)) {
      b.fern(p,.61+b.rand()*.62,true)
      b.shade?.(x,z,.44)
    } else {
      const h=.75+b.rand()*.63
      const color=old?0x74733d:glade?0xb29d56:patch>1?0xa09158:0x898547
      b.tuft(p,h,false,color)
      for(let j=0;j<2;j++){
        const a=at(p,2.4*j+b.rand(),.54*b.rand(),0)
        a[1]=ground(a[0],a[2])-.05
        fine.tuft(a,h*.77,false,color)
      }
    }
  }
  if(periphery)return
  for(const t of trees){
    if(Math.floor(t.x/14)!==tx || Math.floor(t.z/14)!==tz)continue
    const leafFall=(t.x+50)**2+(t.z+55)**2<21**2
    const a=b.rand()*tau
    for(let j=0;j<(leafFall?12:4);j++){
      const [x,,z]=at([t.x,t.y,t.z],a+b.rand()*1.9,.4+b.rand()*1.74,0)
      if(bank(x,z)<0)continue
      fine.litter(x,z,a+b.rand()*4,.16+b.rand()*.13,
        leafFall?(j%3?0xac7739:0xc69855):0x775537,.84)
    }
  }
}

// Broad leaves collect in overlapping drifts around deciduous trees. Keep
// the seasonal layer in existing tile batches and avoid blocking the path.
function leafDrifts(b:Brush,tx:number,tz:number,trees:Tree[]){
  for(const t of trees){
    if((t.kind!=='aspen' && t.kind!=='birch') || Math.floor(t.x/14)!==tx || Math.floor(t.z/14)!==tz)continue
    const origin:Point=[t.x,t.y,t.z]
    const tone=t.kind==='birch'?0xd69939:0xb56027
    for(let i=0;i<2;i++){
      const patch=at(origin,t.seed+2.4*i,.76+b.rand()*1.32,0)
      for(let j=0;j<7;j++){
        const [x,,z]=at(patch,2.4*j,b.rand()*.86,0)
        if(bank(x,z)<0 || protectedArea(x,z) || pathDistance(x,z)<-.31)continue
        b.litter(x,z,b.rand()*tau,.178+b.rand()*.147,j%4?tone:0x85502c,.82+b.rand()*.4,true)
      }
    }
  }
}

// Hand-set color accents at the threshold of the clearing.
function border(b:Brush) {
  for (const [kind,x,z,n] of [
    ['iris',16.21,25.65,3],['gold',12.3,28.99,4],['shrub',17.2,28.82,2],
    ['reed',13.1,-4.2,4],['reed',19,-3.5,4],['reed',12.8,2.2,4],
    ['iris',22.75,-3.9,2],['daisy',22.85,2.36,3],['gold',37.23,7.1,3],
    ['fern',-7.1,.4,3],['berry',-8.8,-1.7,2],['fern',-9,.1,3],
    ['iris',-4.7,3.4,4],['shrub',-4.4,4.2,2],['daisy',-3.5,3.2,3],
    ['fern',1.3,-2.3,3],['gold',1.7,-1.6,3],['berry',3.2,-3.4,2],
    ['iris',5.5,1.8,3],['shrub',6.7,3.3,3],['daisy',5.6,2.8,4],
    ['fern',-1.5,4.3,3],['gold',-1.9,3.9,2]
  ] as const){
    for(let i=0;i<n;i++){
      const a=i*2.4,d=Math.sqrt(i)*.54
      const px=x+d*Math.cos(a),pz=z+d*Math.sin(a)
      if(pathDistance(px,pz)>.12 && bank(px,pz)>-.13 && !protectedArea(px,pz)) paintGrove(b,px,pz,.85+b.rand()*.39,kind)
    }
  }
}

export function flora(scene:T.Scene,trees:Tree[],obstacles:Circle[],shade?:Shade,stones:Stone[]=[]){
  return undergrowth(scene,trees,(mat,depth,detail)=>{
    const roots=new Grid<Tree>()
    for(const t of trees)roots.add(t,3)
    for(let tx=-8;tx<8;tx++)for(let tz=-8;tz<8;tz++){
      const tileTrees=roots.group(tx,tz)
      const seed=42139+tx*1019+tz*3701
      const b=new Brush(seed,shade), f=new Brush(seed+460)
      patches(b,f,tx,tz,tileTrees)
      leafDrifts(b,tx,tz,tileTrees)
      b.mesh(scene,mat)
      const mesh=f.mesh(scene,mat)
      if(mesh) detail.push(mesh)
    }
    const edge=new Brush(1930,shade)
    border(edge)
    edge.mesh(scene,mat,depth)
    const bark=deadfall(roots,stones,obstacles,shade)
    for(const b of bark.values()) b.mesh(scene,mat,depth)
  })
}

// A region authors the placement of each brush stroke. Leaf emergence,
// understorey motion, shadow silhouettes and the Low detail pass stay shared.
export function undergrowth(scene:T.Scene,trees:Tree[],
  paint:(mat:T.MeshLambertMaterial,depth:T.MeshDepthMaterial,detail:T.Mesh[])=>void){
  const uniforms={
    // canopy, fresh growth, senescence, winter
    growthSeason:{value:new T.Vector4(1,0,0,0)},
    // snow, rain, accumulated leaf litter, airborne leaves
    floorState:{value:new T.Vector4(0,0,0,0)},
    // XZ drift, strength, real time
    airMotion:{value:new T.Vector4(0,0,0,0)}
  }
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
  // The shadow and colour passes share the same roots and deformation.
  mat.onBeforeCompile=depth.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms)
    shader.vertexShader=`
      ${gustGLSL}
      uniform vec4 growthSeason, floorState, airMotion;
      attribute float bend;
      attribute vec4 growthData;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float habit=growthData.w;
      float green=growthSeason.x;
      float buds=growthSeason.y;
      float ochre=growthSeason.z;
      float snow=floorState.x;
      float live=clamp(green+.23*buds,0.,1.);
      float scale=1.;
      if(habit==${Growth.Blade}.)scale=(.35+.65*live)*(1.-.71*snow);
      if(habit==${Growth.Rush}.)scale=(.7+.3*live)*(1.-.28*snow);
      if(habit==${Growth.Fern}.)scale=live*(1.-.52*ochre)*(1.-.9*snow);
      if(habit==${Growth.Bloom}.)scale=live*(1.-smoothstep(.02,.53,ochre))*(1.-snow);
      if(habit==${Growth.Leaf}.)scale=green*(1.-.35*ochre);
      if(habit==${Growth.Fruit}.)scale=green*(1.-buds)*(1.-ochre);
      if(habit==${Growth.Litter}.)scale=(.63+.37*floorState.z)*(1.-smoothstep(.05,.66,snow));
      if(habit==${Growth.Drift}.)scale=floorState.z*(1.-smoothstep(.04,.57,snow));
      vec3 root=floor((position-growthData.xyz/64.)*16.+.5)/16.;
      transformed=mix(root,position,scale);
      float phase=airMotion.w*1.78-dot(position.xz,airMotion.xy)*1.53+.63*position.z;
      float gust=.12+.085*sin(phase)+.036*sin(phase*2.17+position.x*.66);
      transformed.xz+=airMotion.xy*gust*bend*scale*pressure(root.xz,airMotion.xy,airMotion.w);
      transformed.y-=airMotion.z*airMotion.z*.04*bend*scale;
      float cover=0.;
      if(habit==${Growth.Wood}.){
        float fleck=.075*sin(position.x*4.3+position.z*7.1);
        cover=smoothstep(.21,.83,snow+fleck)*smoothstep(.95-.69*snow,1.,normal.y);
        transformed.y+=.068*cover;
      }
      #ifdef LAMBERT
        vec3 pigment=vColor.rgb;
        float value=dot(pigment,vec3(.26,.65,.09));
        if(habit==${Growth.Blade}. || habit==${Growth.Rush}. || habit==${Growth.Fern}. || habit==${Growth.Leaf}.){
          pigment*=vec3(.85,1.02,.93);
          pigment=mix(pigment,value*vec3(1.03,1.35,.38),buds*.81);
          vec3 dry=habit==${Growth.Leaf}. ? vec3(1.69,.47,.12) : vec3(1.31,.83,.31);
          pigment=mix(pigment,value*dry,ochre);
          pigment=mix(pigment,value*vec3(.95,.73,.48),growthSeason.w);
          cover=snow*smoothstep(.29,.93,bend)*.55;
        }
        if(habit==${Growth.Twig}.)cover=snow*bend;
        pigment*=1.-floorState.y*.28;
        vColor.rgb=mix(pigment,vec3(.76,.84,.91)*(.8+.2*normal.y),cover);
      #endif
    `)
    // Folded leaves have painted normals, preserving color on both sides.
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      normal *= faceDirection;
    `)
  }
  const detail:T.Mesh[]=[]
  paint(mat,depth,detail)
  if(trees.length)leaves(scene,trees,uniforms)
  let reduced=false
  return (seconds:number,quality:'high'|'balanced'|'low',e:Environment)=>{
    const late=e.day+e.hour/24
    // Ground litter persists after the last leaves fall, then fades before
    // the year wraps. Airborne leaves peak earlier and stop at bare crowns.
    const carpet=late<200?0:Math.max(e.leafFall,Math.min(1,(late-287)/24))*Math.min(1,(366-late)/25)
    const airborne=e.leaves*Math.min(1,.07+e.leafFall*1.94)*(1-e.spring)
    uniforms.growthSeason.value.set(e.leaves,e.spring,e.autumn,e.winter)
    uniforms.floorState.value.set(e.snow,e.wetness,carpet,airborne)
    uniforms.airMotion.value.set(e.windX,e.windZ,e.wind,seconds)
    if(reduced===(quality==='low'))return
    reduced=quality==='low'
    for(const m of detail)m.visible=!reduced
  }
}

type Shade = (x:number,z:number,r:number)=>void
type Stone = {x:number,z:number,rx:number,rz:number}

// Trace broken pine trunks around the forest floor. The cut ends use a dark
// core, pale sapwood and a jagged bark rim; the upper surface grows moss.
export function timber(b:Brush,p:Point,q:Point,r:number,bearing:number,stump=false) {
  const segments = 13, ridges:number[][] = []
  const circle=(core:Point,turn:number,l:number)=>{
    const a=turn/segments*tau
    if(stump)return at(core,a,l,0)
    return at(core,bearing+1.57,l*Math.cos(a),l*Math.sin(a))
  }
  const diam=Array.from({length:segments},()=>.89+b.rand()*.2)
  const fractions=stump?[0,.35,.88,1]:[0,.09,.39,.6,.8,.95,1]
  const end=fractions.length-1
  for(let k=0;k<=end;k++) {
    const rim:number[]=[]
    for(let i=0;i<segments;i++){
      const t=fractions[k]+(b.rand()-.5)*(stump?(k===end?.61:.24):.035)
      const n=circle([0,0,0],i,1)
      const size=r*diam[i]*(stump?(k===0?(i%2?1.36:2.3):1-k*.059):1-t*.25)
      const bark=circle(mix(p,q,t),i,size)
      const moss=stump?k===1&&b.rand()<.4:n[1]>.44 && k<end && b.rand()<.69
      const color=moss?0x7f8739: i%3===2?0x563723:0x714a30
      rim.push(b.point(bark,color,(.6+b.rand()*.42)*(k===0&&stump?.43:1),0,n))
    }
    ridges.push(rim)
    if(k)for(let i=0;i<segments;i++){
      const j=(i+1)%segments
      b.idx.push(ridges[k-1][i],ridges[k-1][j],rim[i], rim[i],ridges[k-1][j],rim[j])
    }
  }
  for(const side of stump?[end]:[0,end]){
    const ring=ridges[side],center=side===0?p:q
    const axis:Point=stump?up:at([0,0,0],bearing,side===0?-1:1,0)
    const heart=b.point(stump?at(center,0,0,-.21):center,stump?0x281a15:0x563621,.85,0,axis)
    const inner=ring.map(v=>b.point(mix(center,[b.pos[v*3],b.pos[v*3+1],b.pos[v*3+2]],.77),0xb38356,.88+b.rand()*.16,0,axis))
    for(let i=0;i<segments;i++){
      const j=(i+1)%segments
      b.idx.push(heart,inner[i],inner[j],inner[i],ring[i],ring[j],inner[i],ring[j],inner[j])
    }
  }
}

// A single cream-edged fruiting body with an ochre centre, built from
// concentric scalloped arcs rather than a detached mushroom cap.
function conk(b:Brush,p:Point,a:number,r:number) {
  const center=b.point(p,0x673619,.72)
  let inner=0,outer=0
  for(let j=0;j<=8;j++){
    const theta=a+(j-4)*.34
    const d=r*(.73+Math.sin(j*.39)*.23+b.rand()*.13)
    const u=b.point(at(p,theta,d*.8,.035),0xae5e29,.91)
    const v=b.point(at(p,theta,d,.019),0xeac788,1)
    if(j)b.idx.push(center,inner,u,inner,outer,u,outer,v,u)
    inner=u;outer=v
  }
}

export function nurseLog(b:Brush,p:Point,q:Point,r:number,a:number) {
  for(const f of [.29,.53,.84]){
    const run=at(mix(p,q,f),a,0,r*(.81-f*.25))
    b.fern(run,.4+b.rand()*.44,true)
  }
  for(let i=0;i<4;i++){
    const scale=r*(.32+b.rand()*.31)
    const c=at(mix(p,q,.17+i*.088),a+1.57,r*.8,r*(.21+Math.sin(i)*.17))
    conk(b,c,a+1.57,scale)
  }
  for(const sign of [-1,1]){
    const t=sign<0?.36:.8,dir=a+sign*1.09
    const fork=mix(p,q,t)
    const broken=at(fork,dir,.83,0)
    broken[1]=b.heightAt(broken[0],broken[2])+.071
    timber(b,fork,broken,.084,dir)
    const kink=mix(fork,broken,.69)
    timber(b,kink,at(kink,dir+.79,.29,.18),.054,dir+.79)
  }
}

function deadfall(roots:Grid<Tree>,stones:Stone[],obstacles:Circle[],shade?:Shade){
  const outcrops=new Grid<Stone>(), blockers=new Grid<Circle>(), batches=new Map<number,Brush>()
  for(const t of stones)outcrops.add(t,Math.max(t.rx,t.rz)+.5)
  for(const t of obstacles)blockers.add(t,t.r+.53)
  // Anchor, compass bearing in radians, length. Short entries denote stumps.
  const plan=[
    [-8.8,-1,0,0],[-5,5.8,-.09,3.36],
    [-16,-8,2,3.8],[-21,-8,-1.48,4.5],[-21,-15,-.75,0],[-15,-14,.5,3.3],
    [-10,-16,.09,3.3],[1,-17,.2,0],[-25,13,0,3.3],[-26,4.5,2.5,3.2],[-29,-1,.2,0],
    [-12,14,0,0],[-7,11,.45,3.8],[9,-4,0,0],
    [22,1,1,3.1],[23,-8,-1.5,4.1],[28,-10,.3,0],[30,1,-.17,3.8],
    [38,6,.4,4.5],[35,13,.3,0],[40,17,-.2,3.4],[35,21,-.9,0],[22,30,.18,4.2],
    // Broken trunks and nurse logs along the old-growth margins.
    [-38,-4,-.63,3.7],[-47,-14,1.6,0],[-51,-6,.16,4.8],[-57,1,-.43,3.9],
    [-66,-4,-2.48,4.8],[-72,-13,1.43,4.4],[-74,-7,.31,0],[-77,-3,.63,4.9],
    [-61,-23,-.47,4.2],[-87,-16,-1,0],[-86,-6,2.12,3.8],[-73,7,.2,4.1],
    [-87,15,.08,0],[-71,25,-.71,3.9],[-63,31,-.46,0],[-42,45,1.71,3.6],
    [-43,-46,-.65,3.7],[-53,-59,1.31,4.1],[-64,-51,.54,0],[-69,-45,-1.88,4.7],
    [-36,-68,.58,3.5],[-23,-63,-1.34,0],[-25,42,1.32,4.6],
  ]
  for(const [ax,az,angle,size] of plan) {
    const old=ax< -34
    const radius=old ? (size?.42:.48) : (size?.29:.36)
    for(let attempt=0;attempt<(old?42:14);attempt++){
      const a=angle+(old && attempt>10?Math.sin(attempt*2.1)*.71:0)
      const length=old&&attempt>26?size*.68:size
      const steps=Math.max(1,Math.ceil(length/.43))
      const p:Point=at([ax,0,az],attempt*2.4,Math.sqrt(attempt)*.52,0)
      p[1]=ground(p[0],p[2])+(length?radius*.61:-.23)
      const q=at(p,a,length,0)
      q[1]=length?ground(q[0],q[2])+radius*.54:p[1]+.84
      const bounds:Circle[]=[]
      for(let k=0;k<=(length?steps:0);k++) {
        const [x,y,z]=mix(p,q,k/steps)
        if(protectedArea(x,z)||pathDistance(x,z)<.84||bank(x,z)<.83||slope(x,z)>.6||
          sights.some(([sx,sz])=>(sx-x)**2+(sz-z)**2<(1.8+radius)**2)||
          (length && Math.abs(y-ground(x,z)-radius*.59)>.135)||
          roots.at(x,z).some(t=>(t.x-x)**2+(t.z-z)**2<.76)||
          outcrops.at(x,z).some(t=>((t.x-x)/(t.rx+.41))**2+((t.z-z)/(t.rz+.41))**2<1)||
          blockers.at(x,z).some(t=>(t.x-x)**2+(t.z-z)**2<(t.r+.53)**2))break
        bounds.push({x,z,r:radius})
      }
      if(bounds.length!==(length?steps+1:1))continue
      const id=Math.floor(ax/28)*1024+Math.floor(az/28)
      let b=batches.get(id)
      if(!b)batches.set(id,b=new Brush(3385+id))
      for(const t of bounds)blockers.add(t,t.r+.53)
      obstacles.push(...bounds)
      for(const {x,z} of bounds)shade?.(x,z,length?.55:.9)
      timber(b,p,q,radius,a,!length)
      if(!length && old) {
        for(let j=0;j<3;j++)conk(b,at(q,a+j*.4,radius*.72,-.14-j*.103),a+j*.4,.21-j*.026)
        b.fern(at(p,a,.38,.18),.62,true)
      }
      if(length){
        if(old)nurseLog(b,p,q,radius,a)
        // Broken branch and decomposing bark attached to the main bole.
        const base=mix(p,q,.72)
        timber(b,base,at(base,a+1.57,.42,.49),.117,a+1.57)
        for(let k=0;k<26;k++){
          const t=.05+b.rand()*.8
          const theta=(b.rand()-.5)*2.4
          const r=radius*(1-t*.25)
          const skin=at(mix(p,q,t),a+1.57,r*Math.sin(theta),r*Math.cos(theta))
          // Small bronze shelf fungi on the damp flank, lichen on the spine.
          if(theta>.67 && k%2) {
            const fan=at(skin,a+1.57,.036,-.034)
            for(let j=-2;j<=2;j++){
              b.leaf(fan,a+1.57+j*.36,.113,.006,.024,.021,0xbd8751,1,0)
            }
          } else {
            b.leaf(skin,a,.18+b.rand()*.24,.002,.034,.024,k%3?0x7f8639:0x623d28,.88,0)
          }
        }
        for(let j=0;j<4;j++) {
          const tip=at(mix(p,q,.2+.056*j),a-1.57,.014,.199)
          b.leaf(tip,a+j*2.4,.22,.18,.067,.06,0x8c9b4b,.8,0)
        }
      }
      break
    }
  }
  return batches
}

// A small number of turning leaves peel away from the canopy. Their size
// tapers at either end of the arc so the loop has no visible hard reset.
function leaves(scene:T.Scene,trees:Tree[],uniforms:Record<string,T.IUniform>){
  const origins=trees.filter(t=>(t.kind==='birch'||t.kind==='aspen') && t.height>5)
  const leaf=new T.BufferGeometry()
  leaf.setAttribute('position',new T.Float32BufferAttribute([
    0,0,-.102, -.049,.013,-.02, .011,.024,.106, .057,.034,.014
  ],3))
  leaf.setIndex([0,1,2,0,2,3])
  leaf.setAttribute('fall',new T.InstancedBufferAttribute(Float32Array.from(origins,o=>o.height*.59),1))
  const m=new T.MeshBasicMaterial({side:T.DoubleSide})
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms)
    shader.vertexShader='uniform vec4 airMotion, floorState; attribute float fall;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float id=float(gl_InstanceID);
      float t=fract(airMotion.w*(.06+mod(id,5.)*.004)+id*.618034);
      float phase=t*14.+id*2.;
      float c=cos(phase),s=sin(phase);
      transformed.xz=mat2(c,s,-s,c)*transformed.xz;
      transformed.yz=mat2(s,-c,c,s)*transformed.yz;
      float density=smoothstep(fract(id*.414214),fract(id*.414214)+.08,floorState.w);
      transformed*=min(1.,min(t*8.,(1.-t)*6.))*density;
      transformed+=vec3(.56*s,.08+fall*(1.-t)+.14*sin(phase*2.),.62*cos(phase*.7));
      transformed.xz+=airMotion.xy*t*5.;
    `)
  }
  const inst=new T.InstancedMesh(leaf,m,origins.length)
  const matrix=new T.Matrix4()
  for(let i=0;i<origins.length;i++){
    const t=origins[i]
    inst.setMatrixAt(i,matrix.makeTranslation(t.x,t.y,t.z))
    inst.setColorAt(i,new T.Color(i%2?0xb27733:0xb39853))
  }
  inst.frustumCulled=false
  scene.add(inst)
}
