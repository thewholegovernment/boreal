// One small exchange that belongs to each speaker, wherever you meet.
// Live reports belong in the conversation builder. A memory or a piece
// of local knowledge should still make sense in a different season.
type Voice={
  intro:string
  question:string
  answer:string
  follow:string
  reply:string
}

export const voices:Record<string,Voice>={
  'Mara Vale':{
    intro:'Come as you are. We sweep twice a day.',
    question:'Could I stay the night?',
    answer:'See the crescent over the red porch? That’s the Moon. We serve supper at the bar and let beds by the night.',
    follow:'What do I owe you?',
    reply:'The price is posted inside. Beds are on the left. If you’re short of coin, there’s always a warm seat by the stove.'
  },
  'Tomas Vale':{
    intro:'You’ve the look of someone who’s had hardtack for supper.',
    question:'How do you keep trout?',
    answer:'For the road? I clean them while they’re fresh and smoke them over an outdoor fire, three at a time.',
    follow:'How long over the fire?',
    reply:'An hour and a half, with an extra billet if the wind’s up. I’ve lost a whole afternoon nursing a mean little fire.'
  },
  'Nell Vale':{
    intro:'I buy skins by the landing. Come between nine and five. The striped awning is mine.',
    question:'What goes under a wool coat?',
    answer:'Soft buckskin and dressed hare fur make a good lining. I like a little fur showing at the neck.',
    follow:'How long to sew one?',
    reply:'Allow the better part of an hour at the hide frame once both skins are dressed. Try it on before you leave.'
  },
  'Gideon Moss':{
    intro:'Gideon Moss. Weighing out provisions from eight to six, every day.',
    question:'Who’ll take my furs?',
    answer:'Nell Vale. Take the wharf road and look left just before the planks. She weighs up every skin herself.',
    follow:'Is it worth dressing them?',
    reply:'Aye. And if you’re after powder, the trader at Pine Bank gives two more charges for a dressed skin.'
  },
  'Ruth Moss':{
    intro:'A little softer, please. Sound carries over water.',
    question:'Where would you put a line?',
    answer:'I go upstream past the mill wheel. There’s a bend in the bank there where the trout rise close in.',
    follow:'What if nothing rises?',
    reply:'Give the pool a day or two if you’ve taken fish there lately. I fancy a little cloud and the first light of day.'
  },
  'Bastien Roy':{
    intro:'Ever hung a gate on a post that won’t stand true?',
    question:'Seen any good work upriver?',
    answer:'There’s a lean-to at Mirror Ponds, beyond Old Burn. I’d like to shake the hand of whoever split those roof boards.',
    follow:'Could I sleep there?',
    reply:'There’s a striped blanket laid out and a pair of snowshoes on the back rail. There’s no stove, mind.'
  },
  'Hector Bell':{
    intro:'I take repairs from seven till noon, then two till six. If I ask you twice, it’s the ringing in my ears.',
    question:'What’s the spare rim for?',
    answer:'The cart by the forge. Let the iron work loose and you’ll lose a wheel on the first rough hill.',
    follow:'Ever seen one come off?',
    reply:'Go up to the old skidway at Old Burn. There’s a wheel lying flat beside a cart, and the logs are still aboard.'
  },
  'Esther Bell':{
    intro:'You can scrub river clay from your hands. The cuffs take longer.',
    question:'Where do you look for clay?',
    answer:'Along a bank as the water falls. You can see just how high it came by the line of broken reeds.',
    follow:'What else washes up?',
    reply:'Kindling, sometimes. After a flood look for pale sticks in the reeds just downstream of the west gauge at the portage ford.'
  },
  'Abel Pike':{
    intro:'You’ll have to pardon the sawdust.',
    question:'How do I find the mill?',
    answer:'Walk east from the green toward the wharf. Just short of the planks, take the lane north to the stacks of boards.',
    follow:'What drives the wheel?',
    reply:'The current catches the paddles underneath. When ice takes the river I can hear Hector’s hammer clear across the yard.'
  },
  'Ada Pike':{
    intro:'I’ve dirt under every nail but the one I broke.',
    question:'Do chanterelles come back?',
    answer:'I give a picked patch a week, then wait for a good warm soaking. Next day there’s sometimes a little crop coming up.',
    follow:'Worth a walk out there?',
    reply:'If you go soon, yes. It’s a smaller picking, gone in a few days, and I’ve never had a third in one year.'
  },
  'Rose Pike':{
    intro:'I’d sooner unpick a seam twice than wear it crooked.',
    question:'How do you dress a skin?',
    answer:'Scrape it and stretch it on a frame. Once it’s dry, take a billet there and smoke it soft.',
    follow:'Will it dry in a day?',
    reply:'In fair weather a hare skin takes about eight hours. Give a deer hide twice that, and longer if the rain sets in.'
  },
  'Luc Cole':{
    intro:'Good to set a load down for a minute.',
    question:'How do you carry so much?',
    answer:'Two journeys, usually. I leave a cache by a fire ring on the first and pick it up on the way back.',
    follow:'Do you leave your bedding?',
    reply:'I take the bedding and leave the stones. Choose a spot you’ll know again, for one bend looks much like another at dusk.'
  },
  'Josie Cole':{
    intro:'What have you been eating out on the road?',
    question:'What do you put by first?',
    answer:'Berries, since once a bush is picked that’s your lot for the year. I dry six handfuls at a time on a rack outdoors.',
    follow:'Do they keep till winter?',
    reply:'In a cool larder, yes. I save a few dried ones for the hare boxes when the last fresh fruit is gone.'
  },
  'Henri Reed':{
    intro:'Henri Reed. That’s my block beside the well.',
    question:'Where’s the easy firewood?',
    answer:'In the woods about Portage, look for a fallen spruce with a pale, splintered end. Take a hatchet.',
    follow:'Must I haul it back whole?',
    reply:'Cut it where it lies. Make room for seven billets, kindling and tinder before you start.'
  },
  'Elise Reed':{
    intro:'I find a little walk settles my eyes after sewing.',
    question:'Where do you walk?',
    answer:'Down the lane south of the green, then west past the gardens. There’s a little burial ground behind a split rail fence.',
    follow:'Is there a way in?',
    reply:'Round to the south there’s a gap in the rails. Joan Hall walks there too, though we seldom meet.'
  },
  'Rafe Hall':{
    intro:'I can spare a word or two. Fish are patient creatures.',
    question:'Do you know Long Lake?',
    answer:'I know a canoe up on the west shore and a net hung out to mend. Go a few paces east of the net to fish the gravel.',
    follow:'How do I tell a bite?',
    reply:'A ring on the water will have you pulling too soon. Wait till the cork dips, then set the hook.'
  },
  'Joan Hall':{
    intro:'Do you ever wonder whose hands made the bowl you eat from?',
    question:'What catches a potter’s eye?',
    answer:'Old hearths. At Stonecroft in White Meadow you can still tell where the cook stood, though the roof’s gone.',
    follow:'How will I know the place?',
    reply:'Look just off the freight road for a stone chimney on the uphill side of a ruin. The sill’s worn smooth.'
  },
  'Oren Finch':{
    intro:'I know most of the road by the feel of it under a load.',
    question:'Which road for a heavy pack?',
    answer:'I take the freight road past the farm and through Fir Cathedral. It’s a long haul, but it keeps me out of the flats.',
    follow:'Where do you break the walk?',
    reply:'White Meadow. I look for dry grass off the track and choose a patch out of the wind before I unroll my blanket.'
  },
  'Lydia Finch':{
    intro:'If a hare asks, we’ve no cabbage left.',
    question:'Where do the hares run?',
    answer:'Look about the north end of Fir Cathedral. There’s a run by the larches, close to the freight road.',
    follow:'Any luck with a box trap?',
    reply:'A berry for bait and several quiet hours will do more than standing watch. I make my rounds at first light.'
  },
  'Kit March':{
    intro:'I can tell a deer print from a boot heel at quite a distance.',
    question:'Where do the deer feed?',
    answer:'I’ve seen a little herd in the grass by the old chimney in White Meadow. Stop a ways off and let your eyes settle.',
    follow:'How close can I get?',
    reply:'Depends which way the wind carries you. If it’s blowing from you to them, make a wide turn before you go any closer.'
  },
  'Simon March':{
    intro:'I bring the baskets down from the farm.',
    question:'Is yours the place up north?',
    answer:'Aye, just up the freight road. Heading out you’ll pass the red barn on your right and the farmhouse on your left.',
    follow:'Where does that road turn?',
    reply:'Beyond the fenced grain it swings west. Follow those bends far enough and you’ll come to Fir Cathedral.'
  },
  'Ines March':{
    intro:'I’m Ines. You may have seen my red blanket on the farm line.',
    question:'Wool or canvas for a journey?',
    answer:'I take both. I’ll sleep on wool under the stars if it’s fair, and put up the canvas over my bed if rain comes.',
    follow:'Is that enough in a storm?',
    reply:'It keeps the bedding dry. The fire’s out in the weather all the same, so lay in extra wood before you settle.'
  }
}
