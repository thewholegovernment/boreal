import * as T from 'three'
import type {Clip,Pose,V} from './types'
import type {Builder} from './models'
import {ease,keys,lerp,point} from './motion'
export const props:Record<string,Builder>={}
const {sin,cos,PI}=Math,tau=PI*2
const category='Exertion'

function brow(p:Pose,t:number){
  const r=ease((t-.091)/.279)-ease((t-.614)/.274)
  const sweep=ease((t-.37)/.244)
  p.body[0]+=.098*r
  p.body[1]+=.142*r
  p.head=[.08*r-.065,.17*r*(1-2*sweep),-.161*r]
  // Reach from the far temple to the near one with the back of the wrist.
  const at=point(p.pelvis,p.body,point([0,.562,.034],p.head,[.104-.254*sweep,.19,.159]))
  p.target=at
  p.right=keys(t,[0,p.right],[.091,[-.327,.82,.154]],[.233,[-.074,1.271,.408]],
    [.37,at],[.614,at],[.784,[-.402,1.269,.384]],[.903,[-.35,.876,.184]],[1,p.right])
  p.elbowR=[-1,-.113,.516]
}

function breath(p:Pose,t:number){
  const a=t*tau,air=.67*sin(2*a-.31)+.33*sin(3*a)
  const rise=.5+.5*air
  p.pelvis[1]-=.031*(1-rise)
  p.body=[.268-.185*rise,.051*sin(a),.015*cos(a)]
  p.head=[.147-.346*rise,.094*cos(a),-.04]
  p.left=point(p.pelvis,p.body,[.159,.249+.041*rise,.226])
  p.right=point(p.pelvis,p.body,[-.33-.044*rise,-.157,.179])
}

// The point on the thigh follows the same equal-length joint triangle as
// the leg, so weight stays over the knees while the back rises and falls.
function knee(p:Pose,side:number):V{
  const hip=new T.Vector3(...p.pelvis)
  hip.x+=side*.108
  const mid=new T.Vector3(...(side<0?p.footR:p.footL)).sub(hip).multiplyScalar(.5)
  const d=mid.clone().normalize()
  const pole=new T.Vector3(...(side<0?p.kneeR:p.kneeL))
  pole.addScaledVector(d,-pole.dot(d)).normalize()
  const center=hip.addScaledVector(pole,Math.sqrt(.443**2-mid.lengthSq())).add(mid)
  return [center.x+side*.019,center.y+.08,center.z-.023]
}
function bent(p:Pose,t:number){
  const wave=sin(t*tau*2),k=ease((t-.04)/.249)-ease((t-.735)/.248)
  p.pelvis=lerp(p.pelvis,[.015*sin(t*tau),.81+.013*wave,-.14],k)
  p.body=lerp(p.body,[.945-.057*wave,.022*wave,.03],k)
  p.head=lerp(p.head,[-.164-.202*wave,.075,0],k)
  p.kneeR=[-.21,0,1];p.kneeL=[.21,0,1]
  const hands=ease(t/.31)-ease((t-.72)/.279)
  p.right=lerp(p.right,knee(p,-1),hands)
  p.left=lerp(p.left,knee(p,1),hands)
  p.target=knee(p,1)
}
function shoulders(p:Pose,t:number){
  const lift=ease((t-.04)/.291)-ease((t-.7)/.226)
  const stretch=ease((t-.316)/.178)-ease((t-.581)/.18)
  p.body=[.053-.118*lift,.224*stretch,.055*stretch]
  p.head=[-.115,.27*stretch,-.218*stretch]
  const r:V=[.272+.045*stretch,1.294+.062*stretch,.273]
  // The supporting hand pulls above the opposite elbow.
  p.right=keys(t,[0,p.right],[.144,[-.219,1.098,.376]],[.331,r],[.7,r],
    [.847,[-.076,1.027,.398]],[1,p.right])
  p.left=keys(t,[0,p.left],[.239,[.23,1.079,.391]],[.362,[.027,1.238,.386]],
    [.614,[.019,1.283,.35]],[.852,[.231,1.047,.317]],[1,p.left])
  p.elbowR=[-.41,-.353,1]
}
function unburden(p:Pose,t:number){
  const lean=ease(t/.291)-ease((t-.578)/.389)
  const roll=ease((t-.21)/.193)-ease((t-.603)/.18)
  p.pelvis=[-.042*lean,.931+.034*lean,.056*lean]
  p.body=keys(t,[0,[.23,-.09,.133]],[.34,[-.114,.089,-.082]],[.594,[-.172,-.081,-.097]],[1,[.044,0,0]])
  p.head=[-.161-.04*lean,.373*roll,.197*roll]
  p.left=lerp(p.left,point(p.pelvis,p.body,[.133,.176,-.176]),lean)
  p.right=keys(t,[0,[-.277,1.08,.267]],[.21,[-.432,.944,.024]],[.404,[-.404,1.003,-.213]],
    [.62,[-.477,1.09,-.193]],[.781,[-.363,1.056,.112]],[1,p.right])
}
function effort(id:string,name:string,duration:number,sample:Clip['sample'],at:number,cue:string,loop=false):Clip{
  return {id,category,name,duration,sample,stance:'stand',mode:loop?'loop':'once',
    events:[{at,name:cue}],breaks:loop?[.245,.747]:[.063,.932]}
}
export const actions=[
  effort('wipe-brow','Wipe sweat from forehead',2.64,brow,.37,'temple'),
  effort('catch-breath','Catch breath',4.31,breath,.168,'inhale',true),
  effort('hands-knees','Lean on knees',5.83,bent,.31,'brace knees'),
  effort('ease-shoulders','Stretch a tired shoulder',3.81,shoulders,.494,'hold stretch'),
  effort('ease-load','Straighten after a heavy load',3.94,unburden,.404,'arch back')
]
