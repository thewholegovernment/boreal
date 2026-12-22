import {warrens} from '../high/places'
import type {Region} from '../crossing/basin'
import type {Stand} from './sites'

// Coordinates denote the woodsman's footing. The gear sits about 62 cm
// ahead along local +Z. Keep IDs paired with the hare paths in ranges.ts.
export interface Run extends Stand {
  id:string
  region:Region
  name:string
  hint:string
}

export const hideStand:Stand={x:-6.43,z:1.24,yaw:-1.75}
export const frameHint='At the cabin’s front left corner, just west of the door.'

export const runs:Run[]=[
  {id:'falls',region:'home',name:'Falls bank',hint:'Follow the cabin bank upstream to the stump below the falls.',x:2.82,z:-15.14,yaw:1.86},
  {id:'overlook',region:'home',name:'Lookout ridge',hint:'East of the lookout, by the lone fir on the rim.',x:21.59,z:27.55,yaw:-1.06},
  {id:'birch',region:'home',name:'Birch hollow',hint:'On the north bank of the brook among white trunks.',x:-46.95,z:-62.94,yaw:-1.06},
  {id:'fen',region:'home',name:'Fen edge',hint:'North bank of the fen stream, by the spruce gap.',x:-56.83,z:30.88,yaw:-1.06},
  {id:'ledge',region:'crossing',name:'Granite ledge',hint:'From the bridge trail’s last bend, follow the ledge west.',x:-28.11,z:-14.3,yaw:1.74},
  {id:'scree',region:'crossing',name:'Bridge trail',hint:'Take the high path at the fork. Look by its uphill bend.',x:-13.34,z:-10.7,yaw:-1.06},
  {id:'burn',region:'crossing',name:'Old Burn',hint:'Among the blackened snags on the west loop, close to the berry thicket.',x:-71.2,z:-52,yaw:-1.57},
  {id:'narrows',region:'crossing',name:'Lake head',hint:'Below the Narrows on the east shore, where the trail swings inland.',x:26,z:-79,yaw:1.57},
  {id:'vale',region:'crossing',name:'Birch Vale',hint:'In the pale stand where the lower post road turns north.',x:54,z:17.2,yaw:Math.PI},
  {id:'lodge',region:'crossing',name:'Beaver flats',hint:'On the west bank, just downstream of the beaver lodge.',x:-22.6,z:48.7,yaw:1},
  ...warrens
]
