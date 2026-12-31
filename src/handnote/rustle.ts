/** The sound of a turning page, made from noise. Nothing is created before the first call. */
export function createRustle() {
  let audio: AudioContext | null = null;
  return {
    play: () => {
      audio ??= new AudioContext();
      void audio.resume();
      const length = Math.floor(audio.sampleRate * 0.45);
      const buffer = audio.createBuffer(1, length, audio.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        const t = i / length;
        samples[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * t) ** 2 * (0.5 + 0.5 * Math.sin(t * 46 + Math.random()));
      }
      const source = audio.createBufferSource();
      const filter = audio.createBiquadFilter();
      const volume = audio.createGain();
      source.buffer = buffer;
      filter.type = 'bandpass';
      filter.frequency.value = 2600;
      filter.Q.value = 0.6;
      volume.gain.value = 0.2;
      source.connect(filter).connect(volume).connect(audio.destination);
      source.start();
    },
    close: () => {
      void audio?.close();
      audio = null;
    },
  };
}
