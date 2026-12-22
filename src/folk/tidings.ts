import {sticks} from '../changing/banks'
import {estimate} from '../high/estimate'
import {closedAt,plan,stops} from '../high/roads'
import type {Day} from '../survival/day'
import {trailMinutes} from '../survival/journey'
import {fishingSites,pool} from '../survival/fishing'

// Make reports on request, while the clock is stopped. The question and
// its second turn refer to the same conditions even for a slow reader.
function exchange(question:string,answer:string,follow:string,reply:string){
  return {question,answer,follow,reply}
}

function river(day:Day){
  const level=day.reach.level
  const b=day.changes.banks
  if(level>=closedAt)return exchange('Can I ford the river?',
    'The red bands are under. Keep out of the ford at Portage. Even the old road across Beaver Flats is drowned.',
    'Which way to Portage?',
    'Cross Sawyers’ Bridge and keep going up the river. Walk past the ford to the timber bridge, then double back on the west bank.')
  if(level>=.36)return exchange('How deep is the ford?',
    'Still fordable up at Portage, if you fancy a soaking. Watch the red bands when you get there. Under water, turn back.',
    'A dry way over?',
    'Go upstream a little way from the ford. I take the timber bridge even at this height. Saves me wringing out my socks.')
  if(b.left&&sticks(b,0,day.body.minutes-b.left))return exchange('What did the flood leave?',
    'The ford’s low again. I’d look for kindling where the river laid that pale seam of sticks across the bank.',
    'Which bank?',
    'West side at Portage. Look in the reeds a little downstream of the painted post. Take what’s still loose.')
  return exchange('How’s the river running?',
    'Low enough to wade at Portage just now. The old road through Beaver Flats is showing too, if you can follow the posts.',
    'And if the water comes up?',
    'If you lose the red bands, leave the flats by the bank you came on. Try Sawyers’ Bridge downriver.')
}

function road(day:Day){
  const {air}=day
  const path=plan(...stops.Alderwick,'Portage',day.reach.level)
  const light=air.daylightRemaining*60
  const walk=path?estimate(path,day):Infinity
  const woods=trailMinutes(day)
  const answer=air.hour<air.sunrise?'Wait for first light. You’ll need a good look at the river posts before you trust your weight to that bottom.':
    light===0?'In the dark? Sleep here. There’s a bed at the back of the inn and no toll for it.':
    walk>light?'You’d be walking in the dark before you reached the sign. I’d stay over and start at first light.':
    walk+woods>light?'Maybe to the sign, if you keep moving. You’d still have the west trail to walk in the dark. I’d pack a bedroll.':
    walk+woods+60>light?'A close thing. You might make the sign and the west trail in daylight if you go now. No time for fishing.':
    'By my reckoning, yes. Head out now and you’ve a fair chance of walking the west trail as well before dark.'
  return exchange('Can I reach Portage by dusk?',answer,'How would you go?',
    day.reach.level>=closedAt?'Sawyers’ Bridge first. With the ford drowned, keep on past it to the timber bridge. The sign’s on the west bank.':
    day.load>.8?'With that load? Pick the freight road if you’ve a day to spare. Past the farm, Fir Cathedral and White Meadow. Dry all the way.':
    'For speed I’d take Sawyers’ Bridge, then the low road to the ford. If the red bands go under, cross the bridge upstream.')
}

function fish(day:Day){
  const bend=fishingSites('crossing').find(site=>site.id==='fish-bend')!
  const p=pool(day,bend)
  const answer=p.icebound?'Ice has the bank in its teeth. Put your line away till it lets go.':
    !p.available?'That pool’s been fished hard. Give it a spell. I’d try another bend today.':
    day.reach.level>.68?'The current’s running fierce past the wheel. You can fish the bend, but I wouldn’t count on trout for supper.':
    p.difficult?'Hard going with a line just now. You might wait a long while between bites.':
    p.available===1?'It’s been picked over. There might be one left in the shade if you’ve patience.':
    p.rising?'Look for little rings out by the bend. There’s a good rise on. I’d go now, while it lasts.':
    'There are fish in the bend. I like to get there early, or just as the shadows come over the water.'
  return exchange('Any luck at Mill bend?',answer,'How do I get there?',
    'Go up the bank past the mill wheel. Keep the river to your right. There’s room to cast where the bank bends away.')
}

function shelter(day:Day){
  const cold=day.air.temperature<4||day.body.warmth<45
  return exchange('A roof out in the wilds?',
    'Beyond Old Burn there’s a lean-to at Mirror Ponds. Follow the cut road northwest. Look southeast of the junction there.',
    cold?'Is there heat up there?':'Any closer to Portage?',
    cold?'Just a roof and a bed. Take your own fire kit and a good coat. There’s a fire ring by the timber bridge at Portage.':
    'On the east bank, below the timber bridge, there’s a bed and a fire ring. Bring kindling.')
}

function weather(day:Day){
  const {air,body}=day
  const wet=body.wetness>50||air.rain>.16
  if(air.snowfall>.5||air.wind>.65)return exchange('Would you set out in this?',
    'I’d let it blow through. You’ll feel twice the bite of it up on the granite stair.',
    'If I have to leave?',
    'Keep to the trees. Put canvas over your bedding and carry extra billets. Wind will eat a fire down to coals.')
  if(wet)return exchange('How do I keep dry out there?',
    'Start with a dry bed. Put canvas up before you settle. A wet coat will rob you of warmth long after the rain goes by.',
    'And a wet coat?',
    'Get out of the wind and sit close to a good fire. I’d wait till the sleeves dry before tackling the heights.')
  if(air.fog>.4)return exchange('Any way through this murk?',
    'I keep to the freight road when I can’t see the far bank. Takes longer, but you never have to guess at a ford.',
    'What should I look for?',
    'The farm north of the green. Follow the road west from the grain, through Fir Cathedral and on to White Meadow.')
  if(air.temperature<4||body.warmth<45)return exchange('How do you keep warm?',
    'Keep your clothes dry and a fire close. The roof at the inn cuts the wind, but there’s no heat to be had from that stove.',
    'What about the high trail?',
    'I’d leave the granite stair for a milder day. The wind has a clean sweep across that stone.')
  if(air.hour<air.sunrise||air.daylightRemaining<2)return exchange('Too dark for the heights?',
    'I’d wait for first light. Those sharp bends in the granite stair are easy to miss once you lose the sun.',
    'Where does the stair begin?',
    'At the old Wintering Post, east of Portage. Take the rising trail behind the buildings.')
  return exchange('Fair day for the heights?',
    'Fair enough down here. Up on Three Sisters you can feel the wind change in the time it takes to tie a bootlace.',
    'A gentler way through?',
    'Try Birch Vale southwest of the Sisters. You’ll get more shelter among the white trunks.')
}

function woods(day:Day){
  const {gale,flush,pools}=day.changes.crossing
  if(gale)return exchange('Any damage in the woods?',
    day.body.minutes-gale.at<1440?'That blow’s brought down limbs all over. Look under the big trees for green needles on snapped wood.':
    'There’ll still be broken boughs lying about from that last blow. Look in the lee of the big trees.',
    'Can I cut them for fuel?',
    'Leave those boughs. For billets I’d look for fallen spruce with a pale split end in the woods about Portage.')
  const inSeason=day.air.day>=158&&day.air.day<=291
  if(flush&&inSeason&&day.body.minutes-flush<3*1440&&day.air.snow<.05&&day.air.temperature>=5)
    return exchange('Good time for mushrooms?',
    'That soaking was just the thing. I’d check a patch you picked a week or more before the rain.',
    'When would you look?',
    'Give it till the day after the rain. If there’s a second picking it’ll be small and gone in a few days.')
  return exchange('How’s the going inland?',
    day.air.snow>.25?'Snow’s lying deep among the firs. Hard to see a path under it. I keep the next bend of the road in sight.':
    pools>.36?'Still water in the hollows. Look for a dry shoulder above the road before you lay your blanket down.':
    'The freight road runs through a stand so thick the day goes dim at noon. We call it Fir Cathedral.',
    'Anything beyond the firs?',
    'White Meadow opens up north of there. Look for a chimney standing alone by the road. Stonecroft, or what’s left of it.')
}

export const reports={road,river,fish,shelter,weather,woods}
