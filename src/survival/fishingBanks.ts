import type {Region} from '../crossing/basin'

// Coordinates are the angler's stance. Yaw turns local +Z towards the
// float, leaving room behind the right shoulder for the back cast.
export type FishingBank={id:string,name:string,region:Region,x:number,z:number,yaw:number}

export const banks:FishingBank[]=[
  {id:'bridge',name:'Cabin bridge',region:'home',x:12.87,z:-4.6,yaw:1.93},
  {id:'pool',name:'Falls pool',region:'home',x:5.35,z:-17.4,yaw:1.64},
  {id:'mere',name:'Northern mere',region:'home',x:-3.13,z:-74.6,yaw:1.21},
  // Stay off the gravel bar and keep the line clear of both gauges,
  // the bridge piers and the shoal by the canoe at the lowest water.
  {id:'fork',name:'West fork',region:'crossing',x:-4.55,z:-2.3,yaw:2.15},
  {id:'timber',name:'Upper bridge',region:'crossing',x:-4.29,z:-15.5,yaw:1.67},
  {id:'landing',name:'Canoe landing',region:'crossing',x:4.4,z:4.1,yaw:-1.32}
]
