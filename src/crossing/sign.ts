import * as T from 'three'
import {Joinery} from '../cabin'

type V=[number,number,number]
type Icon='bridge'|'ford'|'cabin'
const bark=0x69442d, heart=0xd4a66a, horn=0xffdf94, brass=0xffb337, cloth=0xc9741c

// Thick pale strokes on split cedar. The upward arm points up the bank;
// the short horizontal arm follows the ford. The glyphs work at either zoom.
function arm(m:Joinery,kind:Icon,y:number,angle:number,back=false){
  const dir=kind==='cabin'||back?-1:1, s=Math.sin(angle),c=Math.cos(angle)
  const p=(x:number,h:number,z=.21):V=>[dir*(x*c-h*s),y+h*c+x*s,z]
  m.beam(p(-.61,0,.132),p(.58,0,.132),.117,.48,0x553325,4,0,bark,.072)
  // A cut point lets the silhouette give directions even after dark.
  for(let i=0;i<6;i++)
    m.beam(p(.571+i*.046,0,.132),p(.619+i*.046,0,.132),
      .115,.48-.078*i,0x694127)
  const stroke=(a:number,b:number,x:number,h:number,w=.04,tint=horn)=>{
    m.beam(p(a,b),p(x,h),.024,w,tint,4,0,tint,.14)
  }
  for(const k of [-1,1]){
    m.beam(p(-.52,.145*k,.192),p(-.52,.145*k,.212),.036,.04,0x353027,6)
    stroke(.414,.116*k,.602,-.012*k,.067,brass)
  }
  stroke(.21,0,.541,0,.066,brass)
  if(kind==='cabin'){
    stroke(-.449,.005,-.152,.174,.055)
    stroke(-.173,.174,.108,.005,.055)
    for(let i=0;i<3;i++)stroke(-.36,.014-i*.072,.034,.014-i*.072,.066)
    stroke(-.302,.116,-.302,.18,.046)
    stroke(-.16,-.164,-.16,-.031,.107,bark)
  }else{
    const n=kind==='bridge'?1:3
    for(let row=0;row<n;row++){
      for(let i=0;i<6;i++){
        const x=-.431+i*.089,h=-.135+row*.104,f=.034*(i%2)
        stroke(x-.007,h+f,x+.093,h+.034-f,.043)
      }
    }
    if(kind==='bridge'){
      stroke(-.443,.041,.105,.041,.045)
      for(const x of [-.33,-.008])stroke(x,-.067,x,.16,.045)
      stroke(-.366,.126,.031,.126,.035)
    }
  }
}

export function marker(type:'crossing'|'home'|'fork'|'return'){
  const post=new T.Group(),m=new Joinery()
  const h=type==='fork'||type==='return'?2.67:2.25
  m.beam([0,-.37,0],[.018,h,0],.193,.18,bark,8,.14,heart,.16)
  if(type==='fork'||type==='return'){
    arm(m,'bridge',1.89,.47)
    arm(m,'ford',1.19,-.07,type==='return')
  }else arm(m,type==='home'?'cabin':'bridge',1.53,.065)
  // Ochre rag and two loose tails tied above the boards.
  for(let j=0;j<4;j++){
    const t=h-.213+j*.044
    m.beam([.019,t,0],[.019,t+.047,0],.224,.222,j%2?cloth:0xe39529,8,.2)
  }
  m.beam([-.01,h-.079,.09],[-.342,h-.154,.08],.042,.166,0xe99929)
  m.beam([-.338,h-.151,.08],[-.586,h-.111,.013],.029,.148,cloth,4,.18)
  m.beam([-.541,h-.127,.024],[-.748,h-.173,.022],.026,.093,0xe5931d)
  m.beam([-.247,h-.179,.068],[-.456,h-.365,.19],.034,.084,cloth)
  for(let i=0;i<6;i++){
    const a=i*1.049
    m.rock(Math.cos(a)*.185,-.047,Math.sin(a)*.19,.25,.26+.25*m.r(),.25)
  }
  m.add(post)
  post.rotation.y=.32
  return post
}

export function trailSign(scene:T.Scene,x:number,y:number,z:number){
  const sign=marker('crossing')
  sign.position.set(x,y,z)
  scene.add(sign)
}
