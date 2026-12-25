/** Jingle Bells (J. Pierpont, 1857) on a small music box made of sine waves. No audio file to download. */
const NOTES: [semitone: number, beats: number][] = [
  [4, 1], [4, 1], [4, 2], [4, 1], [4, 1], [4, 2], [4, 1], [7, 1], [0, 1.5], [2, 0.5], [4, 4],
  [5, 1], [5, 1], [5, 1.5], [5, 0.5], [5, 1], [4, 1], [4, 1], [4, 0.5], [4, 0.5], [7, 1], [7, 1], [5, 1], [2, 1], [0, 4],
];
let ac: AudioContext | null = null;

export function playTune() {
  stopTune();
  try {
    ac = new AudioContext();
    let t = ac.currentTime + 0.5;
    for (const [n, beats] of NOTES) {
      for (const [harmonic, gain] of [[1, 0.12], [3, 0.03]]) {
        const osc = ac.createOscillator();
        const vol = ac.createGain();
        osc.frequency.value = 1046.5 * 2 ** (n / 12) * harmonic;
        vol.gain.setValueAtTime(gain, t);
        vol.gain.exponentialRampToValueAtTime(0.0004, t + 0.9);
        osc.connect(vol).connect(ac.destination);
        osc.start(t);
        osc.stop(t + 1);
      }
      t += beats * 0.23;
    }
  } catch { /* no audio available: the card still opens */ }
}
export function stopTune() { ac?.close().catch(() => {}); ac = null; }
