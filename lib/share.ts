import { type Card, encodeCard, THEMES } from './card';
import { stage } from './stage';

type Downloads = { save(f: { filename: string; data: Blob }): Promise<unknown> };
type Host = { use?: (name: string) => Promise<unknown> };
const host = () => (window as unknown as { claude?: Host }).claude;

/** The page address, used for links. Set NEXT_PUBLIC_SITE_URL to force one. */
const home = () => process.env.NEXT_PUBLIC_SITE_URL || location.origin + location.pathname.replace(/\/c\/.*$/, '/');
/** Works with no database: the whole card sits inside the link. */
export const longLink = (card: Card) => `${home()}#card-${encodeCard(card)}`;

/** Asks the server for a short link such as keresi.app/c/k3x9tq. Falls back to the long one. */
const known = new Map<string, string>();
export async function cardLink(card: Card): Promise<string> {
  const code = encodeCard(card);
  const had = known.get(code);
  if (had) return had;
  if (process.env.NEXT_PUBLIC_SHORT_LINKS === 'off') return longLink(card);
  try {
    const r = await fetch('/api/cards', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) });
    if (!r.ok) throw new Error(String(r.status));
    const { id } = (await r.json()) as { id: string };
    const link = `${location.origin}/c/${id}`;
    known.set(code, link);
    return link;
  } catch {
    return longLink(card);
  }
}
export const whatsapp = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
export const caption = (c: Card, link: string) => `${(c.greet || 'Merry Christmas').replace(/[\s!.]+$/, '')}${c.to ? `, ${c.to}` : ''}! I wrap something for you. Tap am, open am:\n${link}`;

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const out: string[] = [];
  let line = '';
  for (const w of text.split(/\s+/)) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width > max && line) { out.push(line); line = w; } else line = next;
  }
  if (line) out.push(line);
  return out;
}

/** The finished card as a 1080×1920 picture (WhatsApp Status size) with the link printed on it. */
function cardPicture(card: Card, link: string): HTMLCanvasElement | null {
  if (!stage.capture) return null;
  const t = THEMES[card.theme];
  const ink = t.dark ? '#FFFFFF' : '#3A0714';
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1920;
  const x = c.getContext('2d');
  if (!x) return null;
  const type = (weight: number, size: number) => { x.font = `${weight} ${size}px "Be Vietnam Pro", sans-serif`; };
  type(500, 42);
  const said = wrap(x, card.msg, 860).slice(0, 5);
  let y = 1672 - said.length * 56 - (card.from ? 58 : 0) + 42;
  x.fillStyle = t.bg; x.fillRect(0, 0, 1080, 1920);
  x.drawImage(stage.capture(card.to ? 226 : 170, y - 112), 0, 0);
  x.fillStyle = ink; x.textAlign = 'center';
  if (card.to) { type(600, 46); x.fillText(`For ${card.to}`, 540, 166); }
  type(500, 42);
  for (const l of said) { x.fillText(l, 540, y); y += 56; }
  if (card.from) { type(700, 42); x.fillText(card.from, 540, y + 14); }
  const short = link.replace(/^https?:\/\//, '');
  const label = short.length <= 36 ? short : 'Tap the link to open am';
  type(600, 38);
  const w = x.measureText(label).width + 88;
  x.beginPath(); x.roundRect(540 - w / 2, 1738, w, 84, 42); x.fill();
  x.fillStyle = t.bg; x.fillText(label, 540, 1793);
  return c;
}

export type Parcel = { image: string; file: File; text: string; link: string };
/** Everything a send needs, made ahead of the tap: phones only open the share sheet straight after a touch. */
export async function wrapParcel(card: Card): Promise<Parcel | null> {
  const [link] = await Promise.all([cardLink(card), ...[500, 600, 700].map((w) => document.fonts.load(`${w} 40px "Be Vietnam Pro"`, `${card.msg}${card.to}${card.from}`).catch(() => []))]);
  const c = cardPicture(card, link);
  const blob = c && (await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.92)));
  if (!c || !blob) return null;
  return { image: c.toDataURL('image/jpeg', 0.9), file: new File([blob], 'christmas-card.jpg', { type: 'image/jpeg' }), text: caption(card, link), link };
}

/** Picture and caption together, through the phone's own share sheet. False when this browser can't. */
export async function sendParcel(p: Parcel): Promise<boolean> {
  const data = { files: [p.file], text: p.text };
  if (host()?.use || !navigator.canShare?.(data)) return false;
  // Some iPhones drop the caption, so the text is also left on the clipboard, ready to paste.
  navigator.clipboard?.writeText(p.text).catch(() => {});
  try { await navigator.share(data); return true; } catch (e) { return (e as Error).name === 'AbortError'; }
}

/** Saves the picture. False means press-and-hold is the only way left. */
export async function savePicture(p: Parcel): Promise<boolean> {
  if (host()?.use) {
    try {
      const d = (await Promise.race([host()!.use!('downloads'), new Promise((r) => setTimeout(() => r(null), 4000))])) as Downloads | null;
      if (!d) return false;
      await d.save({ filename: p.file.name, data: p.file });
      return true;
    } catch { return false; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(p.file); a.download = p.file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return true;
}
