export const THEMES = {
  blush: { name: 'Blush', bg: '#F8C7D0', dark: false, tree: '#0E7A55', box: '#0B5D44', word: '#D3122E', accent: '#D3122E' },
  cherry: { name: 'Cherry', bg: '#C4122F', dark: true, tree: '#FFE1E6', box: '#FFF6F7', word: '#FFFFFF', accent: '#FF5C7E' },
  forest: { name: 'Forest', bg: '#0A3A2E', dark: true, tree: '#FF9DB2', box: '#D3122E', word: '#FFD7DF', accent: '#D3122E' },
  cobalt: { name: 'Cobalt', bg: '#1C2CB0', dark: true, tree: '#DDE6FF', box: '#FF8FA8', word: '#FFFFFF', accent: '#FF5C7E' },
  snow: { name: 'Snow', bg: '#F1F5F9', dark: false, tree: '#0E7A55', box: '#D3122E', word: '#D3122E', accent: '#D3122E' },
  wine: { name: 'Wine', bg: '#4A0818', dark: true, tree: '#1FA377', box: '#FFF6F7', word: '#FFD7DF', accent: '#FF4F6E' },
} as const;
export type ThemeId = keyof typeof THEMES;
/** Add new colours and trees at the end: links store their position in these lists. */
export const THEME_IDS = Object.keys(THEMES) as ThemeId[];

export const TREES = { fir: 'Fir', palm: 'Palm', snowy: 'Snowy fir', pine: 'Pine', baobab: 'Baobab', flamboyant: 'Flamboyant', mango: 'Mango', candy: 'Candy' } as const;
export type TreeId = keyof typeof TREES;
export const TREE_IDS = Object.keys(TREES) as TreeId[];

export const KINDS = ['Ball', 'Print ball', 'Star', 'Bell', 'Candy cane', 'Gift'] as const;
export const COLOURS = [
  { name: 'Cherry', hex: '#D3122E' },
  { name: 'Pink', hex: '#FF7D9B' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Green', hex: '#12936A' },
  { name: 'Cobalt', hex: '#2A3FE0' },
  { name: 'Plum', hex: '#6B1450' },
] as const;

/** The greetings, in the order they come out of the gift. `lines` is how each one breaks in 3D. */
export const GREETINGS = [
  { lang: 'Yorùbá', text: 'Ẹ kú ọdún Kérésìmesì', lines: ['Ẹ kú ọdún', 'Kérésìmesì'] },
  { lang: 'Naijá Pidgin', text: 'Merry Krismas o!', lines: ['Merry', 'Krismas o!'] },
  { lang: 'Igbo', text: 'Ekeresimesi ọma', lines: ['Ekeresimesi', 'ọma'] },
  { lang: 'Hausa', text: 'Barka da Kirsimeti', lines: ['Barka da', 'Kirsimeti'] },
  { lang: 'Kiswahili', text: 'Krismasi njema', lines: ['Krismasi', 'njema'] },
  { lang: 'Français', text: 'Joyeux Noël', lines: ['Joyeux', 'Noël'] },
  { lang: 'Español', text: 'Feliz Navidad', lines: ['Feliz', 'Navidad'] },
  { lang: 'English', text: 'Merry Christmas', lines: ['Merry', 'Christmas'] },
] as const;

export const MESSAGES = [
  { lang: 'English', text: 'May your plate stay full, your phone stay charged and your family stay close.' },
  { lang: 'English', text: 'Far or near, I am thinking of you today. Enjoy every bit of it.' },
  { lang: 'English', text: 'Thank you for this year. I hope today is loud, warm and full of food.' },
  { lang: 'Yorùbá', text: 'Ẹ kú ọdún, ẹ kú ìyèdún. Ẹ̀mí wa á ṣe púpọ̀ rẹ̀ láyé.' },
  { lang: 'Pidgin', text: 'E go better pass this year. Chop, rest, enjoy.' },
] as const;

/** One decoration: kind, colour, u (0–1 around the tree), v (0–1 up its outline). */
export type Orn = { id: number; k: number; c: number; u: number; v: number };
export type Card = { theme: ThemeId; tree: TreeId; orns: Orn[]; to: string; from: string; greet: string; msg: string };

let nextId = 1;
export const orn = (k: number, c: number, u: number, v: number): Orn => ({ id: nextId++, k, c, u, v });
export const MAX_ORNS = 60;

/** The part of each tree's outline that decorations look good on, used by "Hang one for me". */
export const HANG: Record<TreeId, [number, number]> = { fir: [0.06, 0.82], snowy: [0.06, 0.82], pine: [0.06, 0.78], palm: [0.46, 0.7], baobab: [0.52, 0.8], flamboyant: [0.5, 0.8], mango: [0.32, 0.85], candy: [0.3, 0.88] };

type Spot = [k: number, c: number, u: number, v: number];
/** A star on top, then rings of decorations: [height on the outline, how many, turn]. */
const rings = (rows: [number, number, number][], colours: number[]): Spot[] => [
  [2, 0, 0, 1],
  ...rows.flatMap(([v, n, turn], r) => Array.from({ length: n }, (_, i): Spot => [[0, 1, 0, 4, 0, 3, 1][(i * 2 + r) % 7], colours[(i + r * 2) % colours.length], ((i + turn) / n) % 1, v + ((i % 2) - 0.5) * 0.035])),
];
const PRESETS: Record<TreeId, Spot[]> = {
  get snowy() { return PRESETS.fir; },
  pine: rings([[0.1, 7, 0.1], [0.3, 6, 0.45], [0.5, 5, 0.1], [0.68, 4, 0.6]], [0, 1, 4, 0, 2, 5]),
  baobab: rings([[0.55, 10, 0.1], [0.74, 6, 0.5]], [0, 1, 4, 2, 0, 5]),
  flamboyant: rings([[0.55, 11, 0.1]], [4, 2, 1, 0, 5]),
  mango: rings([[0.34, 8, 0.1], [0.5, 9, 0.5], [0.66, 7, 0.1], [0.8, 5, 0.6]], [4, 2, 0, 1, 5]),
  candy: rings([[0.36, 6, 0.1], [0.56, 5, 0.5], [0.76, 4, 0.1]], [4, 0, 5]),
  fir: [
    [2, 0, 0, 1],
    [0, 0, 0.03, 0.1], [1, 4, 0.93, 0.14], [4, 0, 0.12, 0.13], [0, 2, 0.83, 0.09], [3, 1, 0.98, 0.29], [0, 5, 0.08, 0.31], [0, 1, 0.88, 0.34], [1, 0, 0.17, 0.36],
    [4, 0, 0.94, 0.5], [0, 4, 0.03, 0.49], [0, 0, 0.12, 0.56], [0, 2, 0.98, 0.68], [1, 1, 0.07, 0.75], [0, 0, 0.91, 0.72],
    [0, 1, 0.28, 0.12], [1, 0, 0.4, 0.1], [3, 0, 0.52, 0.14], [0, 4, 0.63, 0.1], [0, 0, 0.73, 0.16], [0, 2, 0.33, 0.33], [4, 0, 0.46, 0.35], [1, 4, 0.58, 0.32], [0, 1, 0.7, 0.38],
    [0, 0, 0.27, 0.53], [3, 1, 0.4, 0.55], [0, 5, 0.55, 0.52], [1, 0, 0.72, 0.56], [0, 1, 0.35, 0.73], [0, 4, 0.6, 0.72],
  ],
  palm: [
    [2, 0, 0, 1], [0, 0, 0.05, 0.5], [1, 4, 0.92, 0.5], [3, 2, 0.13, 0.52], [0, 2, 0.98, 0.58], [4, 0, 0.84, 0.48], [0, 0, 0.3, 0.5],
    [1, 1, 0.45, 0.5], [0, 2, 0.6, 0.5], [3, 0, 0.72, 0.52], [0, 1, 0.21, 0.62], [0, 0, 0.88, 0.66], [5, 0, 0.02, 0.08],
  ],
};
export const preset = (t: TreeId) => PRESETS[t].map((p) => orn(...p));

export const newCard = (): Card => ({
  theme: 'blush', tree: 'fir', orns: preset('fir'), to: '', from: '', greet: GREETINGS[0].text, msg: MESSAGES[0].text,
});

/** Breaks any greeting into two balanced lines for the 3D lettering. */
export function greetLines(text: string): string[] {
  const known = GREETINGS.find((g) => g.text === text);
  if (known) return [...known.lines];
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length < 2) return words;
  let best = 1;
  let diff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const d = Math.abs(words.slice(0, i).join(' ').length - words.slice(i).join(' ').length);
    if (d < diff) { diff = d; best = i; }
  }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
}

/* ---- The whole card travels in its link, so there is no database. Only letters, digits and hyphens. ---- */
const b36 = (n: number) => Math.round(Math.min(1, Math.max(0, n)) * 1295).toString(36).padStart(2, '0');

export function encodeCard(c: Card): string {
  const orns = c.orns.map((o) => `${o.k}${o.c}${b36(o.u)}${b36(o.v)}`).join('');
  const json = JSON.stringify([2, THEME_IDS.indexOf(c.theme), TREE_IDS.indexOf(c.tree), orns, c.to, c.from, c.greet, c.msg]);
  let bin = '';
  for (const b of new TextEncoder().encode(json)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/=+$/, '').replace(/\+/g, '-a').replace(/\//g, '-b');
}

export function decodeCard(code: string): Card | null {
  try {
    const bin = atob(code.replace(/-a/g, '+').replace(/-b/g, '/'));
    const a = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0))));
    const cut = (v: unknown, n: number) => String(v ?? '').slice(0, n);
    if (a[0] === 1) {
      // Cards made with the first version keep their words and get a freshly dressed tree.
      return { ...newCard(), to: cut(a[5], 24), from: cut(a[6], 24), greet: cut(a[7], 40), msg: cut(a[8], 160) };
    }
    const theme = THEME_IDS[a[1]];
    const tree = TREE_IDS[a[2]];
    if (a[0] !== 2 || !theme || !tree) return null;
    const orns = (cut(a[3], MAX_ORNS * 6).match(/.{6}/g) ?? [])
      .map((q) => orn(+q[0] % KINDS.length, +q[1] % COLOURS.length, parseInt(q.slice(2, 4), 36) / 1295, parseInt(q.slice(4), 36) / 1295))
      .filter((o) => [o.k, o.c, o.u, o.v].every(Number.isFinite));
    return { theme, tree, orns, to: cut(a[4], 24), from: cut(a[5], 24), greet: cut(a[6], 40), msg: cut(a[7], 160) };
  } catch {
    return null;
  }
}
