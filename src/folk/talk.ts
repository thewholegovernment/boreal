import {wanted,merchants,money,type Merchant} from '../survival/market'
import type {Day} from '../survival/day'
import type {Resident} from './roster'
import type {Action,Trade} from './types'
import type {Topic} from './memory'
import {neighbour,type Neighbours} from './neighbour'
import {momentAt} from './moments'
import {voices} from './voices'
import {reports} from './tidings'
import {closedAt} from '../high/roads'

export interface Speaker {
  index:number
  person:Resident
  occupation:string
  action:Action
  right:boolean
  below:boolean
  bearing:number
}

type Report=keyof typeof reports
type Exchange=ReturnType<typeof neighbour>&{id:Topic}
const trades:Record<Trade,[Report,Report]>={
  smith:['road','weather'],sawyer:['river','woods'],porter:['river','road'],
  keeper:['shelter','road'],factor:['road','river'],farmer:['woods','weather'],
  fisher:['fish','river'],tailor:['weather','shelter'],carpenter:['river','shelter'],
  potter:['river','woods'],cook:['fish','woods'],woodcutter:['woods','shelter']
}

// A few people have different interests from others in the same trade.
const interests:Partial<Record<string,[Report,Report]>>={
  'Oren Finch':['road','river'],'Rafe Hall':['fish','weather'],'Joan Hall':['weather','river'],
  'Ines March':['road','weather'],'Simon March':['road','woods'],'Josie Cole':['woods','shelter'],
  'Elise Reed':['weather','woods'],'Lydia Finch':['shelter','woods']
}

const working:Partial<Record<Action,string>>={
  chop:'Stand this side of the block. That last piece flew halfway to the inn.',
  hammer:'Catch me between blows and we can hear each other.',
  fish:'Come round behind me. Don’t let your shadow fall on the water.',
  hoe:'Watch the little row by your boot. It’s taken long enough to come up.',
  saw:'Just a moment. I’ll lose the line if I look away.',
  stitch:'Go on, I can listen and sew at the same time.',
  sweep:'Mind the dust. Just getting into the corners.',
  read:'Give me a moment to mark my place.',
  cup:'Best part of the day, when you can put your feet up.'
}
const again:Partial<Record<Topic,string>>={
  river:'Back to ask about the ford?',road:'Still weighing that walk to Portage?',
  shelter:'Was there more you wanted to know about that roof?',
  weather:'Still wondering whether to set out?',fish:'Thinking about Mill bend again?',
  woods:'Heading back into the woods?',neighbour:'Did you find who you were looking for?'
}

const squall:Partial<Record<Trade,string>>={
  keeper:'Come away from the door. The wind’s got a terrible grip on it.',
  smith:'I’ll take the noise of my hammer over that racket on the roof.',
  sawyer:'We’ve boards to stack and here I am under a roof while they take the weather.',
  woodcutter:'Anything I leave on the block in this will be a devil to kindle.',
  factor:'If that shutter goes again I’ll be chasing pages halfway to the mill.',
  tailor:'That whistling under the eaves puts my teeth on edge.',
  cook:'When the sky goes that colour I always put an extra handful in the pot.'
}

function opening(day:Day,who:Speaker,subjects:Report[]){
  const {body,air}=day,{person,action}=who
  const last=day.conversations[person.name]
  const intro=voices[person.name].intro
  const welcome=last?'Good to see you again. ':''

  if(body.warmth<35&&body.wetness>45)return 'You’re shaking in those wet things. Get to a fire before the cold takes hold.'
  if(body.warmth<35)return 'Your lips are going blue. Find a fire and get those hands warm.'
  if(body.wetness>50&&day.sheltered)return person.trade==='keeper'?
    'You’re dripping all over my floor. Stay put a while and I’ll only have to mop it once.':
    'At least you’re out of the wind now. I’d give that coat a chance to dry.'
  if(body.wetness>50)return person.trade==='tailor'?'Your cuffs are dripping. You’ll want to dry that coat before the air cools.':
    'You’re soaked through. Come in under the crescent and get out of the wind.'
  if(body.fatigue>82)return person.trade==='keeper'?'You look asleep on your feet. We let the bed at the back on the left by the night.':
    'I’ve seen folk walk in their sleep, but never so far. Try the bed at the inn.'
  if(air.snowfall>.65)return 'Snow like this fills your tracks before you can turn round. I’d stay close to the green.'
  if(air.rain>.65||air.wind>.65)return squall[person.trade]??
    'Best let this blow itself out. There’ll be time enough for the road.'
  if(subjects.includes('river')&&day.reach.level>=closedAt)
    return welcome+(person.trade==='fisher'?'Too much water coming down for my liking. Mind the current.':
      'If you’re bound for Portage, leave the ford alone. The river’s over the marks.')
  if(day.load>.88)return 'That’s a fair load on your back. How far have you still to go?'
  if(!last)return intro
  const recent=body.minutes-last.at<720
  const callback=again[last.topic]
  if(recent&&callback)return callback
  const shop=(Object.keys(merchants) as Merchant[]).find(id=>merchants[id].keeper===person.name)
  if(shop){
    const bid=wanted(day,shop)
    if(bid)return welcome+'If you’ve any '+bid.name.toLowerCase()+' to spare, I’ll give you '+money(bid.price)+' apiece for the next '+bid.premium+'.'
  }
  if(air.hour>air.sunset)return 'Still abroad at this hour? Mind your step on the wharf after dark.'
  if(working[action])return (recent?'':welcome)+working[action]
  return recent?'Something else on your mind?':welcome+'How are the roads treating you?'
}

export function conversation(day:Day,who:Speaker,roll:Neighbours){
  const {person}=who
  const pair=interests[person.name]??trades[person.trade]
  const moment=momentAt(day,person.name,roll)
  const questions:Exchange[]=[
    {id:'personal',...voices[person.name]},
    {id:pair[0],...reports[pair[0]](day)},
    moment??{id:pair[1],...reports[pair[1]](day)},
    {id:'neighbour',...neighbour(person,roll)}
  ]
  const greeting=opening(day,who,moment?[pair[0]]:pair)
  function remember(topic:Topic){
    day.conversations[person.name]={at:day.body.minutes,topic}
  }
  if(!day.conversations[person.name])remember('hello')
  return {greeting,questions,remember}
}
