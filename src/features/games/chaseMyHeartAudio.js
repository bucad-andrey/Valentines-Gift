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

export function useGameAudio() {
  const audio = useRef(null);
  useEffect(() => {
    if (!window.AudioContext) return;
    const controller = new AbortController();
    const context = new AudioContext({ latencyHint: "interactive" });
    const effects = new Map();
    const active = new Set();
    for (const name of ["pop", "bomb", "win", "lose"]) {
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
      if (!effect) return;
      // A fresh source can start immediately even during rapid successive taps.
      const source = context.createBufferSource();
      source.buffer = effect.buffer;
      source.connect(context.destination);
      active.add(source);
      source.onended = () => active.delete(source);
      source.start(0, effect.offset);
    }

    audio.current = { unlock, play, stop };
    return () => {
      audio.current = null;
      controller.abort();
      stop();
      context.close();
    };
  }, []);
  return audio;
}
