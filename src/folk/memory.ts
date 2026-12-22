import {roster} from './roster'

export const topics=['hello','personal','road','river','shelter','weather','work','fish','woods','neighbour'] as const
export type Topic=typeof topics[number]
export type Conversations=Record<string,{at:number;topic:Topic}>

// Full names stay the same across seasons and shifts. Keep just the most
// recent exchange, never a transcript or a copy of yesterday's conditions.
const residents=new Set(roster(0,false).map(person=>person.name))
const knownTopics=new Set<string>(topics)
export function validConversations(value:unknown,minutes:number){
  if(!value||typeof value!=='object'||Array.isArray(value))return false
  const memory=value as Conversations
  const names=Object.keys(memory)
  return names.length<=residents.size&&names.every(name=>{
    const entry=memory[name]
    return residents.has(name)&&entry&&typeof entry==='object'&&!Array.isArray(entry)&&
      Object.keys(entry).length===2&&Number.isFinite(entry.at)&&entry.at>=0&&entry.at<=minutes&&
      knownTopics.has(entry.topic)
  })
}
