// Open runs between the planted reeds, stone sills, lodge, nets and piles.
// Each ellipse is the track of the lead animal. Its companion follows
// astern, close enough to keep station and wide enough to paddle clear.
export type Course=[species:'loons'|'ducks'|'beaver',x:number,z:number,across:number,along:number]
export const home:Course[]=[
  ['ducks',10.8,-15.2,1.57,2.03],['loons',2.1,-73.4,1.93,3.03],
  ['beaver',23.1,-70,2.28,2.98],['ducks',1,41,1.16,1.57]
]
export const river:Course[]=[
  ['loons',-19.84,-62.38,1.21,1.93],['ducks',14,-62,1.69,2.36],
  ['beaver',-7.45,46,1.83,3.06],['ducks',3.6,55,1.56,2.34],
  ['loons',-182.74,-407.7,2.35,4.3],['ducks',77,-389,1.89,3.04],
  ['loons',67.42,-528,2.71,4.1],['loons',-628.8,-614,2.29,3.92],
  ['beaver',-801,-844,2.38,4.4],['ducks',-727,-730,2.1,3.08],
  ['loons',-568,-800,2.8,3.9],['beaver',-581,379,2.53,4.08],
  ['ducks',.11,188,1.53,2.32],['beaver',93,248,1.53,3.01],
  ['ducks',47,347,1.73,3.14],['beaver',74,460,2.04,3.2],
  ['ducks',165.9,506,1.73,2.51],['beaver',41,548,1.78,3.64],
  ['ducks',96,594,1.8,3.15],['ducks',238.9,700,2.44,3.21],
  ['ducks',390.3,941,2.56,3.86],['loons',783,460,2.58,4.31]
]
