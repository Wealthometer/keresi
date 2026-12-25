import 'server-only';
import { randomInt } from 'node:crypto';

/**
 * Short links. Each card's code is kept in Redis over plain HTTPS (Upstash, or the Redis
 * store in the Vercel Marketplace). With no keys set, the app falls back to long links.
 */
const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
export const storeReady = Boolean(url && token);

async function redis(...cmd: (string | number)[]) {
  const r = await fetch(url!, { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: JSON.stringify(cmd), cache: 'no-store' });
  if (!r.ok) throw new Error(`Redis answered ${r.status}`);
  return ((await r.json()) as { result: unknown }).result;
}
const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789'; // no look-alikes such as l/1 or o/0
const newId = () => Array.from({ length: 7 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
const YEAR = 60 * 60 * 24 * 365;

export async function saveCard(code: string) {
  for (let i = 0; i < 4; i++) {
    const id = newId();
    if ((await redis('SET', `card:${id}`, code, 'NX', 'EX', YEAR)) === 'OK') return id;
  }
  throw new Error('No free id');
}
export async function loadCard(id: string) {
  if (!storeReady || !/^[a-z0-9]{7}$/.test(id)) return null;
  return (await redis('GET', `card:${id}`)) as string | null;
}
/** At most 30 new cards per visitor per hour. */
export async function allowed(who: string) {
  const key = `rate:${who}:${Math.floor(Date.now() / 3_600_000)}`;
  const n = Number(await redis('INCR', key));
  if (n === 1) await redis('EXPIRE', key, 3700);
  return n <= 30;
}
