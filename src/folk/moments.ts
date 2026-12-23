import type {Day} from '../survival/day'
import type {Neighbours} from './neighbour'
import type {Action} from './types'
import type {Place} from './lanes'

function moment(question:string,answer:string,follow:string,reply:string){
  return {id:'work' as const,question,answer,follow,reply}
}

// Brief openings in the ordinary conversation. Hearsay can point to
// someone out on a delivery, but shared scenes require both people there.
export function momentAt(day:Day,name:string,roll:Neighbours){
  function here(person:string,place:Place,action?:Action){
    const r=roll.find(a=>a.name===person)
    return r&&!r.hidden&&r.goal===place&&(!action||r.action===action)&&r.action!=='walk'&&r.action!=='basket'&&r.action!=='crate'
  }
  const at=(place:Place)=>here(name,place)
  const {air}=day
  switch(name){
    case 'Hector Bell':
      if(at('greet')&&here('Abel Pike','guest','cup'))return moment('What’s Abel laughing at?',
        'I told him a sawyer’s the only man who’d cut a plank short to save himself the trouble of carrying it.',
        'What did he say?',
        'That he’d have made me a longer bar to lean on, but he’d already cut the plank.')
      break
    case 'Abel Pike':
      if(at('guest')&&here('Hector Bell','greet','chat'))return moment('Why the grin?',
        'Hector’s been measuring this counter with his elbows. Says I’ve cut it short.',
        'Did you make it?',
        'I did. He’s at the end I had to trim because he put a hot iron down on it.')
      break
    case 'Rafe Hall':
      if(at('supper')&&here('Joan Hall','bench'))return moment('Is that one of Joan’s cups?',
        'I know it by the nick. I dropped it the day she gave it to me. Landed on my boot, thank heavens.',
        'Why bring it here?',
        'I like to see her turn it round so the nick’s away from my lip.')
      break
    case 'Joan Hall':
      if(at('bench')&&here('Rafe Hall','supper'))return moment('Does Rafe keep you waiting?',
        'I can set my kiln by him. The last cup of the day brings him in quicker than any bell.',
        'Why that particular cup?',
        'It was the first one I made with clay from this bank. He says he can taste the river in it.')
      break
    case 'Mara Vale':
      if(at('sign'))return moment('Why a crescent for the inn?',
        'When my mother kept it, she could never get a whole moon out of one board. So she cut away the split.',
        'Is that the same sign?',
        'Third one. Tomas has the first one in the kitchen. We hang onions from it.')
      break
    case 'Henri Reed':
      if(here(name,'supper','cup'))return moment('A break from the block?',
        'I count the good strokes till dinner and the misses after. Tells me when to quit.',
        'Do you ever lose count?',
        'Only when Tomas brings out a loaf. Then I seem to lose a good half hour as well.')
      break
    case 'Nell Vale':
      if(at('pelts')&&here('Luc Cole','fitting'))return moment('Measuring Luc for a coat?',
        'I need him to stand still long enough to see where his strap rubs. He keeps turning to show me.',
        'Where does it catch?',
        'Just at the shoulder. I’ll put the patch on the inside this time and see how long it lasts.')
      break
    case 'Luc Cole':
      if(at('fitting')&&here('Nell Vale','pelts'))return moment('Trouble with the coat?',
        'Nell says she’ll start charging by the stitch if I keep carrying the crates on the same shoulder.',
        'Will you change shoulders?',
        'I tried that once. Put a crate of Joan’s good bowls straight through a rotten plank.')
      break
    case 'Elise Reed':
      if(at('grave'))return moment('Shall I leave you a moment?',
        'Stay, if you like. The names are going off the boards. Sometimes another pair of eyes can make one out.',
        'Do you remember them?',
        'Some. I remember their coats better. There was a man here who always had a plum stone in his pocket.')
      break
    case 'Ines March':
      if(at('sign'))return moment('Have you come for market?',
        'All the way down from the farm. It’s a long walk with a basket that knocks against your knee.',
        'What do you bring back?',
        'News, mostly. They always ask me who came in off the river before they ask what I’ve brought.')
      break
    case 'Ruth Moss':
      if(at('bales'))return moment('What brings you to the store?',
        'Gideon wants a count before noon. The morning I brought nothing he made me come in to tell him so.',
        'What did he write down?',
        'One wet basket. I saw him put it in the book.')
      break
    case 'Gideon Moss':
      if(at('factor')&&here('Ruth Moss','bales'))return moment('Is that Ruth’s account?',
        'She’d have me put the weather in beside every catch. I’ve begun leaving a little room in the margin.',
        'What did you put today?',
        air.rain>.1?'Rain on the sill, rain in the basket. I’ll have to blot the page.':
        'I’ve left it to her. She’s a better hand at drawing clouds than I am.')
      break
    case 'Kit March':
      if(at('barn'))return moment('What’s in the barn?',
        'Hay by the doors and a stack of hurdles at the back. The mice have made a fine house under it.',
        'Do they get into the grain?',
        'Try as they might, Simon can always find a higher shelf.')
      break
    case 'Bastien Roy':
      if(at('planks'))return moment('Which board would you take?',
        'The one that lies flat when I lift the others off. The rest can wait another season.',
        'What’s it for?',
        'A gate that’ll swing with a nudge of the knee. You try opening one with both hands full.')
  }
}
