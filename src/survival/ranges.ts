import type {Region} from '../crossing/basin'

export type Range={
  id:string
  region:Region
  species:'deer'|'hare'
  buck:boolean
  path:[number,number][]
}

// World-space x,z in travel order. Animals retrace these runs at the ends.
// The first run crosses the south trail and turns into the meadow.
export const ranges:Range[]=[
  {id:'meadow',region:'home',species:'deer',buck:true,
    path:[[.8,5.6],[.8,8.2],[.1,11.4],[-1.6,13.7],[-5.9,14.2],[-8.5,13.4],[-10.3,10.5],[-12.3,6],[-13.2,2.7]]},
  {id:'falls',region:'home',species:'hare',buck:false,
    path:[[-.3,-19.75],[2.1,-18.9],[3.9,-14],[4.6,-10.7],[5.7,-8.3],[6.4,-5.8]]},
  {id:'cedar',region:'home',species:'deer',buck:false,
    path:[[24.5,-12.7],[25.8,-7.9],[26.8,-3.7],[27.6,-.5],[27.3,1.9],[25.8,5.1],[23.9,8.2],[22.8,11.3]]},
  {id:'overlook',region:'home',species:'hare',buck:false,
    path:[[15.3,27.5],[17.9,27.1],[22.1,28.1],[26.9,27.7],[31.5,24.8],[31.5,21.9]]},
  {id:'mere',region:'home',species:'deer',buck:true,
    path:[[-12.3,-84.1],[-9.9,-81.9],[-7,-78.8],[-5.3,-73.8],[-7.1,-70],[-9.2,-67.2],[-9.9,-66]]},
  {id:'birch',region:'home',species:'hare',buck:false,
    path:[[-56.45,-63.8],[-55,-62.2],[-52.3,-62.2],[-49.4,-62.3],[-45.5,-63],[-44.7,-63.4]]},
  {id:'glade',region:'home',species:'deer',buck:false,
    path:[[-92.5,17.8],[-89.3,17.8],[-85.2,19.9],[-81.1,22],[-76.4,22.4],[-73.9,25.3],[-72.4,27.5]]},
  {id:'heath',region:'home',species:'deer',buck:false,
    path:[[-46,82],[-42,83],[-37,85],[-32,87],[-26.5,88]]},
  {id:'fen',region:'home',species:'hare',buck:false,
    path:[[-61.7,30.1],[-58.9,31.3],[-55,31],[-52.2,30.4],[-49.5,29.3],[-48.6,29.1]]},
  {id:'cinder',region:'home',species:'deer',buck:true,
    path:[[-76.85,69.6],[-74,68.7],[-69.8,67],[-65.7,67.6],[-63.5,68],[-57.9,66.3],[-56.8,65.5]]},
  {id:'ledge',region:'crossing',species:'hare',buck:false,
    path:[[-25,-21.6],[-23.8,-18.1],[-23.9,-15.7],[-25.1,-14.5],[-27.5,-14.4],[-29.6,-16.2]]},
  {id:'oak',region:'crossing',species:'deer',buck:false,
    path:[[-24.9,1.4],[-22,2],[-20,5],[-16.9,6.8],[-12.3,4.1],[-9.8,1.6],[-8.1,-.45],[-8.9,-2.45]]},
  {id:'scree',region:'crossing',species:'hare',buck:false,
    path:[[-16.1,-9.4],[-15,-9.7],[-13.1,-10.9],[-12,-12.8],[-8.9,-13.5],[-7.4,-18.6]]},
  {id:'crossing',region:'crossing',species:'deer',buck:true,
    path:[[12.7,8.9],[11.8,3.8],[11.9,-.1],[11.4,-3.8],[11.9,-6.1],[13.8,-7.6],[15.1,-8.3],[16.4,-9],[17,-10]]},
]
