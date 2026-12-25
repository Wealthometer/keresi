/**
 * The song that plays when a gift opens. To change it, replace public/unwrap.mp3.
 * It is only downloaded on the gift page, so the rest of the site stays light.
 */
const SONG = process.env.NEXT_PUBLIC_SONG_URL || '/unwrap.mp3';
let song: HTMLAudioElement | null = null;
let waiting = false; // paused because the person left the page, not because they asked

function onVisibility() {
  if (!song) return;
  if (document.hidden) { waiting = !song.paused; song.pause(); } else if (waiting) { waiting = false; resumeTune(); }
}

/** Fetches the song early, so it starts the moment the gift is tapped. */
export function loadTune() {
  if (song) return;
  song = new Audio(SONG);
  song.preload = 'auto';
  song.volume = 0.85;
  document.addEventListener('visibilitychange', onVisibility);
}
export function playTune() { loadTune(); song!.currentTime = 0; resumeTune(); }
export function resumeTune() { if (song && !song.ended) song.play().catch(() => { /* sound is blocked here: the card still opens */ }); }
export function stopTune() { waiting = false; song?.pause(); }
