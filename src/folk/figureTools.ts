import type {Action} from './types'
import {Cut} from './figureArt'

// Origin at the striking hand, +Y down the haft from grip to head, +Z to
// the edge. Carried loads use their centre instead. Share each mesh design.
const wood='#91552f', grain='#c1844d', dark='#553126', iron='#38373a', steel='#a39a89'
function tool(action:Action) {
  const c=new Cut()
  switch(action) {
    case 'hammer':
      c.bar(wood,[0,-.074,0],[0,.325,0],.042)
      c.bar(iron,[0,.321,-.103],[0,.321,.093],.088,.09)
      c.bar(steel,[0,.321,.08],[0,.321,.099],.09,.092)
      break
    case 'saw':
      c.bar(wood,[0,-.084,0],[0,.07,0],.047)
      for(const y of [-.078,.064]) c.bar(wood,[0,y,0],[0,y,.105],.035)
      c.bar(steel,[0,-.016,.092],[0,-.016,.67],.011,.136)
      c.bar(iron,[0,.045,.083],[0,.045,.675],.025,.023)
      for(let j=0;j<10;j++) c.bar(iron,[0,-.064,.118+.054*j],[0,-.093,.148+.054*j],.013,.026)
      break
    case 'chop':
      c.loft(wood,[[-.09,.032,.04],[-.052,.023,.027],[.56,.025,.03],[.601,.032,.04]],7)
      c.bar(iron,[0,.562,-.073],[0,.562,.087],.07,.118)
      c.bar(steel,[0,.558,.087],[0,.558,.13],.038,.16)
      break
    case 'hoe':
      c.bar(wood,[0,-.105,0],[0,1.295,0],.038)
      c.bar(iron,[0,1.256,0],[0,1.28,.152],.201,.031)
      break
    case 'sweep':
      c.bar(wood,[0,-.123,0],[0,1.12,0],.033)
      c.loft('#ba873f',[[1.042,.045,.042],[1.149,.083,.066],[1.325,.142,.1,0,0,.77]],14,.087)
      c.loft(dark,[[1.102,.073,.062],[1.141,.083,.066]])
      break
    case 'fish':
      c.loft(wood,[[-.21,.022,.025],[.14,.019,.019],[1.22,.012,.012],[1.95,.008,.008,.051]],6)
      c.loft(dark,[[-.093,.024,.026],[.205,.022,.022]],6)
      break
    case 'crate':
      c.bar(dark,[-.262,0,0],[.262,0,0],.316,.258)
      for(const s of [-1,1]) {
        for(let j=-1;j<=1;j++) c.bar(grain,[-.27,j*.086,.162*s],[.27,j*.086,.162*s],.077,.02)
        for(const a of [-1,1]) c.bar(wood,[.232*s,-.14,.18*a],[.232*s,.14,.18*a],.056,.029)
      }
      break
    case 'basket':
      c.loft(grain,[[-.148,.19,.118],[-.114,.221,.14],[.085,.247,.179]],14,.024)
      for(let j=0;j<=5;j++) c.loft(j===5?dark:wood,[[.046*j-.144,.21+.009*j,.132+.011*j],[.046*j-.129,.21+.009*j,.132+.011*j]],14)
      for(let j=-2;j<=2;j++) c.loft(j%2?'#973323':'#75833f',[[.063,.048,.046,.067*(j%2),j*.077],[.115,.05,.05,.067*(j%2),j*.077],[.146,.027,.03,.067*(j%2),j*.077]],7)
      break
    case 'cup':
      c.loft('#925733',[[-.08,.061,.064],[-.064,.067,.071],[.056,.072,.073],[.074,.074,.074]])
      c.loft('#44291c',[[.073,.064,.065],[.075,.066,.065]])
      c.loft('#d8994c',[[.035,.075,.076],[.05,.075,.076]])
      break
    case 'read':
      for(const s of [-1,1]){
        c.bar(dark,[0,-.028,0],[s*.186,.029,0],.024,.25)
        c.bar('#d8ba81',[0,-.005,0],[s*.176,.047,0],.029,.235)
      }
      break
    case 'stitch':
      c.loft('#ac5941',[[-.25,.065,.016,-.029,.015],[-.146,.141,.044,-.018],[.003,.126,.052],[.06,.063,.039]],14,.093)
      c.loft('#e6b473',[[-.219,.101,.029,-.027,.011],[-.203,.118,.035,-.024,.008]],12,.061)
      break
    default: return null
  }
  return c.geometry()
}

const library=new Map<Action,ReturnType<typeof tool>>()
export function prop(action:Action) {
  if(!library.has(action)) library.set(action,tool(action))
  return library.get(action)
}
