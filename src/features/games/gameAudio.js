import { useEffect, useRef } from "react";

// Decode once per mount. Keep 3 ms of attack before the first audible sample
// so different browser MP3 padding handling doesn't cut into the effect.
export function soundOffset(buffer) {
  let first = buffer.length;
  for (let i = 0; i < buffer.numberOfChannels; i++) {
    const samples = buffer.getChannelData(i);
    const index = samples.findIndex(sample => Math.abs(sample) >= 0.005);
    if (index >= 0) first = Math.min(first, index);
  }
  return first === buffer.length ? 0 : Math.max(0, first / buffer.sampleRate - 0.003);
}

const defaultClips = ["pop", "bomb", "win", "lose"];

export function useGameAudio(clips = defaultClips) {
  const audio = useRef(null);
  useEffect(() => {
    if (!window.AudioContext) return;
    const controller = new AbortController();
    const context = new AudioContext({ latencyHint: "interactive" });
    const effects = new Map();
    const active = new Set();
    for (const name of clips) {
      fetch(`/${name}.mp3`, { signal: controller.signal })
        .then(response => {
          if (!response.ok) throw new Error("Unavailable effect");
          return response.arrayBuffer();
        })
        .then(data => context.decodeAudioData(data))
        .then(buffer => effects.set(name, { buffer, offset: soundOffset(buffer) }))
        .catch(() => {}); // A missing sound must never interrupt gameplay.
    }

    function unlock() {
      if (context.state !== "running") context.resume().catch(() => {});
    }

    function stop() {
      active.forEach(source => source.stop());
      active.clear();
    }

    function play(name) {
      unlock();
      const effect = effects.get(name);
      if (!effect) return false;
      // A fresh source can start immediately even during rapid successive taps.
      const source = context.createBufferSource();
      source.buffer = effect.buffer;
      source.connect(context.destination);
      active.add(source);
      source.onended = () => active.delete(source);
      source.start(0, effect.offset);
      return true;
    }

    function chime(notes, slide = false) {
      unlock();
      const now = context.currentTime;
      notes.forEach((frequency, i) => {
        const voice = context.createOscillator();
        const gain = context.createGain();
        const start = now + i * 0.061;
        voice.frequency.value = frequency;
        if (slide) voice.frequency.exponentialRampToValueAtTime(frequency * 0.78, start + 0.13);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.09, start + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.25);
        voice.connect(gain).connect(context.destination);
        active.add(voice);
        voice.onended = () => active.delete(voice);
        voice.start(start);
        voice.stop(start + 0.27);
      });
    }

    audio.current = { unlock, play, stop, chime };
    return () => {
      audio.current = null;
      controller.abort();
      stop();
      context.close();
    };
  }, [clips]);
  return audio;
}
