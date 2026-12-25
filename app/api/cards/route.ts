import { decodeCard } from '@/lib/card';
import { allowed, saveCard, storeReady } from '@/lib/store';

export async function POST(req: Request) {
  if (!storeReady) return Response.json({ error: 'Short links are not switched on' }, { status: 503 });
  const body = (await req.json().catch(() => null)) as { code?: unknown } | null;
  const code = typeof body?.code === 'string' ? body.code : '';
  if (code.length > 4000 || !/^[A-Za-z0-9-]+$/.test(code) || !decodeCard(code)) return Response.json({ error: 'Not a card' }, { status: 400 });
  try {
    const who = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
    if (!(await allowed(who))) return Response.json({ error: 'Too many cards for now' }, { status: 429 });
    return Response.json({ id: await saveCard(code) });
  } catch {
    return Response.json({ error: 'Could not save the card' }, { status: 502 });
  }
}
