export const THEMES = {
  blush: { name: 'Blush', bg: '#F8C7D0', dark: false, tree: '#0E7A55', box: '#0B5D44', word: '#D3122E' },
  cherry: { name: 'Cherry', bg: '#C4122F', dark: true, tree: '#FFE1E6', box: '#FFF6F7', word: '#FFFFFF' },
  forest: { name: 'Forest', bg: '#0A3A2E', dark: true, tree: '#FF9DB2', box: '#D3122E', word: '#FFD7DF' },
  cobalt: { name: 'Cobalt', bg: '#1C2CB0', dark: true, tree: '#DDE6FF', box: '#FF8FA8', word: '#FFFFFF' },
} as const;
export type ThemeId = keyof typeof THEMES;
export const THEME_IDS = Object.keys(THEMES) as ThemeId[];

export const TREES = { fir: 'Fir tree', palm: 'Palm tree' } as const;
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
  { lang: 'English', text: 'Merry Christmas', lines: ['Merry', 'Christmas'] },
] as const;

export const MESSAGES = [
  { lang: 'Pidgin', text: 'Make your pot no ever dry this season. Chop, rest, enjoy.' },
  { lang: 'Pidgin', text: 'E go better pass this year. I just say make I greet you.' },
  { lang: 'Yorùbá', text: 'Ẹ kú ọdún, ẹ kú ìyèdún. Ẹ̀mí wa á ṣe púpọ̀ rẹ̀ láyé.' },
  { lang: 'English', text: 'Far or near, I am thinking of you today. Enjoy every bit of it.' },
] as const;

/** One decoration: kind, colour, u (0–1 around the tree), v (0–1 up its outline). */
export type Orn = { id: number; k: number; c: number; u: number; v: number };
export type Card = { theme: ThemeId; tree: TreeId; orns: Orn[]; to: string; from: string; greet: string; msg: string };

let nextId = 1;
export const orn = (k: number, c: number, u: number, v: number): Orn => ({ id: nextId++, k, c, u, v });
export const MAX_ORNS = 60;

const PRESETS: Record<TreeId, [number, number, number, number][]> = {
  fir: [
    [2, 0, 0, 1], [0, 0, 0.04, 0.2], [1, 4, 0.93, 0.34], [3, 1, 0.1, 0.42], [0, 1, 0.98, 0.52], [4, 0, 0.86, 0.17], [1, 0, 0.13, 0.12],
    [0, 2, 0.94, 0.68], [0, 4, 0.05, 0.74], [5, 1, 0.9, 0.05], [0, 0, 0.4, 0.25], [1, 1, 0.55, 0.45], [0, 2, 0.68, 0.2], [3, 0, 0.3, 0.55], [0, 1, 0.76, 0.42], [4, 0, 0.5, 0.15], [0, 4, 0.24, 0.3], [0, 0, 0.62, 0.65],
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
