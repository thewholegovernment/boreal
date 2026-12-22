import {game} from '../high/places'
import type {Region} from '../crossing/basin'

export type Range={
  id:string
  region:Region
  species:'deer'|'hare'
  buck:boolean
  herd?:string
  drink?:boolean // Last stop is a low bank with open water ahead.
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
  {id:'white',region:'crossing',species:'deer',buck:true,
    path:[[-80,22],[-76,25],[-70,25],[-66,27],[-62,27],[-57,31],[-54,35],[-47,34]]},
  {id:'burn',region:'crossing',species:'hare',buck:false,
    path:[[-79,-58],[-75,-57],[-72,-54],[-70,-51],[-71,-46],[-68,-42]]},
  {id:'west-shore',region:'crossing',species:'deer',buck:false,
    path:[[-31,-79],[-29,-73],[-31,-69],[-28,-65],[-27,-60],[-30,-57]]},
  {id:'narrows',region:'crossing',species:'hare',buck:false,
    path:[[17,-88],[21,-85],[26,-82],[27,-77],[30,-74],[35,-75]]},
  {id:'winter-road',region:'crossing',species:'deer',buck:true,
    path:[[50,-52],[55,-51],[58,-48],[62,-46],[65,-43],[66,-39],[69,-36]]},
  {id:'vale',region:'crossing',species:'hare',buck:false,
    path:[[43,20],[48,21],[53,17],[57,16],[61,16],[66,13]]},
  {id:'marsh',region:'crossing',species:'deer',buck:false,
    path:[[26,40],[22,41],[20,45],[21,49],[19,54],[19,58],[17,63]]},
  {id:'lodge',region:'crossing',species:'hare',buck:false,
    path:[[-24,41],[-21,45],[-22,48],[-26,51],[-27,56],[-23,59]]},
  ...game,
  // Small family groups use adjacent runs through the *existing* timber.
  // Keep these out of the terrain worker's reserved clearings, so adding
  // a run cannot move a tree, harvested resource or previously pitched tent.
  {id:'thistle',region:'crossing',species:'deer',buck:false,herd:'albion',
    path:[[-410,209],[-406,210.8],[-401,212],[-397.5,213.8],[-393,214.3]]},
  {id:'flax',region:'crossing',species:'deer',buck:false,herd:'albion',
    path:[[-406,212.6],[-403,214.3],[-398,215.8],[-392,216.4],[-388,215.3]]},
  {id:'paperbark',region:'crossing',species:'deer',buck:false,herd:'vale-east',
    path:[[433,175],[439,176],[445,179],[450,179.5],[454,181]]},
  {id:'catkin',region:'crossing',species:'deer',buck:false,herd:'vale-east',
    path:[[431,176.8],[439,178.6],[444,181],[449,182.3],[454,184]]},
  {id:'shingle',region:'crossing',species:'deer',buck:false,herd:'shingle',drink:true,
    path:[[100,-389],[95,-389.7],[90,-391],[85,-391.4],[81,-393],[79.86,-393]]},
  {id:'pebble',region:'crossing',species:'deer',buck:false,herd:'shingle',drink:true,
    path:[[98,-385],[93,-386],[88.6,-389],[86,-389.6],[82.8,-390.7],[80.7,-391]]},
  {id:'mirror',region:'crossing',species:'deer',buck:true,drink:true,
    path:[[-609,-614],[-614,-613],[-619,-615],[-621,-616],[-623.76,-616]]}
]
