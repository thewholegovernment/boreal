import * as T from 'three'
import {forest,type Tree} from '../trees'
import {Brush,undergrowth} from '../flora'
import {track} from './land'
import {Lot,parcel,bark,sawn,slate,flax,groundY,sides,type Estate,type Point} from './villageLot'

// A split-rail fence follows the edge of a plot in the local frame.
// Break the last run where a footpath enters.
function rails(m:Lot,path:[number,number][]){
  for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],u=path[i][0]-x,v=path[i][1]-z
    const n=Math.ceil(Math.hypot(u,v)/2.71)
    const p=(j:number,h:number):Point=>[x+u*j/n,h,z+v*j/n]
    for(let j=0;j<=n;j++){
      const [a,,b]=p(j,0)
      m.beam([a,-.116,b],[a+.158*m.r()-.082,1+.204*m.r(),b+.06*m.r()],.138,.141,bark,5,0,sawn)
      if(!j)continue
      m.block(a-u/n*.5,b-v/n*.5,Math.abs(u)/n+.093,Math.abs(v)/n+.093)
      for(const y of [.386,.83]){
        const drop=j===n&&y>.7&&m.r()<.17?.582:0
        m.beam(p(j-1.044,y),p(j+.043,y+.061*m.r()-drop),.111,.116,0x987048,5,.1,sawn,.14)
      }
    }
  }
}

function lots(scene:T.Scene,estate:Estate){
  // Outer fields, orchard and holding pen. Open gates allow a return
  // across the stubble without creating dead ends.
  const farm=parcel(scene,estate,320,924),f=farm.m
  rails(f,[[3,0],[3,-19],[23,-19],[23,0],[6,0]])
  rails(f,[[-3,-22],[-4,-11],[-17,-11],[-17,-22],[-6,-22]])
  rails(f,[[-3,-8],[-4,0],[-19,0],[-19,-8],[-7,-8]])
  rails(f,[[-4,2],[-4,12],[-8,12]])
  f.box(-13.713,.373,-12.895,2.49,.75,.74,bark)
  f.box(-13.713,.756,-12.895,2.212,.042,.497,0x44544b)
  f.block(-13.713,-12.895,2.5,.741)
  f.barrel(-9.186,12.183);f.crate(-8.247,12.176);f.barrel(14.144,17.32)
  // Unbleached linen and a madder blanket on the farm line.
  for(const x of [-16.14,-10.12])f.beam([x,0,15],[x,2.202,15],.118,.12,bark,6,0,sawn)
  f.box(-13.13,2.096,15,6.021,.043,.039,flax)
  for(let i=0;i<5;i++){
    const x=-15.097+i*1.007,h=i===0?1.462:.91+f.r()*.35
    f.box(x,2.096-h*.5,15,.918,h,.047,i===0?0xa54a30:flax)
    if(!i)for(let j=0;j<2;j++)f.box(x,2.096-h+.116+j*.112,15.036,.92,.052,.021,flax)
  }
  farm.finish()
  const grave=parcel(scene,estate,317,1019),g=grave.m
  rails(g,[[-1.27,4],[-6,4],[-6,-6],[5,-6],[5,4],[1.36,4]])
  for(const [x,z,h] of [[-4,-4,1.21],[-1.87,-3.8,.98],[.43,-3.73,.53],[3,-3.94,1.14],[-3.8,.25,1.27],[-1.58,.169,.945],[2.85,.411,.819]]){
    if(z>0){
      g.beam([x,0,z],[x+.092,h,z],.136,.149,0x887258)
      g.box(x+.043,h*.68,z,.607,.117,.157,0x887258)
    }else{
      g.rock(x,.361,z,.676,h,.295,slate)
      g.rock(x,.042,z+.96,1.15,.112,1.915,0x665843)
    }
    g.block(x,z,.38,.26)
  }
  grave.finish()
  const green=parcel(scene,estate,358,980),m=green.m
  // Windlass over a stone well on the green.
  m.block(0,0,1.81,1.783)
  for(let n=0;n<3;n++)for(let i=0;i<10;i++){
    const a=i*.628+.31*n
    m.rock(.774*Math.sin(a),.16+n*.271,.774*Math.cos(a),.588,.321,.552,slate)
  }
  for(const s of sides){
    m.box(s*.785,1.514,0,.155,1.701,.141,bark)
    m.beam([0,2.838,0],[0,2.172,s*1.021],2.432,.128,0x74513a)
  }
  m.beam([-1.067,1.69,0],[1.138,1.69,0],.24,.228,0x825734,7,0,sawn)
  m.box(1.039,1.543,0,.08,.442,.075,bark)
  m.box(1.166,1.352,0,.323,.084,.083,sawn)
  m.box(.073,.91,.031,.044,1.409,.042,flax)
  m.barrel(1.096,.698,0,.567)
  m.barrel(-8.048,-5.008)
  m.crate(-.023,-5.143)
  m.barrel(.937,-5.094)
  // Waist-high hitching rail between the yard and the turn to the landing.
  rails(m,[[3.637,2.079],[6.33,2.079]])
  // Hitching stock and two weather-beaten way boards beside the green.
  m.box(-11.488,1.112,-2.28,.154,2.319,.153,bark)
  m.box(-11.135,1.986,-2.269,1.336,.24,.151,sawn)
  m.box(-11.817,1.657,-2.224,1.203,.198,.129,0x996042)
  m.block(-11.488,-2.28,.165,.156)
  green.finish()
  const yards=parcel(scene,estate,348,1000)
  rails(yards.m,[[6,2],[6,7],[8,7]])
  rails(yards.m,[[-5.813,4],[-16,4]])
  rails(yards.m,[[9,17],[9,34],[22,34],[22,26],[12,26]])
  rails(yards.m,[[-4,17],[-10,17],[-10,29],[-4,29]])
  rails(yards.m,[[-44,-17],[-44,-26],[-37,-26]])
  yards.m.barrel(-7.319,12.93);yards.m.crate(16.477,9.618)
  yards.m.stack(21.227,4.455)
  yards.finish()
}

function farmPlots(scene:T.Scene,estate:Estate,mat:T.Material){
  // Wheat, cabbage leaves and a few isolated patches of kitchen herbs.
  for(const [x,z,w,d] of [[326,906,15,16],[302,917,11,5],[306,975,4,6],[339,1018,4,9],[360,1027,8,6]]){
    const field=parcel(scene,estate,x,z),m=field.m,b=new Brush(m.seed)
    const grain=z===906
    for(let i=0;i<w;i++){
      m.box(i,.008,d/2,.957,.058,d,0x6c4c33)
      for(let j=0;j<d*2;j++){
        if(b.rand()<.09)continue
        const p:Point=[x+i+b.rand()*.153,groundY+.036,z+j*.5+.264]
        if(grain){
          // The outer furrow beside the gate is still being turned.
          if(i===0&&p[2]>918.6)continue
          b.tuft(p,1.738+b.rand()*.72,true,0xc3a150)
          b.tuft([p[0]-.323,p[1],p[2]],1.13+b.rand()*.9,true,0xaa803e)
        }else b.tuft(p,1.21+b.rand()*.41,false,i%2?0x697633:0x879144)
      }
    }
    b.mesh(scene,mat)
    field.finish()
  }
}

export function* plantings(scene:T.Scene,estate:Estate){
  lots(scene,estate)
  yield
  const trees:Tree[]=[]
  // Frame the yard with deciduous windbreaks and scattered orchard trees.
  // Keep the near shoulder of the freight road open at head height.
  for(const [x,z,h] of [
    [314,904,9],[297,910,8],[302,928,11],[301,934,8],[314,941,9],[344,926,8],
    [336,901,10],[347,917,9],[330,939,7],[349,940,10],[349,943,8],[355,948,10],
    [363,954,12],[369,956,6],[378,951,8],[380,948,10],[363,966,5],[344,975,7],
    [344,960,9],[349,955,7],[357,957,6],[346,971,9],[362,978.7,4.5],[382.5,973,5.8],
    [376,985,6],[356,989,6],[365,994,7],[378,996,9],[342,985,5],[331,985,7],
    [326,979,8],[317,982,10],[315,984,6],[306,958,9],[313,956,6],[310,952,8],
    [304,951,10],[300,952,9],[305,963,9],[315,963,9],[322,974,8],[323,986,8],
    [333,993,6],[337,995,8],[342,994,7],[357,998,8],[368,1001,7],[378.5,1012,6.5],
    [379,1014,7],[359,1022,7],[365,1023,6],[340,1020,7],[346,1035,8],[341,1041,9],
    [327,1025,12],[324,1015,8],[310,1013,9],[307,1018,11],[312,1027,7],[317,1002,8],
    [309,1003,9],[306,1006,7],[302,990,10],[312,1038,8],[341,1046,7],[355,1041,7],
    [369,1037,10],[376,1034,7],[358,1039,7],[335,1031,10],[335,1035,8]
  ]){
    if(track(x,z)<1.51)continue
    const seed=Math.floor(x*916+z*1037)
    const kind=h>=10?'fir':h<=6?'aspen':'birch'
    trees.push({kind,x,z,height:h,y:groundY-.061,seed})
    estate.boxes.push([x,z,.354,.354])
  }
  const canopies=forest(scene,trees,()=>groundY)
  yield
  const garden=undergrowth(scene,[],mat=>{
    farmPlots(scene,estate,mat)
    for(let i=0;i<4;i++)for(let j=0;j<6;j++){
      const b=new Brush((i+257)*(j+763),undefined,()=>groundY)
      for(let k=0;k<453;k++){
        const x=290+23*(i+b.rand()),z=900+25*(j+b.rand()),d=track(x,z)
        if(d<1.02||Math.sin(.77*z)+Math.cos(.63*x)<-.23)continue
        if(x>348&&x<359.4&&z>965&&z<974.2||x>363&&x<373.7&&z>973&&z<980.8)continue
        const p:Point=[x,groundY-.021,z]
        if(d>2&&k%19===0)b.fern(p,1.016,b.rand()<.45)
        else if(d>1.33&&k%23===0)b.flowers(p,.91,flax)
        else b.tuft(p,.537+.48*b.rand(),false,d>1.63?0x7c8a44:0x989648)
      }
      b.mesh(scene,mat)
    }
  })
  return {canopies,garden}
}
