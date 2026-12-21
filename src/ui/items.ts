import type {Item,Stock} from '../survival/supplies'

// Original field studies in a 100-unit square. Broad silhouettes and a second
// layer of pen strokes keep the same plate useful at both journal scales.
const ink='392319', gold='d89e4c', light='ffdfa0', russet='a5552b', bark='703d25'
const iron='414448', slate='788382', edge='e9e7ce'
const path=(d:string,fill:string,stroke:string,width:number)=>
  '<path d="'+d+'" fill="'+(fill?'#'+fill:'none')+'" stroke="'+(stroke?'#'+stroke:'none')+'" stroke-width="'+width+'"/>'
const shape=(d:string,fill:string,w=1.8)=>path(d,fill,ink,w)
const wash=(d:string,c:string)=>path(d,c,'',0)
const pen=(d:string,c=ink,w=1.1)=>path(d,'',c,w)
const oval=(x:number,y:number,rx:number,ry:number,c:string,w=1.6)=>
  '<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="#'+c+'" stroke="#'+ink+'" stroke-width="'+w+'"/>'
const group=(transform:string,body:string)=>'<g transform="'+transform+'">'+body+'</g>'
const row=(n:number,draw:(i:number)=>string)=>Array.from({length:n},(_,i)=>draw(i)).join('')
const rivet=(x:number,y:number)=>oval(x,y,2.4,2.4,gold,1.25)+oval(x-.5,y-.7,1,.85,light,0)

function axe(short:boolean){
  const head=short
    ?shape('M21 13H45Q53 14 71 9Q77 24 73 45L52 40 51 32 43 29 21 30Z',iron)+
      wash('M23 14L45 15 67 11 66 19 42 26 23 21Z','696965')+
      wash('M62 12L70 10Q76 25 72 44L60 41Q64 28 62 12',slate)+
      wash('M67 11L71 10Q76 28 72 44L68 43Q72 27 67 11',edge)+
      pen('M27 16L45 16 59 14M56 36L58 30M53 37L55 31','bdbba7')
    :shape('M29 9L49 9Q59 10 74 5Q80 19 75 37L62 32Q51 27 39 26H29Z',iron)+
      wash('M30 10L49 10 68 8 68 16 51 21 30 15Z','706f67')+
      wash('M63 9L73 6Q80 19 74 36L62 30Q66 20 63 9',slate)+
      wash('M71 7L74 6Q79 21 74 36L70 34Q75 17 71 7',edge)+
      pen('M31 11L51 11 63 9M64 29L68 23M66 30L69 25','c7c5b6')
  return group(short?'translate(100) scale(-1 1) rotate(17 47 50)':'rotate(40 45 50)',
    shape(short?'M31 9L43 8Q41 53 44 68L48 82 32 86 29 82Q35 55 31 9Z':
      'M36 6L45 6Q42 56 45 79L48 94 36 97 33 94Q38 69 36 6Z','b9753d')+
    wash(short?'M39 28L42 28 42 70 35 84 39 65Z':'M41 19L44 19 43 72 39 91 41 61Z',bark)+
    pen(short?'M34 38V74M37 45L36 56':'M38 31V71L36 84M40 41V55',light)+
    shape(short?'M30 27H44L43 44 31 43Z':'M35 24L45 24V40L35 39Z',bark,1.4)+
    row(4,i=>pen(short?'M32 '+(31+i*3)+'l10 -1':'M36 '+(28+i*3)+'l8 -1','bd8054'))+
    shape(short?'M31 63L43 59 48 82 32 86 29 82Z':'M35 86L45 83 48 94 36 97 33 94Z',bark,1.35)+
    pen(short?'M33 66L42 63M33 71L43 68M32 76L44 73M32 81L45 78':'M36 88L44 86M35 91L40 89','cb8651')+
    head+pen(short?'M30 15L30 27M45 15L44 27M25 22H29':'M36 11V23M47 11L46 25',ink,1.45))
}
const knife=group('rotate(-42 50 50)',
  shape('M42 41L106 46Q91 60 66 60H42Z','b1b9ae')+
  wash('M47 43L102 47 72 51 47 52Z',slate)+
  wash('M47 55Q86 58 104 47Q90 60 68 59H47Z',edge)+
  pen('M50 45L85 47M52 48L68 48','565b55')+
  shape('M-4 43Q14 43 20 45L43 43V58Q21 56 1 60L-6 57Z',bark)+
  wash('M-3 44L18 46 39 44V49L-3 53Z',russet)+
  pen('M1 46L20 47M14 49L35 47','cf8e52')+
  pen('M-3 56Q11 54 27 55M21 53L36 51')+
  shape('M39 35H44L46 63 40 64 38 59 40 49Z',gold)+
  pen('M42 37L43 48M43 55V60',light,1.6)+rivet(4,51)+rivet(32,50))
// A tapered willow switch with a fixed line, cork float and feather fly.
const rod=
  shape('M9 87Q56 6 89 9C63 13 41 48 16 92Z',russet)+
  pen('M21 70Q49 23 77 12','f6c47c',1.8)+
  pen('M29 64L41 45M43 42L47 37',bark,1.4)+
  shape('M22 59L34 67 16 95 5 88Z',bark)+
  shape('M21 63L30 69 16 89 9 84Z','c98545',1.4)+
  row(5,i=>pen('M'+(11+i*2.5)+' '+(81-i*3.5)+'l9 3',bark,1.4))+
  pen('M12 83L23 66M23 61L32 67M8 88L15 92',light,1.5)+
  pen('M42 38L47 42M44 35L49 39M64 17L67 21M66 16L69 20M79 10L81 14M82 9L84 13',ink,2)+
  pen('M88 10C101 21 76 27 76 47Q77 63 64 77',ink,1.9)+
  group('rotate(12 76 45)',
    pen('M76 32V60',ink,3.6)+
    oval(76,45,7.7,10.8,'eee1b7')+
    shape('M68 45C68 30 84 30 84 45Q76 49 68 45Z','b73d21',1.5)+
    pen('M69 48Q75 52 83 48M73 53H79',bark)+
    pen('M71 43L73 38M71 49L73 51','fff1ce',2))+
  pen('M63 77C44 90 67 97 67 83L69 86',iron,2.5)+
  shape('M62 76Q57 76 47 64Q63 65 62 76Z',gold,1.5)+
  shape('M60 77Q48 79 43 71L54 72Z',russet,1.5)+
  pen('M59 74L51 68M58 76L48 74',light,1.5)+
  pen('M54 82L46 86M55 83L49 89M60 79L61 69M63 76L69 79',ink,1.7)+
  pen('M56 81L65 76',ink,5.9)+pen('M56 81L64 76','c14523',3.4)
const steel=group('rotate(-26 50 44)',
  shape('M8 39Q8 18 27 18H73Q92 18 92 39V56H8ZM19 44H81Q85 24 70 24H30Q15 24 19 44Z',iron)+
  pen('M11 36Q13 20 30 20H72Q85 20 88 32M12 46H89','aab2a5',1.8)+
  wash('M10 52H90V55H10Z','838e8d')+
  pen('M56 52L61 48M60 52L64 49M69 53L74 48','343434'))+
  shape('M21 61L25 50 49 46 63 57 79 70 69 85 42 90 20 79 16 70Z','665d50')+
  wash('M22 61L26 51 49 47 57 56 41 70 17 70Z','c3b38e')+
  wash('M41 71L57 55 77 70 65 68 43 88 31 82Z','8a9081')+
  wash('M43 87L64 66 77 70 68 84Z',iron)+
  pen('M26 53L43 49M23 60L33 56M42 69L54 57M47 79L57 69',edge,1.6)+
  pen('M25 68L33 64M39 69L47 62M22 73L26 78 39 84M56 83L69 77M62 82L68 80')+
  pen('M75 43L86 40M73 52L87 57M80 47L94 47','af641d',2.1)
const canteen=group('rotate(13 50 50)',
  pen('M20 56L23 26Q24 21 36 21H62Q75 21 78 29L80 50',ink,5.4)+
  pen('M20 55L23 26Q24 20 36 20H62Q77 20 78 29L80 50',russet,2.6)+
  shape('M41 30L43 7H55L58 32Z',bark)+shape('M40 12L56 11 57 17 40 18Z',gold,1.4)+
  pen('M42 14H52',light)+pen('M46 20V25',gold,2)+
  oval(53,58,36,35,iron)+oval(49,58,35,35,'65615a')+oval(46,58,31,33,iron)+
  oval(46,58,28,30,'b56c35')+
  wash('M20 54Q25 24 53 30L65 38Q34 39 27 74Z','d89548')+
  wash('M25 76Q60 90 70 45Q77 61 66 76Q46 96 25 76',bark)+
  pen('M30 34L30 82M41 29V87M53 30V86M64 36V80',bark,1.5)+
  pen('M26 46V64M33 59V36M44 32V48M55 43V34M66 54V65M35 68L34 73',light)+
  pen('M35 43L35 55M49 58V39M46 74V51M56 73Q62 66 58 50M26 68V74M38 74L37 81',russet)+
  pen('M18 44Q25 26 43 25M80 42Q84 54 82 60',edge,1.5)+
  rivet(17,57)+rivet(78,57))
const pot=
  pen('M13 48C14 -6 86 -4 87 49',ink,5.7)+pen('M12 46C13 -7 85 -4 86 43',slate,2.5)+
  shape('M19 60L25 68 19 87H12ZM75 65L80 59 88 87H81ZM47 76H54V94H47Z',iron)+
  shape('M15 37Q20 42 16 55Q14 85 49 85Q85 85 84 55Q80 44 85 37Z','383739')+
  wash('M19 52L30 55Q30 74 42 81Q19 77 19 52','636767')+
  wash('M35 54H55L47 79 39 76Z','494a49')+
  wash('M19 67Q52 94 82 56Q77 84 48 83Q26 81 19 67', '251f1e')+
  pen('M17 46Q45 60 83 46M21 57L24 66M26 57L28 61','959c94',1.8)+
  pen('M62 65L69 56M66 66L73 57M67 69L77 57M28 74L36 76')+
  oval(50,37,35.5,11.1,slate)+oval(50,37,31.4,7.8,'251f1e')+
  pen('M21 39Q29 47 64 45M47 28Q71 28 78 34',edge,1.6)+
  shape('M18 44L9 38 6 41 10 49 18 51ZM82 44L91 38 94 41 90 49 82 51Z',iron)+
  rivet(18,47)+rivet(82,47)
const coat=
  shape('M35 12L18 21 8 66 18 74 27 49 28 55 21 85 45 90 50 78 54 89 80 86 71 54 73 43 81 75 93 67 82 21 67 13Z','aa4220')+
  wash('M18 22L31 15 28 31 24 48 14 64 9 64ZM32 21L48 36 45 57 31 55ZM31 59L44 62 38 86 26 83Z','cb5d26')+
  wash('M70 29L77 41 81 64 72 45 70 56 60 53ZM53 60L71 58 77 84 70 84 59 70 59 86 55 86Z','74311d')+
  shape('M33 14L38 9 60 9 67 14 49 39Z', 'f2d59c')+
  shape('M34 13L38 8 60 8 66 11 52 23 48 25Z',bark)+
  wash('M37 13L40 11H59L63 12 48 22Z','e1c297')+
  pen('M41 12L48 19 56 13','ad6533',2)+
  shape('M29 16L35 11 48 25 45 33 34 27 39 21ZM50 37L54 23 66 11 72 17 62 21 64 27Z',gold,1.25)+
  shape('M7 63L21 68 19 77 5 71ZM79 66L92 60 95 70 81 75Z',bark)+
  pen('M28 27L26 45M73 27L73 43M50 37V78M31 71L33 61M19 47L22 40M15 60L17 54M74 35L79 41M59 68L66 72')+
  pen('M8 66L19 70M81 68L91 64M25 83L42 86M57 85L74 83M20 24L17 38M46 39V51',gold,1.8)+
  shape('M27 52Q50 57 72 51L73 60Q52 65 27 60Z',bark)+
  shape('M44 54H55V63H44Z',gold)+wash('M47 56H53V61H47Z',bark)+rivet(54,41)+rivet(54,49)
const satchel=group('rotate(-11 50 50)',
  pen('M13 51Q9 21 36 14Q78 3 88 41',ink,9)+pen('M13 51Q9 21 36 14Q78 3 88 41',bark,5.5)+
  pen('M13 37Q20 14 52 10M62 10Q75 11 83 26',gold)+
  shape('M8 39L18 34H84L91 40 89 80 79 89H22L8 75Z','572b19')+
  shape('M10 42H81L79 80 71 87H24L13 79Z','7d3a20')+
  wash('M17 66L65 73 71 85 25 85 18 78Z',russet)+
  shape('M8 36Q13 30 36 30L83 34 80 57Q78 65 65 65L25 68 12 61Z','ae5a30')+
  wash('M11 37Q12 31 39 31L81 35 79 42Q30 37 13 48Z','cf7f43')+
  pen('M12 37L15 59 26 64 67 61 76 57 80 36M18 69L19 76 25 82 44 82M73 69L75 77',gold)+
  pen('M19 44L32 43M16 50L19 49M60 58L72 53M67 52L74 49M85 46L84 66M23 72L28 73M59 74L69 72')+
  shape('M39 44H51V78L45 82 39 78Z',bark)+
  shape('M37 58L53 57V68H37Z',gold)+wash('M40 60H50V65H40Z',bark)+
  pen('M39 59L50 58M45 61V66',light,1.6)+rivet(45,49)+rivet(45,74))
// A folded blanket rolled tight under two worn straps. Pick out the
// bound edge and weave so it still reads as wool beside the spruce log.
function strap(x:number){
  return group('translate('+x+' 0)',
    shape('M0 27Q11 28 13 43Q16 60 6 71L-3 72Q7 61 5 46Q4 33 -7 28Z',bark,1.4)+
    pen('M-3 29Q8 34 8 49',russet,2.8)+pen('M-2 29Q3 32 5 37',gold,1.4)+
    shape('M4 47L15 46 15 55 4 56Z',gold,1.4)+wash('M6 49L13 48 13 53 6 54Z',bark)+
    pen('M5 48L13 47M10 51V55',light,1.6)+rivet(9,41))
}
const bedroll=group('rotate(-28 50 50)',
  pen('M37 32Q41 22 47 22L60 19Q70 17 73 29',ink,6)+
  pen('M37 32Q41 22 47 22L60 19Q70 17 73 29',russet,3.5)+
  shape('M18 29Q38 28 44 29L75 26Q96 25 96 46Q99 72 81 72L22 74Z','586b57')+
  wash('M21 31Q40 31 51 30L78 27Q88 29 91 36L84 34 64 38 33 40Z','91a082')+
  wash('M27 61Q63 65 84 56L95 49Q96 67 83 71L28 73Z','344940')+
  shape('M31 32Q49 33 58 31L86 29Q99 32 94 50L75 54 62 53 32 57Z','758975',1.3)+
  wash('M35 34Q62 34 84 30Q91 30 94 39L80 36 63 40 45 39Z','98aa8c')+
  pen('M36 45L92 40M36 52L92 47','f6d494',2.5)+pen('M38 48L92 43',bark,2)+
  pen('M50 35L61 34M55 59L65 57M75 33L83 32M83 56L90 54','d9dbb4',1.4)+
  pen('M52 67L60 66M56 69L64 68M83 62L90 59M85 64L89 62','293128')+
  strap(41)+strap(69)+
  oval(21,51,17,23,'374b42')+oval(20,51,15,21,'91a183')+
  wash('M6 47Q10 26 26 34L32 44 26 48 20 39 10 46Z','c7c39c')+
  pen('M9 66C30 76 41 41 23 37C7 32 4 60 18 61C27 63 28 46 21 45Q15 44 16 52',ink,2)+
  pen('M10 58Q19 70 29 58M11 46Q13 39 21 39M18 55Q22 57 22 50','ece3b4',1.7))
const canvas=group('rotate(-12 50 50)',
  shape('M10 43L38 24 88 31 80 71 54 86 9 72Z','866040')+
  shape('M10 57L42 47 87 56 88 67 58 84 11 72Z','d2aa70')+
  pen('M11 68L57 80 85 65M59 71L85 59M16 63L51 75',bark,1.4)+
  shape('M8 42L37 22 90 31 90 56 57 73 8 60Q5 56 10 51Z','b88f56')+
  wash('M9 43L41 47 57 53 52 65 32 59 10 55 12 51Z','e0bf88')+
  shape('M8 42L38 22 90 31 58 55Z','f3d9a1')+
  wash('M12 42L33 32 83 31 57 54 43 46Z','e5bf84')+
  pen('M9 47L52 57 50 62 13 53M57 55Q52 64 58 72M63 59L80 48 88 48M65 64L85 54','755137',1.35)+
  pen('M15 41L38 26 84 33M13 56L33 61M16 59L25 62M41 63L50 66M15 70L33 75','fff0be',1.7)+
  row(7,i=>pen('M'+(16+i*5)+' '+(41+i*1.28)+'l2 .55',bark))+
  shape('M14 29L17 23 94 38 96 43 90 45 19 31Z',russet)+
  shape('M21 19L24 14 92 47 95 54 88 53Z','a66332')+
  pen('M22 26L53 32M65 35L91 40M25 18L53 31M69 39L87 47',gold,1.8)+
  pen('M29 16L36 20M76 42L86 47M22 28L34 30',light)+
  pen('M22 77L21 44Q34 29 58 25M42 82L42 51Q52 34 78 29',ink,5.3)+
  pen('M22 77L21 44Q34 29 58 25M42 82L42 51Q52 34 78 29','ddb061',2.9)+
  pen('M16 47L27 50M37 50L47 55M39 52L36 60M46 51L51 60',ink,3.4)+
  pen('M16 47L27 50M37 50L47 55M39 52L36 60M46 51L51 60',gold,1.7)+
  rivet(22,48)+rivet(42,52)+rivet(53,52))
function billet(x:number,y:number,a:number){
  return group('translate('+x+' '+y+') rotate('+a+')',
    shape('M0 0L33 -26 49 -17 47 -1 19 23 0 20Z',bark)+
    wash('M1 0L33 -25 48 -17 18 7Z','e0a257')+
    pen('M8 0L32 -20M18 3L38 -16',light)+
    pen('M24 9L46 -10M27 14L43 1','bf7c45',1.7)+
    shape('M0 0L19 7 19 23 0 20Z','efb666')+
    pen('M2 15Q12 15 13 8M2 18Q15 18 17 10M7 6L8 11',russet))
}
const wood=billet(9,45,-7)+billet(43,58,-8)+billet(23,65,11)+billet(24,36,1)
const branches=group('rotate(-35 50 50)',
  shape('M20 41L62 45 80 35 83 37 65 51 13 47Z',bark)+
  shape('M12 68L44 52 69 38 95 35 95 42 72 44 17 74Z','8d542d')+
  shape('M6 53L30 54 54 47 82 48 93 55 89 61 78 55 57 54 29 63 6 61Z',russet)+
  shape('M14 32L34 43 51 43 78 65 72 70 49 49 32 49 10 38Z',bark)+
  pen('M16 35L34 46 49 45M10 56L28 57M61 60L72 68M68 51L80 51M83 39L92 38',gold,1.4)+
  row(4,i=>shape('M'+(39+3*i)+' 41l3 -1 3 18 -4 2Z','d2a063',1.1))+
  oval(12,35,3.2,4,gold)+oval(7,57,3,4,gold)+oval(14,71,3.3,4.5,gold))
const tinder=group('rotate(-14 50 50)',
  shape('M14 65L17 29 43 28 52 19 84 18 75 67 39 81Z','e9d49f')+
  wash('M16 63L19 40 39 33 51 23 65 23 45 51 77 40 69 63 35 77Z','be884e')+
  pen('M24 34L38 31M20 43L29 41M52 24H63M68 32L77 31M64 39L74 37M71 24H78M19 52L24 51',bark,2)+
  shape('M9 74Q8 58 33 52L57 46 77 34Q86 25 85 18Q103 48 77 66L35 83Z','d7984e')+
  wash('M19 73Q36 56 63 53L80 43 88 33Q86 55 68 61L40 76Z','f2bf75')+
  pen('M44 72Q67 57 73 58M75 55L83 46M22 68L39 61',bark)+
  shape('M28 38Q45 43 47 67Q45 96 19 85Q1 78 14 65Q25 58 32 70Q33 82 22 78L23 73Q26 72 22 69Q10 75 25 80Q48 80 28 38Z','e7b067')+
  pen('M18 82Q42 92 42 65M37 48L40 59',light,2)+
  pen('M45 85Q83 83 95 59M52 72L89 65M57 78L87 75M44 75L64 81',bark,1.4))
const log=group('rotate(-35 50 50)',
  shape('M18 28L80 27Q96 28 96 48Q96 70 77 70L18 72Z','67351e')+
  wash('M23 30L82 28 92 36 81 39 36 41Z','a56135')+
  wash('M33 45L94 41 92 48 34 53Z','894424')+
  pen('M35 34L58 33M66 31L80 31M40 41L61 39M60 54L78 52M42 64L61 61M72 60L87 58','cf8b50',1.8)+
  pen('M33 48L54 47M56 42L80 41M35 57L70 54M44 68L79 66M51 51L61 49')+
  shape('M52 32L55 23 64 24 62 32Z',bark)+oval(59,24,5,1.6,gold,1)+
  oval(20,50,17,22,bark)+oval(20,50,14,19,'eca95f')+
  pen('M24 64C9 69 6 38 18 35S36 54 25 61Q15 68 14 52C11 37 24 35 25 49S16 55 20 48',russet)+
  pen('M13 33L17 42M27 58L30 62M6 54L12 53'))
function leaf(x:number,y:number,a:number){
  return group('translate('+x+' '+y+') rotate('+a+')',
    shape('M0 0Q-20 -13 -1 -37Q16 -18 0 0','43623b')+
    wash('M-1 -34Q11 -19 1 -4Z','879248')+
    pen('M0 -3L-1 -28M-1 -17L-6 -21M0 -10L6 -16','d9bd72'))
}
const berries=leaf(35,45,-43)+leaf(48,41,5)+leaf(61,42,54)+
  pen('M19 74Q63 46 58 26M44 56L43 32M38 38L27 54','5d5328',2.2)+
  [[49,40],[24,49],[67,44],[82,57],[62,70],[20,71],[38,56],[55,56],[37,78]].map(([x,y],i)=>
    group('translate('+x+' '+y+')',
      oval(0,0,11,11,i%3?'a52b1f':'85251f')+
      oval(-2,-2,8.4,8.3,i%3?'d54826':'b6322b',0)+
      pen('M-7 -3L-4 -6','f9ad74',2.6)+pen('M1 -5L4 -1M1 -1L4 -5M2 0L3 -6',ink,1.6))
  ).join('')
function chanterelle(x:number,y:number,a:number,scale:number){
  return group('translate('+x+' '+y+') rotate('+a+') scale('+scale+')',
    shape('M-30 0Q-8 -3 10 -3L29 -8Q26 6 11 12Q-1 23 8 54L1 60 -7 58Q-10 53 -8 41Q-3 16 -15 11Q-30 6 -30 0','f0b553')+
    wash('M-12 9L-1 14 21 4Q-7 19 4 56L-4 55Q1 24 -12 9','ffd990')+
    pen('M-18 2Q-1 8 -3 36M11 1Q2 6 0 20M19 4L4 14M-7 1L-4 9M4 6L1 11M-7 48L-4 41M-7 51L-2 46','ab5922')+
    shape('M-31 -3Q-29 -19 -12 -15Q-1 -22 6 -16Q12 -14 20 -16Q35 -16 31 -6Q28 -2 19 -3Q12 -6 2 1Q-7 5 -14 1Q-20 -1 -23 3Q-31 8 -31 -3','d8811d')+
    wash('M-27 -6Q-26 -13 -17 -13L-8 -13Q-12 -9 -5 -7L7 -11Q14 -10 22 -14Q30 -14 29 -8L18 -7 7 -7 -5 0 -16 -4 -26 1Z','f4ae38')+
    pen('M-26 -7L-22 -11 -15 -10M9 -6L17 -9M-8 -3L-5 -2','ffe195',2.2))
}
const mushrooms=chanterelle(36,30,-19,.98)+chanterelle(68,49,24,.74)
function biscuit(x:number,y:number,a:number){
  return group('translate('+x+' '+y+') rotate('+a+')',
    shape('M-34 -4L-33 -12 -25 -18 -10 -18 -7 -19 27 -18 34 -13 34 14 27 19 9 20 7 18 -23 20 -31 18 -34 14Z',russet)+
    shape('M-34 -13L-28 -20 27 -20 34 -14 33 10 29 15 -26 16 -34 10Z','df9d4e',1.4)+
    wash('M-32 -10L-27 -18 27 -18 33 -12 31 -5 30 10 12 8 4 13 -26 12 -31 8Z','f2bf6d')+
    pen('M-32 1L-31 -10 -26 -16 7 -17M23 -16H27L31 -12',light,2.2)+
    pen('M-19 8L-24 15M31 3L25 2 23 7M9 -18L11 -12M-30 -6L-27 -4',russet,1.4)+
    row(15,i=>{
      const px=i%5*11-22,py=Math.floor(i/5)*10-12
      return oval(px,py,1.8,1.6,bark,0)+pen('M'+(px-1)+' '+(py+2)+'h2',light,1.6)
    }))
}
const bread=biscuit(53,34,15)+biscuit(46,62,-15)+
  oval(80,84,3,2,gold,1)+oval(73,87,1.4,1.2,bark,0)
function strip(x:number,y:number,a:number){
  return group('translate('+x+' '+y+') rotate('+a+')',
    shape('M2 0L4 -4 17 -6 38 -3 48 -4 60 -8 72 -6 75 -3 70 4 48 6 39 8 27 5 7 6 1 4Z','76331d')+
    wash('M4 -1L12 -5 40 0 66 -6 69 -3 43 3 7 4Z','a24b29')+
    pen('M6 -2L17 -3 31 0M25 2L47 1M56 -2L65 -5','d69459',1.6)+
    pen('M14 4L20 1M36 4L46 3M53 1L62 -2M69 -1L65 3'))
}
const dried=strip(7,49,-29)+strip(12,66,-38)+strip(14,43,2)+strip(21,71,-15)+strip(26,83,-34)+
  pen('M31 32L60 70M36 29L64 66',ink,4.4)+pen('M31 32L60 70M36 29L64 66',gold,2.1)

// Pantry goods. String, linen and the darker, wrinkled edges distinguish
// the preserves from the loose berries and golden caps in the field.
const driedHare=group('rotate(32 50 50)',
  pen('M48 23C8 3 85 -12 55 22',ink,5)+pen('M48 23C8 3 85 -12 55 22',light,2.6)+
  row(4,i=>group('translate('+(42+i*6)+' 22) rotate('+(17-i*10)+') scale(1 '+[.93,1.07,.87,.98][i]+')',
    shape('M-5 0L4 -2 5 14 10 28 7 41 9 54 5 64 -5 65 -10 51 -9 31 -6 26Z','6b311f')+
    wash('M-4 5L3 4 6 22 4 32 6 47 1 60 -6 54 -7 32 -3 22Z','bd5a29')+
    pen('M-3 12L-2 26 -5 33V46M1 27L3 39M-5 49L-3 54','f29e56',2)+
    pen('M3 26L-2 32M-4 44L3 37M2 50L-4 55M4 54L-1 58',bark,1.6)))+
  shape('M34 20L66 16 67 27 36 32Z','ad6940')+
  pen('M35 23L65 18M36 26L66 22M37 30L66 25',light,1.9)+
  pen('M43 17L55 31M56 18L46 30M50 24L68 40',ink,4.4)+
  pen('M43 17L55 31M56 18L46 30M50 24L68 40','e3a358',2.3))
function driedFruit(x:number,y:number,i:number){
  return group('translate('+x+' '+y+') rotate('+(i*23)+')',
    shape('M-6 -3L-2 -6 2 -7 6 -4 7 1 3 6 -3 5 -7 1Z',i%2?'922d28':'691f27',1.5)+
    pen('M-4 -2L-1 -4 2 -4','e89464',1.7)+pen('M-2 4L-2 0 1 1 4 -2',ink,1.35))
}
const driedBerries=
  shape('M12 31Q26 17 45 21L66 22 81 34 73 55 26 53Z',bark)+
  [[22,30],[34,23],[48,20],[60,24],[69,30],[23,37],[37,33],[49,35],[59,37],[47,28],[51,37]].map(([x,y],i)=>driedFruit(x,y,i)).join('')+
  shape('M15 39L72 39 69 49 81 68 78 76 55 87 24 83 11 76 14 62 23 50Z','976b45')+
  wash('M18 45L62 48 70 69 66 78 52 84 31 81 17 73 26 60 21 64 29 51Z','e1b379')+
  wash('M35 52L29 69 42 61 53 60 58 73 48 81 20 75Z','f3d799')+
  pen('M17 64L25 58M24 74L34 54M28 71L36 58M50 54L54 61M62 50L74 69M59 77L66 71M44 81L55 78',bark,1.5)+
  shape('M12 29L27 37 41 36 55 40 80 29 79 43 61 51 38 49 23 50 13 46Z','dfbb84')+
  pen('M14 33L24 40 30 39 37 39 55 43 74 35','ffebbd',3)+
  pen('M23 38L26 42M30 47L30 41M44 39L43 44M60 45L68 40M75 42L71 44',russet)+
  pen('M18 47Q39 57 73 47',ink,5)+pen('M18 47Q39 57 73 47','d5883f',2.5)+
  driedFruit(80,77,2)+driedFruit(65,84,1)+driedFruit(87,64,4)
const driedMushrooms=
  pen('M8 23C9 -4 43 6 39 34S89 98 93 49',ink,4)+
  pen('M8 23C9 -4 43 6 39 34S89 98 93 49',light,2)+
  [[28,27,-8],[66,29,24],[82,49,39],[20,55,-24],[43,52,6],[64,73,28],[27,77,-19]].map(([x,y,a])=>
    group('translate('+x+' '+y+') rotate('+a+')',
      shape('M-16 0L-9 -5 6 -6 14 -11 13 0 1 6 6 17 -4 19 -7 5Z','c7873a')+
      wash('M-11 0L1 -2 9 -4 -2 4 1 15 -2 16 -5 5Z',light)+
      pen('M-11 1L-6 4M7 0L-4 4 1 16M0 9L3 14',bark,1.2)+
      shape('M-19 4L-20 -3 -14 -9 -7 -9 -2 -14 6 -12 11 -16 17 -13 18 -7 11 -3 3 -4 -10 3Z','a15a25')+
      pen('M-17 0L-12 -6 -5 -5 0 -10 6 -8 14 -11','f0ad43',3.6)+
      pen('M-15 -4L-10 -5M3 -10L6 -9',light,1.7))).join('')+
  pen('M8 23Q8 28 17 39M9 50Q11 67 20 73M30 87Q44 99 61 84M80 67L91 51',ink,4)+
  pen('M8 23Q8 28 17 39M9 50Q11 67 20 73M30 87Q44 99 61 84M80 67L91 51',light,2)
const raw=group('rotate(-22 50 50)',
  shape('M8 49Q7 22 33 21Q55 19 71 35Q81 41 91 60Q99 84 74 84L47 80 21 80Q2 76 8 49','8f3125')+
  shape('M8 43Q10 22 30 21Q53 17 67 33Q91 46 91 60Q93 77 73 75L51 70 33 72Q2 76 8 43','e9bc8b')+
  wash('M12 42Q15 23 34 24Q55 23 57 34L40 47Q21 53 14 58Z','ba392b')+
  wash('M18 61L41 49Q52 47 66 69L43 66Q21 72 18 61','a83227')+
  wash('M48 47L62 34Q87 49 87 61Q87 77 68 69Z','c85036')+
  pen('M27 40L41 41 49 37M48 42L51 58M52 59L59 59M25 63L46 54M51 47Q66 52 80 63M17 47Q17 30 31 27','ecad8c',1.8)+
  pen('M13 74L26 77M63 77L76 79M84 76L81 79',bark))
const cooked=group('rotate(-22 50 50)',
  shape('M6 50Q6 32 28 24Q48 20 61 26L85 42Q95 50 92 64Q89 77 69 77L40 76Q8 81 6 50',bark)+
  wash('M9 49Q8 28 37 25Q55 21 68 34L86 46 89 54 73 52 58 58 25 54Z','b35b26')+
  wash('M20 40Q31 23 53 26L74 39 69 43 45 43 35 49Z','dc8238')+
  pen('M18 41Q22 28 37 27M27 43L44 34M41 39L49 36M80 59L87 58','fac170',2)+
  pen('M24 28Q16 41 30 52M39 25Q30 38 44 51M55 26Q46 35 59 48M69 35Q63 38 73 48','612d1a',3.4)+
  oval(30,56,23,21,'873721')+oval(30,56,19,17,'d9955b',1.3)+
  wash('M15 56Q19 39 36 43L44 51 43 62 33 69 24 65 19 66Z','b85b3d')+
  pen('M22 51L33 48M19 56L38 51M23 59L30 56M28 62L40 59M22 45L18 48','f8b478',1.8))

// Brook trout. Keep the tail and the swept back recognizable as the catch
// is opened out, roasted on a willow spit or tied for the smoke rack.
function tail(color:string,rays:string){
  return shape('M75 46Q85 44 98 32L95 47 99 59Q87 53 76 53Z',color)+
    pen('M80 47L95 37M81 49L93 44M81 50L94 53',rays,1.5)
}
const trout=group('rotate(-34 50 50)',
  shape('M33 36Q42 25 52 22L58 28 58 38ZM64 43Q72 34 75 37L74 45Z','6c7758')+
  pen('M40 33L51 25M46 33L54 27M52 33L56 30','d9c37e',1.6)+
  shape('M46 63L65 72 60 59M59 60L77 63 72 54','bd542e')+
  pen('M48 65L62 70M62 60L75 62','f4eacf',1.9)+tail('7f7250','e5aa60')+
  shape('M3 55Q19 32 39 33C59 32 66 44 82 44L81 53C66 53 55 69 31 67Q11 66 4 60L8 57Z','94a067')+
  wash('M10 49Q29 27 57 38L81 46Q60 45 43 43Q23 43 13 54Z','3d5d4f')+
  wash('M12 58Q25 50 44 50L78 50Q68 53 56 59Q35 69 12 58Z','d88b4a')+
  wash('M6 60Q28 65 52 57L74 52Q50 66 36 66Q14 66 6 60Z','f5dd9c')+
  pen('M22 41Q34 37 40 38L48 36M42 40L49 39 55 41M57 41L64 43M68 44L73 46','cfbe77',1.3)+
  pen('M37 47L45 46M51 46L65 48M43 62L53 59M65 53L76 51','f9e6a6',1.5)+
  [[31,45],[42,52],[47,43],[53,51],[60,45],[68,50]].map(([x,y])=>
    oval(x,y,2.4,2.2,'c7d7ab',0)+oval(x,y,1.45,1.45,'b4321a',0)).join('')+
  pen('M28 50h1M35 55h1M39 42h1M48 49h1M56 46h1M60 52h1M72 48h1',ink,1.7)+
  shape('M23 58Q30 54 45 67Q31 68 23 58Z','c4542c',1.35)+
  pen('M25 59Q34 65 41 66','fff3c0',1.6)+
  pen('M6 57L13 56 18 53M22 43Q30 53 20 59M22 56L19 58',ink,1.45)+
  pen('M7 53L12 48M21 44Q26 49 23 53M9 60L17 58','ffe4ae',1.4)+
  oval(16,49,4.5,4.4,gold)+oval(16,49,2.9,3,ink,0)+oval(15,48,1,1,edge,0))
const dressed=group('rotate(-27 50 50)',
  tail('526d59','dea465')+
  shape('M9 30Q42 7 81 45L80 53C62 76 26 85 8 67L15 50Z','456557')+
  pen('M14 31Q33 21 60 34M18 73Q38 80 68 62','c0c27d',2)+
  shape('M11 32Q42 14 80 46L78 52Q39 84 10 66L15 50Z','f9d691',1.5)+
  wash('M14 33Q39 18 75 45L17 48ZM17 51L75 52Q37 77 13 65Z','df7050')+
  pen('M17 49L78 48M17 51L76 50','a94129',1.7)+
  pen('M20 32L27 46M30 30L39 46M43 31L52 46M56 35L66 45M24 53L17 65M36 53L27 68M49 53L39 67M62 53L52 63','ffcca1',2.1)+
  pen('M18 36L22 44M30 38L35 45M43 38L48 45M31 54L25 64M44 54L38 62','b85436',1.2)+
  pen('M14 33Q23 28 34 28M12 67L21 70M56 62L67 58',edge,1.8))
const roastTrout=group('rotate(-31 50 50)',
  shape('M-7 49L93 48 108 44 109 48 94 52 -7 54Z',bark)+
  pen('M-5 51L7 50M96 49L106 46',gold,1.6)+tail('9a471f','de934a')+
  shape('M8 39C29 24 48 29 79 44L80 54Q42 77 10 64L13 56 8 54 10 49Z','843717')+
  wash('M10 41Q34 21 77 45L70 47 80 51Q41 66 11 54L14 50Z','cc6528')+
  wash('M13 39Q36 23 73 45L49 42 33 48 26 44 14 51Z','eda740')+
  pen('M16 38Q31 31 42 34M14 57L23 58M47 37L62 41M70 51L77 49',light,1.8)+
  pen('M24 37L34 55M37 35L47 54M51 38L60 52','662b17',4.6)+
  pen('M24 39L31 52M37 37L44 51M51 40L57 50','ffdf90',2.3)+
  pen('M17 62L31 65M43 62L51 59M56 59L65 55M15 45L17 43M20 48L22 46',ink,1.8))+
  pen('M29 36C18 28 33 23 23 15M41 31Q36 26 41 21M18 44Q10 37 17 32','865330',2.2)
function cured(x:number,y:number,a:number){
  return group('translate('+x+' '+y+') rotate('+a+') scale(.86 .84) translate(0 -50)',
    tail('71351e','c07939')+
    shape('M6 40Q35 25 78 45L80 53Q36 76 6 63L2 52Z','71301d')+
    wash('M7 41Q37 28 77 47L69 53 46 53 15 58 4 52Z','b9501c')+
    wash('M11 40Q38 30 70 45L35 43 22 47 8 48Z','df8531')+
    pen('M10 43L21 39 36 38M43 40L63 44M66 50L76 48M7 50L20 47','f6bd69',1.9)+
    pen('M19 58L47 53M25 62L43 59M20 53L46 47M47 55L64 51M68 55L78 51M8 60L14 61',ink,1.45)+
    pen('M12 56L34 51M51 46L58 46M23 58L31 56M18 62L26 64','dc8c46',1.45))
}
const smoked=group('rotate(-24 50 50)',
  cured(8,38,4)+cured(4,67,-5)+
  pen('M72 34C110 4 89 55 69 61M68 32L68 68M73 34L72 66M61 47L80 53M63 55L76 46',ink,5)+
  pen('M72 34C110 4 89 55 69 61M68 32L68 68M73 34L72 66M61 47L80 53M63 55L76 46','eab457',2.6)+
  pen('M68 34V42M72 58V65M75 32L84 27M65 49L71 51',light,1.5))

// Maple stock, narrow brass patch box, curled guard and iron lock, as on
// the woodsman's long gun. A single powder horn serves the spare balls.
const gun=group('rotate(-40 50 50)',
  pen('M32 53L102 53',ink,2.8)+pen('M32 53L102 53','b97746',1.2)+
  shape('M20 41L109 41 109 46 20 48Z',iron,1.5)+
  pen('M26 42L105 42',edge,1.1)+pen('M103 41V46M106 41V46M36 39V42',ink,1.8)+
  shape('M-6 43L8 42Q12 47 18 45L101 46V50L40 51Q29 56 18 53L-5 65Z','934321')+
  wash('M-4 44L7 43 11 46 19 47 31 47 15 50 -4 57Z','bd6631')+
  wash('M-3 60L21 50 39 49 37 51 29 53 17 52 -5 64Z','572917')+
  pen('M-2 46L7 45M1 55L16 48M44 48L97 48','ecb569',1.4)+
  shape('M-7 43L-4 42 -3 64 -6 65Z',gold,1.35)+
  shape('M-3 53L7 49 11 51 8 54 -2 59Z',gold,1.15)+
  pen('M-1 54L6 51M-6 43L-5 54',light,1.2)+
  shape('M97 45H102V51H97ZM99 41V38L101 41Z',gold,1.2)+
  row(3,i=>group('translate('+(41+i*26)+' 0)',
    shape('M0 51H5V55H0Z',gold,1.1)+pen('M1 52H4',light)))+
  pen('M25 53Q27 57 23 58M14 56Q19 53 21 58Q29 62 32 53',ink,3.8)+
  pen('M14 56Q19 53 21 58Q29 62 32 53',gold,1.9)+
  shape('M16 49Q18 45 23 45L35 46 32 51 22 52Z',slate,1.4)+
  shape('M21 48L18 42 22 35 20 32 28 34 29 38 24 38 23 42 26 47Z',iron,1.4)+
  shape('M30 44L34 37 36 38 34 46 28 46Z',slate,1.35)+
  pen('M22 36L27 36M19 41L21 39M32 43L34 39M26 48H31',edge,1.4)+
  oval(23,48,2.1,2.1,gold,1.2)+oval(31,48,1.15,1.15,light,.8))
function lead(x:number,y:number){
  return group('translate('+x+' '+y+')',
    oval(0,0,10.5,10.5,'454342')+oval(-2,-2,8,7.3,slate,0)+
    pen('M-8 -2Q-6 -8 -1 -8',edge,2.4)+pen('M5 5L7 2M1 7L3 6',ink,1.25))
}
const shot=
  pen('M26 24C57 4 85 20 80 52',ink,5)+pen('M26 24C57 4 85 20 80 52',russet,2.5)+
  shape('M7 30L36 15C41 47 57 54 87 49L89 57Q43 81 14 48Z','846342')+
  wash('M16 40L35 20Q41 54 76 52L72 59Q38 66 16 40Z','d5b875')+
  wash('M27 30L35 24Q41 50 64 52Q40 57 27 30Z','f0dda3')+
  pen('M20 38Q34 56 48 58M31 38Q39 50 49 52M38 59L48 62M66 54L75 53','faf1c9',1.45)+
  shape('M9 35Q26 30 36 18L40 28Q26 42 15 44Z',bark)+
  shape('M6 30Q19 15 35 15L37 20Q28 31 9 36Z',russet)+
  pen('M10 30Q19 21 33 17M13 38Q29 33 37 24',gold,1.7)+
  shape('M68 52L88 48 90 57 72 64Z',iron)+
  shape('M72 51L78 50 81 61 75 63Z',gold,1.4)+
  shape('M87 45L94 43 97 56 90 58Z',bark)+
  pen('M83 52H87M74 53L76 58M89 48L93 46',light,1.6)+
  rivet(28,35)+lead(34,68)+lead(56,69)+lead(44,80)
const hide=group('rotate(-17 50 50)',
  shape('M38 6L48 9 60 6Q62 24 82 16L90 27Q73 34 76 48L74 46Q71 62 89 72L80 86Q62 73 58 91L50 89 44 93Q34 75 19 87L11 75Q27 63 24 54L26 50Q26 34 11 29L17 17Q36 24 38 6Z','e4bd83')+
  wash('M40 9L48 10 59 8 65 24 81 20 85 27 68 35 70 46 66 43 69 57 81 76 64 69 63 76 57 72 52 88 46 83 43 87 36 70 30 77 29 70 16 77 30 60 32 46 28 48 32 35 16 24 36 25Z','b16635')+
  wash('M45 14L52 20 55 15 57 29 63 39 57 34 59 53 55 50 61 69 54 64 49 83 43 67 41 72 44 55 37 58 43 40 37 43 43 31Z','774026')+
  pen('M39 21L37 35M49 25L47 37M61 44L64 58M50 55L52 68M35 53L33 63M58 21L61 31',russet,2.5)+
  pen('M35 28L33 39M44 19L41 26M50 18L53 25M62 25L66 34M43 56L40 67M46 71L48 76M58 69L60 73M69 52L71 61','d59657',1.45)+
  pen('M18 27L22 29M22 25L30 30M30 40L29 47M71 34L76 30M78 26L83 23M17 75L24 70M27 71L30 67M75 67L85 74M80 77L74 72M42 80L46 88M56 80L56 87','fff1c7',2)+
  pen('M32 23L38 19M47 15L48 20M51 31L50 43M46 47L46 53M55 58L56 64M34 65L33 69M73 53L74 59M25 78L30 76',bark,1.4))
const pelt=group('rotate(22 50 50)',
  shape('M41 8L48 10 57 7 61 21 77 16 80 25 66 32 70 35 67 37Q69 55 77 67L74 66 81 77 75 86 64 79 60 84 58 81 54 91 47 94 40 84 37 86 33 81 23 85 17 75 25 63 20 66 28 49 29 33 17 24 22 16 37 22Z','f1e3bf')+
  wash('M44 11L51 13 56 11 58 23 73 22 60 30 64 47 61 45 70 67 65 63 70 76 57 72 56 81 52 76 47 87 42 74 34 78 35 70 25 76 36 53 32 57 37 37 33 40 33 28 23 22 40 25Z','b5a284')+
  wash('M48 17L54 30 56 28 54 44 58 42 61 60 55 55 55 65 49 61 44 74 43 56 38 59 44 43 41 44Z','78604e')+
  pen('M51 24L49 36M45 46L44 54M54 42L54 50M53 56L56 60M38 30L38 37M63 52L67 62','98856f',2.6)+
  pen('M45 18L43 26M52 15L54 21M58 27L61 36M37 42L34 51M46 55L41 65M50 63L48 72M33 61L30 70M61 52L62 59M70 60L72 67','dfccab',1.5)+
  pen('M21 23L29 28M23 74L30 66M27 76L32 71M32 45L31 51M60 30L65 26M65 46L66 52M69 64L73 73M42 78L46 85M56 68L58 73M50 78L50 87','fff9dc',2.3)+
  pen('M40 21L39 24M45 29L43 39M48 45L48 55M56 35L57 38M39 59L38 65M60 61L64 67M71 77L74 81M20 75L23 73','725844',1.4))
function haunch(roast:boolean){
  return group('rotate(-33 50 50)',
    shape('M56 43L84 45Q86 36 94 39Q101 43 96 50Q102 57 94 62Q86 65 84 55L58 57Z','d6b889')+
    wash('M66 46L86 47Q88 37 95 42L94 50 80 51 66 50Z','fdf0c6')+
    pen('M86 55L91 55M91 49L95 50M88 43L92 41','966238',1.4)+
    shape('M9 38Q13 20 34 22Q49 19 63 36L77 40 73 48 76 58 59 60Q46 79 26 76Q6 75 4 60L7 52Z',roast?'733118':'8d3024')+
    wash('M9 48Q13 23 30 24Q47 20 61 37L74 41 68 48 51 52 38 65 14 62 7 58Z',roast?'bd6025':'c55545')+
    wash('M13 40Q19 17 42 26L56 37 36 34 27 41 16 49Z',roast?'e49b3d':'e67b5c')+
    pen('M13 40Q18 25 31 26M48 33L55 39M59 51L69 48M10 66Q16 73 29 72',roast?light:'f6c194',2)+
    (roast?
      pen('M19 36L38 56M31 30L49 49M46 31L58 44',bark,4)+
      pen('M19 40L28 50M31 34L42 46M46 34L52 42',gold,1.9)+
      pen('M17 57L24 58M27 66L41 61M18 64L21 63M59 56L68 55',ink,1.6):
      pen('M8 51Q26 55 39 39L49 26M20 52Q39 54 51 66M36 43L60 45 72 43M62 46L51 52','f0b491',2)+
      pen('M15 47Q23 46 30 40M19 58L27 57 38 63M24 67L34 68M49 59L56 53','ec967c',1.7)))
}

// Trail gear. Broad turns of cord and the dark gaps between the slats
// keep the two sets distinct even in the smallest satchel cells.
const snare=
  shape('M10 90L40 22 41 9 46 7 47 23 64 8 68 12 49 33 17 88 8 95Z','aa6534')+
  wash('M12 89L42 24 43 12 45 23 31 57Z',gold)+
  pen('M23 72L31 56M43 18L44 30M52 24L64 12',light,1.8)+
  pen('M14 88L25 71M35 51L41 37M52 28L57 21',bark)+
  pen('M43 32C66 6 93 34 90 58C88 93 37 98 31 70C26 48 55 33 74 45',ink,6.4)+
  pen('M43 32C66 6 93 34 90 58C88 93 37 98 31 70C26 48 55 33 74 45',light,3.2)+
  row(4,i=>group('rotate('+(-9+i*3)+' 53 56) translate('+(-3*i)+' '+(-1.6*i)+')',
    pen('M32 52C34 28 70 20 79 47S37 91 32 52Z',ink,7)+
    pen('M32 52C34 28 70 20 79 47S37 91 32 52Z','d3954a',4.35)+
    pen('M33 48Q39 28 59 32M69 68Q82 61 78 47',light,1.7)))+
  pen('M25 42C31 11 63 30 57 51Q53 67 33 61M70 47L83 42 83 55 72 59',ink,5.6)+
  pen('M25 42C31 11 63 30 57 51Q53 67 33 61M70 47L83 42 83 55 72 59',light,2.6)+
  row(3,i=>shape('M'+(21+i*3)+' '+(57-i*2)+'l3 -2 10 16 -4 2Z',i===1?gold:light,1.35))+
  pen('M51 24L55 34M47 24L50 31M41 44L43 49M80 73L85 76M61 85L61 89',bark,1.6)
const boxTrap=group('rotate(-5 50 50)',
  shape('M8 29L40 15 92 36 91 72 58 87 7 65Z','392a1c')+
  row(7,i=>group('translate('+7*i+' '+(i*2.87)+')',
    shape('M10 34L14 36 13 66 9 64Z','c18148',1.2)+pen('M11 36L10 59',light)))+
  row(4,i=>group('translate('+7*i+' '+(-i*3.22)+')',
    shape('M62 50L66 48 65 83 61 84Z','965635',1.4)+pen('M63 52L62 79','d58d41',1.5)))+
  shape('M6 58L58 79 92 64 93 72 58 88 6 66Z','99512c')+
  pen('M9 61L55 80M62 80L89 68',gold,1.7)+
  row(3,i=>group(['translate(7 30)','translate(54 49)','translate(86 35)'][i],
    shape('M0 1H7L6 37H0Z',i===2?bark:russet,1.5)+
    shape('M0 28L7 29 7 34H0Z',iron,1.4)+rivet(3.5,31)))+
  shape('M6 27L41 12 94 33 58 49Z',bark)+
  row(7,i=>group('translate('+7.2*i+' '+i*2.8+')',
    shape('M8 27L40 13 44 14 13 29Z','d09a5e',1.15)+pen('M15 25L34 17',light)))+
  shape('M5 26L58 46 95 31 95 39 59 55 5 33Z','bb7442')+
  pen('M7 28L58 48 93 33M9 31L31 39',light,1.55)+
  shape('M14 30L20 32 20 43 14 40ZM43 41L49 43V54L43 51Z',iron,1.4)+rivet(17,37)+rivet(46,48)+
  pen('M13 25L17 17 45 28 42 36',ink,6.4)+pen('M13 25L17 17 45 28 42 36','a96632',3.2)+
  row(4,i=>pen('M'+(25+i*3)+' '+(18+i*1.16)+'l-2 6',light,2.1)))
const leather=group('rotate(-24 50 50)',
  shape('M8 46Q4 35 17 29L81 30Q92 35 89 56L95 77Q86 71 78 74L73 80 66 77 55 79Q38 72 28 79L17 75 5 81 9 62Z','b9723e')+
  wash('M9 62L80 49 86 58 93 74Q84 69 78 73L72 76 61 74 54 77 38 72 18 71 7 78Z','eab362')+
  shape('M16 60L82 42 86 56 83 62 87 68 74 65 65 69 56 65 43 68 34 65 22 70 15 67 8 69Z','8a4526',1.25)+
  shape('M20 22L74 20Q94 18 94 39C94 62 80 57 67 60Q53 63 42 59L18 62Z','cd7c3b')+
  wash('M22 24L75 22Q90 21 92 33L67 36 59 32 56 38 34 36 24 39Z','f0b964')+
  wash('M25 53Q63 54 90 43Q91 56 74 56L49 59Z','af5d2a')+
  shape('M36 41Q35 67 17 61C-2 54 2 22 21 22Q36 21 36 41Z','a8522d')+
  pen('M11 54C-5 26 26 15 31 37C35 58 13 63 12 43C12 30 27 30 24 44Q22 50 19 44',ink,6.1)+
  pen('M11 54C-5 26 26 15 31 37C35 58 13 63 12 43C12 30 27 30 24 44Q22 50 19 44',light,3.6)+
  pen('M30 26L59 24M37 33L45 32M63 25Q86 22 89 31M44 69L51 71M70 71L75 69M16 70L11 73',light,1.8)+
  pen('M50 22Q65 44 48 61M55 22Q69 39 54 61M57 45L75 60M57 45L39 64',ink,4.9)+
  pen('M50 22Q65 44 48 61M55 22Q69 39 54 61M57 45L75 60M57 45L39 64','a76134',2.8)+
  oval(59,45,5,4,gold,1.4)+pen('M56 47L61 42',bark,1.55))
const fur=group('rotate(17 50 50)',
  shape('M17 30L74 26 77 40 87 50 86 61 95 71 89 71 94 76 80 75 72 81 68 78 54 83 53 79 37 84 29 80 17 84 18 78 6 79 14 67 9 69 13 54Z','a5835c')+
  wash('M19 38L74 33 78 55 90 69 82 67 87 73 76 72 72 78 69 73 57 80 60 73 41 78 44 75 29 79 17 76 9 78 20 61 14 64Z','f3e6cc')+
  wash('M18 48L78 44 80 61 71 56 67 68 61 64 54 74 51 67 45 71 43 65 29 73 30 65 21 69 24 60 16 63Z','bfaa8a')+
  shape('M23 17L78 16 88 23 87 29 92 34 90 37 93 41 90 54 83 57 76 56 63 60 61 57 54 61 45 58 37 61 15 54Z','e8dcc1')+
  wash('M24 18L76 18 87 24 85 32 88 37 79 31 78 38 71 29 62 32 52 27 49 31 40 26 39 30 27 27Z','fff7e2')+
  wash('M25 40L43 31 45 39 56 34 55 41 63 34 67 41 72 37 78 43 82 39 88 47 78 50 66 48 68 51 60 49 51 56 43 54 32 56Z','ad9374')+
  shape('M18 15L30 19 29 22 36 27 35 34 39 44 35 43 32 53 27 58 21 56 14 58 13 56 7 50 6 42 9 35 6 34 10 28 11 21Z','f9efd9')+
  oval(21,38,11.8,15,'dfb783',1.5)+pen('M14 33C21 13 37 39 24 48Q15 54 14 39Q14 27 22 35L21 40',bark,2.7)+
  pen('M40 30L46 25M38 44L46 38M52 32L60 25M69 34L78 27M75 40L82 34M49 68L39 74M66 63L61 70M24 65L16 73M76 62L80 66',light,2.4)+
  pen('M42 47L48 42M51 38L56 34M62 42L66 38M71 44L75 40M48 50L52 46M77 49L82 46M19 63L14 69M57 70L55 75M40 67L32 71M74 66L75 70',bark)+
  shape('M45 16L52 15Q66 37 55 60L46 59Q59 38 45 16Z',bark,1.55)+
  pen('M49 17Q61 39 50 58',gold,1.6))
const lining=
  shape('M17 15L36 8 62 9 82 18Q70 42 87 48L88 79 62 91 49 83 39 91 11 80 14 46Q27 42 17 15Z','8e4928')+
  shape('M28 15L37 11 60 12 73 17 58 44 46 48Z','665542',1.5)+
  wash('M29 16L40 13 48 18 52 14 60 18 70 16 59 32 58 26 53 36 49 31 44 34 40 26 38 30Z','d5be99')+
  shape('M21 17L31 13 47 46 49 81 39 87 16 76 18 53Q36 47 21 17ZM68 14L78 19Q64 44 82 54L82 76 60 86 53 80 54 47Z','d58a43',1.5)+
  wash('M24 17L30 15 41 42 32 43ZM28 50L44 48 42 77 22 71 18 54ZM57 48L68 43 73 54 78 56 78 72 59 79Z','efb46b')+
  pen('M18 51L20 74 40 84M80 50L79 74 60 83M29 54L25 55M31 58L25 59M63 71L65 64M67 69L69 64',bark)+
  shape('M25 13L36 6 42 22 43 20 50 38 55 26 57 27 63 7 76 16 67 22 68 24 63 26 64 30 55 45 57 49 54 56 56 63 54 70 55 80 50 85 44 82 45 71 43 68 46 56 44 50 45 45 35 32 36 28 30 25 32 23Z','faedd0')+
  wash('M29 15L36 9 38 18 35 16 38 25ZM71 16L65 11 61 25 64 19ZM47 47L49 40 51 50 49 65 47 72Z','bfa382')+
  pen('M35 13L37 18M38 23L40 29M63 14L61 22M60 25L56 33M40 35L43 40M52 53L50 60M52 68L49 77','927056',1.35)+
  pen('M40 49H60M40 66H60',ink,4.6)+pen('M40 49H60M40 66H60',bark,2.5)+
  rivet(41,49)+rivet(41,66)+rivet(60,49)+rivet(60,66)

const art:Record<Item,string>={axe:axe(false),hatchet:axe(true),knife,steel,canteen,pot,rod,trout,dressed,roastTrout,smoked,
  snare,boxTrap,leather,fur,lining,driedHare,driedBerries,driedMushrooms,
  gun,shot,hide,pelt,hare:haunch(false),roastHare:haunch(true),
  coat,satchel,bedroll,canvas,wood,branches,tinder,log,berries,mushrooms,bread,dried,raw,cooked}
export function illustration(item:Item){
  return '<svg class="item-art" aria-hidden="true" viewBox="0 0 100 100" stroke-linecap="round" stroke-linejoin="round">'+art[item]+'</svg>'
}

// A pair of posts with up to four nights of split wood between them.
// Each billet shows its end grain. The empty rails stay visible.
export function woodpileStudy(count:number){
  const post=(x:number)=>group('translate('+x+' 0)',
    shape('M-4 15L-1 12 4 14 3 70H-3Z',bark,2.2)+
    pen('M-2 16L2 15M-1 18V60',gold,1.7))
  const logs=row(Math.min(count,16),i=>{
    const x=19+(i%4)*17,y=61-Math.floor(i/4)*14
    return group('translate('+x+' '+y+') rotate('+[2,-4,4,-1][i%4]+')',
      shape('M-8 -6L1 -12H15L17 0 8 6 -8 6Z',bark,2)+
      wash('M-8 -6L1 -11H14L7 -5Z','c17a3d')+
      shape('M-8 -6L6 -7 8 4 -6 6Z',i%3?'e7a149':'ffc46a',1.8)+
      pen('M-4 2Q2 3 3 -4M-5 -5L-3 -2',russet,1.5))
  })
  return '<svg class="item-art" aria-hidden="true" viewBox="0 0 100 78" stroke-linejoin="round" stroke-linecap="round">'+
    wash('M0 71L24 65 50 68 77 64 99 71 73 74 37 73 11 75Z','b48c56')+
    shape('M8 66L16 60H93L86 71H8Z',russet,2)+
    pen('M12 68H62',gold,1.6)+post(7)+logs+post(85)+'</svg>'
}

// The shelf under the cabin window. Only draw the foods on this shelf.
// The striped cloth and empty basket identify the larder even when bare.
export function larderStudy(stock:Stock){
  const crock=(x:number,c:string,glaze:string)=>group('translate('+x+' 62)',
    shape('M-8 -19Q-16 -13 -9 -1Q0 2 9 -1Q16 -13 8 -19Z',c,1.4)+
    pen('M-8 -13L-8 -7M-6 -14L-6 -12M-6 -4H5',glaze,1.7)+
    shape('M-11 -17L-8 -22 6 -22 11 -18 10 -14 4 -16 0 -15 -8 -16 -11 -14Z','f9e5b8',1.2)+
    pen('M-10 -19Q1 -17 10 -19M-6 -21H5',bark,1.6))
  const pins=([['dried',1],['driedHare',1],['dried',5],['smoked',1],['smoked',4],['smoked',9]] as const).map(([k,n],i)=>
    group('translate('+[18,33,48,145,161,177][i]+' 8)',
      (stock[k]<n?'':pen('M0 0V9',bark,1.4)+
        (k==='smoked'?group('translate(0 33) rotate(-90) scale(.31) translate(0 -50)',
          cured(0,50,0)+oval(8,51,3,3,ink,0)):
          group('translate(0 20) rotate('+(i===0?8:-6)+')',
            oval(0,0,6,k==='dried'?15:11,k==='dried'?'9b3825':'cc7135',1.35)+
            pen('M-3 -5V3M-5 -8L4 -7M-4 8L5 6',light,1.4))))+rivet(0,0))).join('')
  const tied=(['raw','hare','cooked','roastHare'] as const).map((k,i)=>stock[k]?
    group('translate('+(42+16*i)+' 84)',
      oval(0,0,8,9,['ae4124','e1845d',bark,russet][i],1.3)+pen('M-6 -3L6 5M-3 -7L1 -6',light,2)):'').join('')
  const fish=(['trout','dressed','roastTrout'] as const).map((k,i)=>stock[k]?
    group('translate(109 '+(86-7*i)+')',shape('M0 -4L11 -1Q34 -9 49 0Q33 8 11 2L0 5 3 0Z',
      [slate,'e58764','d58a42'][i],1.2)+oval(42,0,1.6,1.6,ink,0)):'').join('')
  return '<svg class="bk-frame" aria-hidden="true" viewBox="0 0 196 109" stroke-linejoin="round" stroke-linecap="round">'+
    wash('M3 101L56 98 49 96 165 98 145 100 191 101 165 103 21 103Z','b48c56')+
    shape('M60 6H132V54H60Z','d6dece',2)+
    wash('M61 38L80 19 94 27 108 14 131 34V53H61Z','96a7a0')+
    wash('M62 37L80 19 84 30 78 27ZM88 33L108 14 123 29 109 23 111 28 105 24Z','fdf2d8')+
    row(9,i=>group('translate('+(66+i*7.5)+' 51) scale('+(i%3===1?1.14:.78)+')',
      wash('M0 -22L-3 -13 -1 -14 -5 -7 -2 -8 -6 0H6L2 -8 4 -7 1 -15 3 -13Z','435344')))+
    shape('M58 3H62V51H58ZM130 3H134V51H130ZM94 4H97V51H94ZM61 27H131V30H61ZM55 51H137V55H55Z','99552c',1.15)+
    shape('M9 3H188L187 9H9Z',russet,1.4)+pen('M11 5H56M67 5H166',gold,1.6)+pins+
    shape('M24 64H171L170 103H164V98H31V103H24Z',bark)+
    wash('M32 68H163V92H32Z','482c20')+tied+fish+
    shape('M26 91H170V97H26ZM20 60L26 56H169L176 61V68H20Z','b67540',1.35)+
    pen('M21 61H173M31 93H140M27 69V89M168 69V88',gold,1.55)+
    pen('M21 63H143M99 66H157M31 96H87M56 94H135M36 64H83',bark)+
    shape('M68 56H106L107 78 66 77Z','ffe1a4',1.25)+
    pen('M72 57L71 76M101 57L102 77','475766',2.4)+
    oval(46,47,17,4,bark,1.15)+
    (stock.berries?group('translate(29 33) scale(.25)',berries):'')+
    (stock.mushrooms?group('translate(42 34) scale(.21)',mushrooms):'')+
    shape('M28 47Q46 52 64 47L59 60Q46 64 33 60Z','d79242',1.6)+
    row(3,i=>pen('M'+(30+i)+' '+(51+i*3)+'q16 5 '+(32-2*i)+' 0',bark,1.35))+
    row(6,i=>pen('M'+(31+i*6)+' 49l'+(4-i*1.6)+' 11',light,1.3))+
    row(Math.min(7,stock.bread),i=>group('translate(86 '+(59-i*3.1)+') scale(.36 .14)',biscuit(0,0,i%2?4:-4)))+
    (stock.driedBerries?crock(124,'475870','a4c6bf'):'')+
    (stock.driedMushrooms?crock(151,russet,gold):'')+'</svg>'
}

// An ink landscape for the work page. The front poles and loops belong to
// the same frame as the stretching study, with the hide between the rails.
export function frameStudy(kind?:'hide'|'pelt'){
  const fir=(x:number,y:number,size:number)=>group('translate('+x+' '+y+') scale('+size+')',
    wash('M0 -61L-6 -44L-3 -45L-11 -32L-5 -34L-16 -19L-9 -21L-20 -7L-3 -10L-2 0H2L2 -11L19 -8L9 -22L15 -20L6 -36L11 -33L3 -47L7 -45Z','49543b')+
    pen('M-1 -50V-14M-4 -39L1 -42M1 -33L9 -24M-2 -25L-12 -14M2 -19L8 -15',light,1.45))
  const strut=(x:number)=>group('translate('+x+' 0)',
    shape('M-14 99L7 90L12 92L-8 102L-14 101Z',russet,1.3)+
    shape('M-2 94L-3 7L1 6L3 95Z',bark,1.35)+pen('M-1 10V86',gold,1.1)+
    pen('M-9 98L0 82L8 91',ink,4.5)+pen('M-9 98L0 82L8 91','c58a49',2.1))
  const bar=(y:number)=>group('translate(0 '+y+')',
    shape('M68 0L141 -1L142 3L68 4Z','aa6435',1.45)+pen('M77 1L139 0',gold,1.2)+
    row(2,i=>group('translate('+(i?136:74)+' 0)',
      shape('M-5 -3L4 -4L5 5L-5 6Z',gold,1.3)+pen('M-3 -2L3 0M-3 1L3 3M-3 4L3 -2',bark))))
  const cords=kind==='pelt'?'M74 28L96 34 94 16M136 28L115 34 117 16M74 60L96 58 94 75M136 60L115 58 117 75':
    'M74 30L88 30 88 16M136 30L122 30 122 16M74 59L88 58 88 76M136 59L122 58 122 76M105 16V25M105 66V76'
  const skin=kind?pen(cords,bark,1.5)+group(kind==='hide'?'translate(79 18) scale(.52) rotate(17 50 50)':
    'translate(85 24) scale(.4) rotate(-22 50 50)',kind==='hide'?hide:pelt):''
  const trees=fir(35,88,.92)+fir(23,93,.62)+fir(177,91,1.18)+fir(156,88,.77)+fir(194,91,.66)
  return '<svg class="bk-frame" aria-hidden="true" viewBox="0 0 210 110" stroke-linejoin="round">'+
    '<g opacity=".45">'+wash('M2 92L15 84L53 77L88 82 125 79 167 85 191 84 204 94 164 89 117 92 72 88Z','85805b')+
    pen('M12 65L43 40 69 53 111 26 135 41 148 35 199 75M35 55L46 45 63 57M45 45L36 60M131 48L151 39 183 73M14 91L29 87 52 87M171 93L194 94','986f45',1.4)+trees+
    '</g>'+pen('M55 97L38 95 45 96M48 101L76 98M132 100L176 96 166 95M90 96L122 94M100 102L128 101M140 97L166 93','956139',1.5)+
    pen('M47 93L40 85M48 94L49 81M50 93L55 87M166 92L174 85M164 93L165 83M163 94L159 87','52613c',2)+
    strut(74)+strut(136)+bar(13)+bar(74)+skin+'</svg>'
}
