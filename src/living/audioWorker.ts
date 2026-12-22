import {voices,synth,type Voice} from './audioVoices'

// No microphone, downloaded samples or synthesis work in an animation
// frame. Transfer each completed mono clip once, then retire this worker.
for(const name of Object.keys(voices) as Voice[]){
  const audio=synth(name)
  self.postMessage({name,audio},{transfer:[audio.buffer]})
}
self.postMessage(null)
