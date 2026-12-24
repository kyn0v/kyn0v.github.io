// Trimmed, filtered and level-matched Freesound samples (CC0 1.0).
import eject from '../assets/sounds/eject.mp3'; // https://freesound.org/people/jpkweli/sounds/154756/
import press from '../assets/sounds/play.mp3'; // https://freesound.org/people/OneKellyOrdered/sounds/624637/
import release from '../assets/sounds/release.mp3'; // Same Casio recording as play.mp3, key up.

// Desk lamp switch by jasminesound: https://freesound.org/people/jasminesound/sounds/474394/
import lampOn from '../assets/sounds/lamp-on.mp3';
import lampOff from '../assets/sounds/lamp-off.mp3';

const clips = { slide: eject, select: press, release, lampOn, lampOff };

export function setupRecordSound(button) {
  const key = 'cassette-sound';
  const samples = new Map();
  let enabled = false;
  let context, playing;
  let sequence = 0;
  try { enabled = localStorage.getItem(key) === 'on'; } catch {}

  function update() {
    button.setAttribute('aria-pressed', String(enabled));
    button.title = enabled ? '关闭唱片和昼夜切换音效' : '开启唱片和昼夜切换音效';
  }

  async function sample(kind) {
    const response = await fetch(clips[kind]);
    if (!response.ok) throw new Error('Sound unavailable');
    return context.decodeAudioData(await response.arrayBuffer());
  }

  async function play(kind) {
    if (!enabled || button.hidden) return;
    const id = ++sequence;
    const start = performance.now();
    try {
      context ??= new AudioContext();
      if (context.state !== 'running') {
        if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
        await context.resume();
      }
      if (!samples.has(kind)) samples.set(kind, sample(kind));
      const buffer = await samples.get(kind);
      // Don't replay a delayed click after another action or a change of tab.
      if (id !== sequence || document.hidden || performance.now() - start > 250) return;
      playing?.stop();
      playing = context.createBufferSource();
      playing.buffer = buffer;
      playing.playbackRate.value = .98 + Math.random() * .04;
      playing.connect(context.destination);
      playing.start();
    } catch { samples.delete(kind); }
  }

  document.addEventListener('themechoice', ({ detail }) => {
    play(detail.theme === 'light' ? 'lampOn' : 'lampOff');
  });
  button.hidden = !window.AudioContext;
  update();
  button.onclick = () => {
    enabled = !enabled;
    update();
    try { localStorage.setItem(key, enabled ? 'on' : 'off'); } catch {}
    if (enabled) play('select');
    else {
      sequence++;
      playing?.stop();
    }
  };
  return play;
}
