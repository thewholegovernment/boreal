import type {Place} from './lanes'
import type {Cottage,Resident} from './roster'
import type {Action} from './types'

// A caller supplies the village roll at the start of the conversation.
// No positions, precise hours or private activities enter the exchange.
export type Neighbours=readonly {
  name:string
  goal:Place
  action:Action
  hidden:boolean
  home:Cottage
}[]

type Acquaintance=[name:string,follow:string,reply:string]

// Each household has ties to others. Following introductions can take
// a traveller all the way around the village without a new map marker.
const circle:Record<string,Acquaintance>={
  'Mara Vale':['Tomas Vale','Who feeds the cook?',
    'I save him the heel of the loaf. He says it’s the only bit worth cutting.'],
  'Tomas Vale':['Ruth Moss','Does she bring you fish?',
    'When she’s had a good morning. She can tell you where to put a line in above the mill.'],
  'Ruth Moss':['Gideon Moss','Is he good with figures?',
    'He’ll count every trout in a basket twice and still leave me to count the change.'],
  'Gideon Moss':['Oren Finch','What does he carry?',
    'Whatever the mill sends down. Ask him about the freight road if you mean to take a load out.'],
  'Oren Finch':['Lydia Finch','What does she grow?',
    'Cabbages, mostly. She and the hares differ over whose they are.'],
  'Lydia Finch':['Kit March','Does she know the woods?',
    'Kit can read tracks in grass I’d swear was untouched. Ask her where the deer feed.'],
  'Kit March':['Simon March','Does he go into town?',
    'He takes a basket down most fair mornings. I can tell how heavy it is by how long he leans on the gate.'],
  'Simon March':['Ines March','Can she mend canvas?',
    'She can put a patch on a fly that outlasts the cloth around it. Ask her what she takes to camp.'],
  'Ines March':['Nell Vale','Do you sew together?',
    'When we can. We’ve spent half a morning arguing how much fur ought to show at a collar.'],
  'Nell Vale':['Luc Cole','How do you know Luc?',
    'He stops by the stall about midday. I’ve sewn up the same shoulder of his coat three times.'],
  'Luc Cole':['Josie Cole','What does she pack for you?',
    'Dried berries in a twist of cloth. She ties it tight enough that I’ve usually earned my dinner before I get it open.'],
  'Josie Cole':['Henri Reed','Does he cut your wood?',
    'He splits it fine for me. A great lump’s all very well for a cold night, but I’ve a kettle to boil.'],
  'Henri Reed':['Elise Reed','Does she work at home?',
    'She’ll take her sewing out wherever the light’s good. In the afternoon she likes a walk past the gardens.'],
  'Elise Reed':['Joan Hall','What do you talk about?',
    'Old houses, mostly. Ask her what’s left standing in White Meadow.'],
  'Joan Hall':['Rafe Hall','Does he know the lake?',
    'Ask him about the net on the west shore of Long Lake. He can tell you which side of it to fish.'],
  'Rafe Hall':['Esther Bell','How do you know Esther?',
    'We both walk the banks. She’s got an eye for what the river leaves behind when it falls.'],
  'Esther Bell':['Hector Bell','Does the hammer bother you?',
    'Only when it stops. Then I wonder whether I’ve promised to meet him somewhere.'],
  'Hector Bell':['Abel Pike','Where do you meet?',
    'At the inn counter after work. He says the saw’s quieter than my hammer. I’ve never heard it.'],
  'Abel Pike':['Bastien Roy','What’s he building?',
    'A gate down by the shed. I cut him two good boards and he turned them over six times before he’d take them.'],
  'Bastien Roy':['Rose Pike','What do you have in common?',
    'She’ll run her thumb along a seam the way I do a joint. She knows how to work a hide, too.'],
  'Rose Pike':['Ada Pike','Does she forage?',
    'She can find a second picking of chanterelles where the rest of us would walk straight by.'],
  'Ada Pike':['Mara Vale','Will she put up a stranger?',
    'Gladly. She asks less about where you came from than whether you’ve had a dry place to sleep.']
}

// Only the public stops in the workday. Be a little less precise when
// somebody is out on an errand, even when their destination is known.
const haunts:Partial<Record<Place,string>>={
  keeper:'behind the counter at the inn',stove:'by the stove at the inn',
  end:'by the table at the inn',supper:'by the table at the inn',bench:'by the table at the inn',
  greet:'at the inn counter',guest:'at the inn counter',corner:'in the common room at the inn',
  porch:'on the inn porch',sign:'by the sign on the green',pump:'by the well',well:'by the well',
  meet:'on the green near the well',talk:'on the green near the well',rail:'at the hitching rail by the well',
  pelts:'at the fur stall beside the wharf',fitting:'by Nell’s trestle on the way to the wharf',
  factor:'behind the counter at the store',order:'at the store counter',bales:'inside the store',
  yard:'out in front of the store',cases:'by the crates outside the store',freight:'on the way down to the wharf',
  fisher:'at the end of the wharf',pier:'by the canoes at the wharf',dock:'on the wharf',
  fishBox:'down on the wharf',cleat:'out on the wharf',mill:'in the mill yard',
  sawyer:'at the trestles by the mill',planks:'by the stacks at the mill',
  smith:'at the anvil west of the green',fire:'outside the smithy',cart:'by the cart at the smithy',
  woodcutter:'by the block beside the well',carpenter:'by the shed south of the wharf',
  lumber:'between the wharf and the shed',farmer:'in the field north of the barn',
  barn:'by the red barn',gate:'at the field gate north of town',line:'by the washing line at the farm',
  forkFarm:'on the lane below the farm',back:'in the lane behind the smithy',turn:'on the orchard lane',
  post:'on the upper lane west of the smithy',cabbage:'by the cabbages on the west side of town',
  plots:'at the gardens south of the green',lower:'on the lane above the burial ground',
  grave:'at the burial ground',path:'on the garden lane',wash:'on the garden lane',westPath:'on the garden lane'
}
const tell:Partial<Record<Action,string>>={
  hammer:'Listen for the hammer.',saw:'You may hear the saw first.',hoe:'Look for the hoe.',
  chop:'Listen for the split of the wood.',fish:'Look for the tip of a rod.',
  sweep:'Look for a broom at work.',stitch:'Look for someone bent over a bit of sewing.',
  read:'Look for an open book.',cup:'I’d wager there’s a cup in hand.'
}

function whereabouts(name:string,roll:Neighbours){
  const first=name.split(' ')[0]
  const other=roll.find(r=>r.name===name)
  if(!other)return 'I’ve lost sight of '+first+'. Try asking again a little later.'
  const {action,home,goal,hidden}=other
  if(hidden)return 'I reckon '+first+' is home. Best leave the household in peace and try again later.'
  if(goal===home)return first+' may be on the way home. I’d catch up another time.'
  const place=haunts[goal]
  if(!place)return 'I couldn’t say where '+first+' has got to. Ask again in a little while.'
  if(action==='walk'||action==='basket'||action==='crate'){
    const load=action==='basket'?' with a basket':action==='crate'?' with a load':''
    return first+' may still be on the road'+load+'. I’d look '+place+' in a while.'
  }
  const hint=tell[action]
  return first+' should be '+place+'.'+(hint?' '+hint:'')
}

export function neighbour(person:Resident,roll:Neighbours){
  const [name,follow,reply]=circle[person.name]
  return {question:'Seen '+name+'?',answer:whereabouts(name,roll),follow,reply}
}
