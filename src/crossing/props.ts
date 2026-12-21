import * as T from 'three'
import type {Environment} from '../environment'
import type {Fire} from '../survival/sim'
import {timberWeather,waymarks} from '../cabin'
import {ground} from './land'
import {chest,portage,freight} from './freight'
import {marker} from './sign'
import {ashes} from './ashes'
import {net} from './net'
import {southern} from './southern'
import {winterPost} from './winterPost'
import {camp} from './shelter'

export function crossingProps(scene:T.Scene){
  const boxes:{x:number,z:number,w:number,d:number}[]=[]
  const cutaway:T.Object3D[]=[]
  function place(model:T.Group,x:number,z:number,w=0,d=w){
    model.position.set(x,ground(x,z),z)
    scene.add(model)
    if(w>0){
      boxes.push({x,z,w,d})
      cutaway.push(model)
    }
    return model
  }
  place(marker('home'),-26.2,2.45,.21)
  place(marker('fork'),-9.6,-.32,.21)
  place(marker('return'),10.47,1.77,.21)
  place(chest(),-12.1,-.45,1.42,.76)
  place(chest(),8,6,1.42,.76)
  place(portage(),6.05,6.9,1.13,4.76)
  place(freight(),8,5,1.3,.72)
  const hut=place(new T.Group(),11,-14)
  const ring=place(new T.Group(),12,-11.4)
  boxes.push(
    {x:12,z:-11.4,w:1.42,d:1.42},
    {x:11,z:-15.45,w:4.16,d:.22},
    {x:9,z:-14.06,w:.216,d:2.99},
    {x:13,z:-14.06,w:.216,d:2.99})
  const post=winterPost(scene)
  boxes.push(...post.boxes,...southern(scene).boxes,...ashes(scene).boxes,...net(scene).boxes)
  cutaway.push(...post.cutaway)
  const shelter=camp(scene,hut,ring)
  cutaway.push(...shelter.cutaway)
  const trail=waymarks(scene,[[-15.15,-8.1,.66],[-10.04,-14.76,.69],[10.65,-7,.71],[19.6,-.28,.84],[36,-10.2,.78],[45.7,-13.54,.98],[58.6,-19.85,.77],[70,-32.37,.84],[54.4,16.36,.74],[81.55,4.38,.71]],ground)
  function render(t:number,e:Environment,fire:Fire,player:T.Vector3){
    timberWeather(e)
    shelter.render(t,e,fire,player)
    trail(t,e)
    post.render(t,e)
  }
  return {boxes,cutaway,render}
}
