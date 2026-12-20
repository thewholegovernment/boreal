import * as T from 'three'
import type {Clip,Pose,V} from './types'
import {type Builder,fixed,rod,box,ball} from './models'
import {ease,keys,point,put} from './motion'

const iron=0x40352d,tin=0x7c7463,rail=0xbb955f,wick:V=[0,-.29,0]
const {sin,cos,PI}=Math,tau=2*PI
const frame=fixed(g=>{
  // A tinned candle lantern. The carrying bow is the local origin.
  for(const s of [-1,1]){
    rod(g,iron,[s*.058,0,0],[s*.102,-.068,0],.008)
    rod(g,iron,[s*.102,-.068,0],[s*.102,-.231,0],.007)
    rod(g,rail,[s*.086,-.231,0],[s*.112,-.231,0],.013)
    for(const z of [-.081,.081]){
      box(g,iron,[s*.081,-.307,z],[.015,.208,.015])
      box(g,rail,[s*.081,-.217,z],[.018,.02,.018])
    }
    box(g,tin,[0,-.392,s*.082],[.17,.023,.012])
    box(g,tin,[.082*s,-.392,0],[.012,.023,.17])
    rod(g,rail,[s*.084,-.385,-.078],[s*.084,-.226,.078],.004)
    rod(g,rail,[s*.084,-.385,.078],[s*.084,-.226,-.078],.004)
  }
  rod(g,iron,[-.062,0,0],[.062,0,0],.01)
  rod(g,0x874f27,[-.052,0,0],[.052,0,0],.015)
  for(const y of [-.415,-.207]){
    box(g,iron,[0,y,0],[.195,.018,.195])
    box(g,rail,[0,y+.01,0],[.188,.008,.188])
  }
  rod(g,tin,[0,-.2,0],[0,-.146,0],.122,.049)
  rod(g,iron,[0,-.146,0],[0,-.11,0],.047)
  rod(g,tin,[0,-.113,0],[0,-.102,0],.061,.04)
  for(let i=0;i<12;i++){
    const a=i*tau/12
    ball(g,iron,[.047*sin(a),-.13,.047*cos(a)],[.005,.009,.005])
  }
  rod(g,rail,[0,-.401,0],[0,-.379,0],.043,.031)
  rod(g,0xf3deb5,[0,-.38,0],[0,-.301,0],.023,.021)
  rod(g,iron,[0,-.301,0],wick,.003)
})
function glow(g:T.Group){
  const core=new T.MeshBasicMaterial({color:0xfff6bd})
  const halo=new T.MeshBasicMaterial({color:0xff982e,transparent:true,opacity:.41,
    depthWrite:false,blending:T.AdditiveBlending})
  for(let i=0;i<3;i++){
    const m=new T.Mesh(new T.SphereGeometry(1,10,9),i?halo:core)
    m.scale.set(.016*(1+i*i),.036*(1+i),.016*(1+i*i))
    m.position.y=.021
    g.add(m)
  }
  const light=new T.PointLight(0xff9b39,.93,3.12,1.53)
  light.position.y=.02
  g.add(light)
}
export const props:Record<string,Builder>={
  lantern:frame,
  'candle-light':glow,
  'taper-tip':g=>g.add(new T.Mesh(new T.SphereGeometry(.012,7,6),new T.MeshBasicMaterial({color:0xffdc73}))),
  'rush-taper':fixed(g=>{
    rod(g,0xc49757,[0,0,0],[.272,-.054,-.105],.006,.009)
    rod(g,0x352419,[0,0,0],[.029,-.006,-.011],.006)
  }),
  'wick-smoke':g=>g.add(new T.Mesh(new T.SphereGeometry(.017,7,6),
    new T.MeshBasicMaterial({color:0xe5e1d5,depthWrite:false,transparent:true,opacity:.24})))
}
type Task='hold'|'walk'|'raise'|'light'|'snuff'
function handle(p:Pose,t:number,kind:Task){
  const a=tau*t,step=kind==='walk',exam=kind==='raise',lit=kind==='light',snuff=kind==='snuff'
  const breath=sin(a)
  const look=ease((t-.11)/.36)-ease((t-.67)/.31)
  const lifts=snuff||lit
  const k=exam||lifts?look:0
  const carry:V=[-.44+.01*breath,p.pelvis[1]+.055+.009*breath,.248+(step?.128*sin(a-.46):.012*breath)]
  const sway=step?.17*sin(a-1.15):.03*breath
  const rot:V=[sway+.09*(sin(a*2)-.4*breath)*k,.17*breath,.052+.065*k*sin(2*a)]
  if(!step){
    p.body=[.064+(snuff?.278:lit?.17:.009)*k,-.184*k,.076*k-.029]
    p.head=[(lit?.341:snuff?.22:-.185)*k-.05,(-.18+.33*sin(a+.77))*k-.045,0]
  }
  const up:V=exam?[-.423+.158*sin(a+.23),1.743+.056*breath,.368]:snuff?[-.078,1.595,.548]:[-.125,1.427,.48]
  const hand=exam||lifts?keys(t,[0,carry],[.11,[-.46,.984,.287]],[.3,[-.311,1.312,.457]],
    [.47,up],[.67,up],[.86,[-.348,1.275,.41]],[1,carry]):carry
  const source=point(hand,rot,wick)
  put(p,'lantern',hand,rot,[0,0,0])
  p.target=source
  const fire=lit?ease((t-.54)/.085):snuff?1-ease((t-.528)/.09):1
  if(lit){
    const tip=keys(t,[0,[.231,1.163,.274]],[.224,[.158,1.197,.398]],
      [.44,[.028,1.122,.388]],[.54,source],[.619,source],[.837,[.177,1.119,.324]],[1,[.278,1.005,.211]])
    put(p,'rush-taper',tip,[0,0,0],undefined,[.216,-.043,-.083])
    const end=put(p,'taper-tip',tip)
    const size=1+.24*sin(13*a)
    end.scale=[size,2*size,size]
  }else if(snuff){
    p.left=keys(t,[0,p.left],[.355,[.149,1.178,.321]],[.495,[.026,1.26,.473]],
      [.666,[.026,1.26,.473]],[.866,[.184,1.108,.333]],[1,p.left])
    if(t>.61&&t<.855)for(let i=0;i<4;i++){
      const u=(t-.61)/.245-.066*i
      if(u<0)continue
      const size=1.5*sin(PI*Math.min(1,u*1.34))
      const cloud=put(p,'wick-smoke',[-.08+.046*sin(10*u)+.12*u,1.361+.47*u,.529+.204*u],
        [0,0,0],undefined,undefined,'smoke'+i)
      cloud.scale=[size,1.6*size,size]
    }
  }
  if(fire>0){
    const flicker=fire*(1+.08*sin(11*a)+.044*sin(23*a))
    const flame=put(p,'candle-light',source,[snuff?1.04*(1-fire):.06*sin(a*8),0,.087*sin(4*a)])
    flame.scale=[fire,flicker,fire]
    flame.illumination=.93*flicker
  }
}
const category='Lantern'
function clip(kind:Task,name:string,duration:number,events:[number,string][]):Clip{
  const step=kind==='walk'
  return {id:'lantern-'+kind,name,category,duration,stance:step?'walk':'stand',
    events:events.map(([at,name])=>({at,name})),mode:step?'loop':kind==='hold'?'hold':'once',
    breaks:step?[.09,.59]:[.095,.923],sample:(p,t)=>handle(p,t,kind)}
}
export const actions=[
  clip('hold','Hold a candle lantern',3.42,[]),
  clip('walk','Walk with a lantern',.894,[[0,'right-step'],[.5,'left-step']]),
  clip('raise','Raise the lantern to look',4.88,[[.47,'raise'],[.656,'scan'],[.968,'lower']]),
  clip('light','Light the candle with a taper',3.94,[[.54,'wick contact'],[.625,'catch']]),
  clip('snuff','Blow out the lantern',3.26,[[.528,'blow'],[.618,'dark']])
]
