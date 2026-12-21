// Render short mono samples on demand, without fetching audio or touching the player.
function sample(context, kind) {
  const rate = context.sampleRate;
  const slide = kind === 'slide';
  const buffer = context.createBuffer(1, Math.ceil(rate * (slide ? .25 : .12)), rate);
  const data = buffer.getChannelData(0);
  let low = 0, high = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / rate;
    const noise = Math.random() * 2 - 1;
    low += .08 * (noise - low);
    high += .42 * (noise - high);
    if (slide) {
      // The paper brushes past, then the sleeve settles against the stack.
      const brush = Math.sin(Math.PI * i / data.length) ** 2 * (1 + .2 * Math.sin(180 * t));
      const end = Math.max(0, t - .187);
      data[i] = .16 * (high - low) * brush + .08 * Math.sin(1050 * end) * Math.exp(-75 * end);
    } else {
      // Two damped impacts: the key travels and the latch catches.
      const second = t >= .038;
      const age = second ? t - .038 : t;
      const tone = Math.sin(2 * Math.PI * (second ? 350 : 620) * age);
      data[i] = (second ? .09 : .14) * (tone + high) * Math.exp(-100 * age);
    }
  }
  return buffer;
}

export function setupRecordSound(button) {
  const key = 'record-sound';
  const samples = new Map();
  let enabled = true;
  let context, playing;
  try { enabled = localStorage.getItem(key) !== 'off'; } catch {}
  function update() {
    button.setAttribute('aria-pressed', String(enabled));
    button.title = enabled ? '关闭唱片音效' : '开启唱片音效';
  }
  function play(kind) {
    if (!enabled || button.hidden) return;
    try {
      context ??= new AudioContext();
      if (context.state !== 'running') {
        // A wheel event alone may not unlock audio. Never queue a stale effect.
        if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
        context.resume().catch(() => {});
      }
      if (!samples.has(kind)) samples.set(kind, sample(context, kind));
      playing?.stop();
      playing = context.createBufferSource();
      playing.buffer = samples.get(kind);
      playing.playbackRate.value = .96 + Math.random() * .08;
      playing.connect(context.destination);
      playing.start();
    } catch { button.hidden = true; }
  }
  button.hidden = !window.AudioContext;
  update();
  button.onclick = () => {
    enabled = !enabled;
    update();
    try { localStorage.setItem(key, enabled ? 'on' : 'off'); } catch {}
    if (enabled) play('select');
    else playing?.stop();
  };
  return play;
}
