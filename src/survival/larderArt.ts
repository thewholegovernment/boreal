import * as T from 'three'
import {fixed,rod,type V} from '../animation/models'
import type {Item,Stock} from './supplies'

const {sin,cos,PI}=Math
const oak=0xa7683a,cut=0xd59755,walnut=0x663a25,iron=0x403430,linen=0xf8dfa3,indigo=0x416270
const counter=.677,peg=2.343

// Fit under the sill, with a tray for fresh provisions below and the
// cured meats hung to either side of the light. One indexed batch for
// both the furniture and all the different combinations of food.
export function larderArt(scene:T.Scene,x:number,z:number){
  const root=new T.Group()
  root.position.set(x,0,z)
  scene.add(root)
  type Kind=Item|'reserve'
  const parts:{kind:Kind;min:number;start:number;end:number;visible:boolean}[]=[]
  let fixedEnd=0
  fixed(g=>{
    // Use simple forms for the many small pieces. The material is read
    // as vertex colour by fixed().
    const cube=new T.BoxGeometry(),fruit=new T.DodecahedronGeometry(1)
    const palette=new Map<number,T.MeshLambertMaterial>()
    function part(c:number,p:V,d:V,geo:T.BufferGeometry=cube){
      if(!palette.has(c))palette.set(c,new T.MeshLambertMaterial({color:c}))
      const m=new T.Mesh(geo,palette.get(c))
      m.position.set(...p);m.scale.set(...d);g.add(m)
      return m
    }
    function bead(c:number,p:V,d:V){return part(c,p,d,fruit)}
    function ring(c:number,x:number,y:number,z:number,h:number,r:number,top=r){
      return rod(g,c,[x,y,z],[x,y+h,z],r,top)
    }
    let cursor=0,count=0
    function end(){
      for(;cursor<g.children.length;cursor++){
        const geo=(g.children[cursor] as T.Mesh).geometry
        count+=geo.index?.count??geo.attributes.position.count
      }
      return count
    }
    function show(kind:Kind,min:number,draw:()=>void){
      const start=count
      draw()
      parts.push({kind,min,start,end:end(),visible:false})
    }

    // Pegged joints, open front and a low rail to retain the crocks.
    for(const s of [-1,1]){
      const x=.68*s
      for(const d of [-1,1]){
        part(walnut,[x,.318,.342*d],[.104,.636,.105])
        part(oak,[x,.067,.342*d],[.131,.088,.132])
      }
      part(oak,[x,.355,0],[.057,.142,.695])
      part(iron,[x,.567,.397],[.024,.024,.012])
    }
    part(walnut,[0,.337,-.386],[1.382,.522,.074])
    part(walnut,[0,.126,.025],[1.431,.084,.764])
    part(cut,[0,.146,.41],[1.44,.018,.016])
    part(oak,[-.01,.329,.18],[.025,.328,.432])
    for(const h of [.273,.378])part(oak,[.316,h,.195],[.63,.017,.423])
    part(oak,[0,.56,.317],[1.311,.092,.115])
    for(let i=-1;i<=1;i++)part(i===0?oak:cut,[0,counter-.042,.277*i],[1.52,.084,.273])
    part(walnut,[0,counter-.057,.417],[1.519,.012,.011])

    // Narrow striped ticking over the front edge, a willow gathering
    // basket and empty pins on the lintel identify the bare shelves.
    for(const s of [0,-1,1]){
      const x=-.074+s*.134,w=s===0?.367:.028,d=s===0?0:.003
      part(s?indigo:linen,[x,counter+.006+d,.149],[w,.012,.55])
      part(s?indigo:linen,[x,counter-.124,.42+d],[w,.26,.014])
    }
    for(let i=0;i<6;i++){
      const y=counter+.031*i,r=.114+.01*i
      ring(i%2===0?0xb27135:0xd29a52,-.46,y,.214,.033,r,r+.015).scale.x=1.384
    }
    ring(walnut,-.46,counter+.187,.214,.003,.147).scale.x=1.384
    for(let i=-2;i<=2;i++)part(oak,[-.46,counter+.191,.214+.05*i],[.359-.041*i*i,.003,.017])
    for(let i=0;i<10;i++){
      const a=PI*i/5
      rod(g,cut,[-.46+.16*cos(a),counter,.214+.116*sin(a)],
        [-.46+.246*cos(a),counter+.189,.214+.18*sin(a)],.009)
    }
    const pins=[-.766,-.599,-.432,.461,.286,.112]
    for(const x of pins){
      rod(g,walnut,[x,peg,-.277],[x,peg+.019,-.076],.021,.026)
      rod(g,cut,[x,peg+.019,-.077],[x,peg+.019,-.066],.022)
    }
    fixedEnd=end()

    // Each hanging piece has its own length, cut face and binding.
    for(let i=0;i<pins.length;i++){
      const x=pins[i],fish=i>=3,hare=i===1
      show(fish?'smoked':hare?'driedHare':'dried',[1,1,5,1,4,9][i],()=>{
        const y=peg-.149-.057*cos(i*4),z=-.107
        rod(g,linen,[x,peg+.034,z],[x,y,z],.009)
        if(fish){
          const c=i%2?0xb75e29:0xcd7733
          for(const s of [-1,1])rod(g,c,[x+s*.05,y+.026,z],[x,y-.094,z],.033,.015)
          ring(c,x,y-.28,z,.191,.065,.025)
          ring(c,x,y-.426,z,.151,.028,.067)
          rod(g,0xf0af54,[x,y-.369,z+.043],[x,y-.137,z+.033],.019,.014)
          bead(iron,[x,y-.384,z+.044],[.014,.015,.013])
          ring(linen,x,y-.093,z,.025,.032)
        }else{
          const h=hare?.28:.384,c=hare?0xe49a54:0xa23d25
          bead(c,[x,y-h*.55,z],[.094,h*.566,.07]).rotation.z=.073
          ring(walnut,x,y-.056,z,.062,.05,.029)
          for(const f of [.132,.711])ring(linen,x,y-h*f,z,.019,f<.5?.065:.092)
          rod(g,0xe48852,[x-.021,y-h*.812,z+.055],[x+.022,y-h*.256,z+.063],.009,.005)
        }
      })
    }
    // Two sorts of forage share a broad basket. The top layer only
    // appears once there is more than a single handful in store.
    for(let j=0;j<2;j++){
      show('berries',1+3*j,()=>{
        for(let i=0;i<8;i++){
          const a=i*2.4,r=.089*Math.sqrt(i/8)
          bead(i%3?0xb82330:0x663052,[-.546+r*sin(a),.882+.061*j-r*.25,.214+r*cos(a)],[.043,.047,.045])
        }
      })
      show('mushrooms',1+3*j,()=>{
        for(let i=0;i<3;i++){
          const a=i*2.4+j,x=-.371+.054*cos(a),z=.214+.066*sin(a),y=.866+.076*j
          ring(linen,x,y,z,.065,.022,.015)
          ring(0xf6a92e,x,y+.055,z,.047,.023,.067)
          ring(0xffca52,x,y+.1,z,.005,.064)
        }
      })
    }
    for(let i=0;i<7;i++)show('bread',i+1,()=>{
      const y=counter+.04+i*.057
      part(i%2?0xd89447:0xe6b86b,[-.073,y,.232],[.226,.056,.226]).rotation.y=.188*sin(4*i)
      for(const s of [-1,1])for(const d of [-1,1])
        part(walnut,[-.073+.048*s,y+.029,.232+.048*d],[.016,.004,.016])
    })
    for(const berry of [true,false])show(berry?'driedBerries':'driedMushrooms',1,()=>{
      const x=berry?.237:.552,c=berry?0x526481:0xbb612f,h=berry?.205:.283,z=berry?.235:.174
      ring(c,x,counter,z,h,.108,.146)
      ring(c,x,counter+h,z,.052,.146,.099)
      ring(linen,x,counter+h+.031,z,.062,.138,.103)
      ring(walnut,x,counter+h+.064,z,.014,.124)
      ring(berry?0x9f3251:0xf3b046,x,counter+h+.088,z,.02,.092)
    })
    // Wrapped reserves spread along the sill, either side of the jug.
    for(let i=0;i<5;i++)show('reserve',[4,9,18,36,72][i],()=>{
      const x=i===4?.487:-.791+i*.253,z=-.129+.023*sin(i*4),h=.11+.029*cos(i*3)
      const c=i%2?0xd39e6b:0xe6c38b
      bead(c,[x,1.05+h,z],[.131,h*1.06,.131])
      ring(walnut,x,1.029+2*h,z,.044,.047)
      ring(c,x,1.068+2*h,z,.063,.035,.096)
    })
    for(const [i,key] of (['raw','hare','cooked','roastHare'] as const).entries()){
      const x=-.538+i*.156
      show(key,1,()=>{
        bead([0xad3530,0xdf7f6f,0x86401e,0xc66732][i],[x,.276,.312],[.085,.122,.105])
        rod(g,linen,[x-.077,.283,.351],[x+.075,.286,.351],.019)
      })
    }
    for(const [i,key] of (['trout','dressed','roastTrout'] as const).entries())show(key,1,()=>{
      const y=.216+.105*i,c=[0x657d82,0xe99172,0xc66a34][i]
      bead(c,[.294,y,.348],[.221,.049,.077])
      bead(iron,[.457,y+.003,.396],[.013,.013,.011])
      for(const s of [-1,1])rod(g,c,[.136,y,.36],[.015,y+s*.029,.36],.009,.024)
    })
  })(root)

  // Copy just the visible index spans when stock crosses a threshold.
  // All positions, normals and colours stay immutable on the GPU.
  const geo=(root.children[0] as T.Mesh).geometry
  const index=geo.index!,all=index.array.slice()
  geo.setDrawRange(0,fixedEnd)
  return (stock:Stock)=>{
    const reserve=stock.bread+stock.smoked+stock.dried+stock.driedHare+stock.driedBerries+stock.driedMushrooms
    let dirty=false
    for(const part of parts){
      const show=(part.kind==='reserve'?reserve:stock[part.kind])>=part.min
      if(part.visible!==show){part.visible=show;dirty=true}
    }
    if(!dirty)return
    let at=fixedEnd
    for(const {visible,start,end} of parts)if(visible){
      index.array.set(all.subarray(start,end),at)
      at+=end-start
    }
    index.needsUpdate=true
    geo.setDrawRange(0,at)
  }
}
