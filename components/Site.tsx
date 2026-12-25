'use client';
import { Component, lazy, Suspense, useCallback, useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { type Card, decodeCard, MAX_ORNS, newCard, orn, TREES } from '@/lib/card';
import { stage } from '@/lib/stage';
import { stopTune } from '@/lib/tune';
import GiftView from './GiftView';
import Maker from './Maker';
import Story from './Story';

const Scene = lazy(() => import('./scene/Scene'));

type State = { card: Card; past: Card[] };
type Action = { type: 'edit'; patch: Partial<Card>; merge?: boolean } | { type: 'undo' } | { type: 'load'; card: Card };
function reduce(s: State, a: Action): State {
  if (a.type === 'load') return { card: a.card, past: [] };
  if (a.type === 'undo') return s.past.length ? { card: s.past[s.past.length - 1], past: s.past.slice(0, -1) } : s;
  // Typing keeps one undo step per field visit instead of one per letter.
  return { card: { ...s.card, ...a.patch }, past: a.merge ? s.past : [...s.past.slice(-49), s.card] };
}

class SceneGuard extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export type GiftKind = 'received' | 'preview';

/** One 3D scene sits behind the whole site: the story, the card maker and the gift people receive. */
export default function Site({ code, lost }: { code?: string; lost?: boolean }) {
  const [{ card, past }, send] = useReducer(reduce, null, (): State => ({ card: (code && decodeCard(code)) || newCard(), past: [] }));
  const [gift, setGift] = useState<GiftKind | null>(code ? 'received' : null);
  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const [flat, setFlat] = useState(false);
  const [missing, setMissing] = useState(Boolean(lost && !code));
  const [tool, setTool] = useState({ k: 0, c: 0 });
  const root = useRef<HTMLDivElement>(null);
  const toMaker = useRef(false);

  const openGift = useCallback((kind: GiftKind) => {
    stage.mode = 'gift'; stage.g = 0; stage.giftTarget = 0; stage.spinTo = 0;
    setGift(kind);
  }, []);

  useEffect(() => {
    stage.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (code) stage.mode = 'gift';
    const fromHash = () => {
      const m = /^#card-(.+)/.exec(location.hash);
      const c = m && decodeCard(m[1]);
      if (c) { send({ type: 'load', card: c }); openGift('received'); }
    };
    fromHash();
    setMounted(true);
    addEventListener('hashchange', fromHash);
    return () => removeEventListener('hashchange', fromHash);
  }, [code, openGift]);

  const closeGift = () => {
    stopTune();
    if (gift === 'received') {
      send({ type: 'load', card: newCard() });
      history.replaceState(null, '', location.pathname.replace(/\/c\/.*$/, '/') + location.search);
    }
    stage.mode = 'site';
    toMaker.current = true;
    setGift(null);
  };
  useEffect(() => {
    if (gift || !toMaker.current) return;
    toMaker.current = false;
    requestAnimationFrame(() => { scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }); });
  }, [gift]);

  const paint = useCallback((css: string, dark: boolean) => {
    const el = root.current;
    if (!el) return;
    el.style.backgroundColor = css;
    const tone = dark ? 'dark' : 'light';
    if (el.dataset.tone !== tone) el.dataset.tone = tone;
  }, []);
  const edit = useCallback((patch: Partial<Card>, merge?: boolean) => send({ type: 'edit', patch, merge }), []);
  const cardRef = useRef(card); cardRef.current = card;
  const hang = useCallback((u: number, v: number) => {
    const { orns } = cardRef.current;
    if (orns.length < MAX_ORNS) edit({ orns: [...orns, orn(tool.k, tool.c, u, v)] });
  }, [edit, tool]);
  const take = useCallback((id: number) => edit({ orns: cardRef.current.orns.filter((o) => o.id !== id) }), [edit]);

  /* Drag sideways anywhere on the scene to turn the tree. */
  const drag = useRef<number | null>(null);
  const label = `A 3D gift with a ${TREES[card.tree].toLowerCase()} tree carrying ${card.orns.length} decorations`;

  return (
    <div
      ref={root} className="site" data-tone="light" data-ready={ready || flat} data-gift={gift ? '' : undefined}
      onPointerMove={(e) => { stage.px = (e.clientX / innerWidth) * 2 - 1; stage.py = (e.clientY / innerHeight) * 2 - 1; }}
    >
      <div
        className="scene" role="img" aria-label={label}
        onPointerDown={(e) => { drag.current = e.clientX; }}
        onPointerMove={(e) => { if (drag.current !== null && e.buttons) { stage.spinTo += (e.clientX - drag.current) * 0.011; drag.current = e.clientX; } }}
        onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
      >
        {mounted && !flat && <SceneGuard onFail={() => setFlat(true)}><Suspense fallback={null}><Scene card={card} hang={hang} take={take} onPaint={paint} onReady={() => setReady(true)} /></Suspense></SceneGuard>}
        {flat && <p className="flat">{card.greet}</p>}
      </div>
      {gift
        ? <GiftView card={card} kind={gift} onClose={closeGift} />
        : <main>
            <Story missing={missing} onDismiss={() => setMissing(false)} />
            <Maker card={card} edit={edit} undo={past.length ? () => send({ type: 'undo' }) : undefined} tool={tool} setTool={setTool} hang={hang} onPreview={() => openGift('preview')} />
          </main>}
    </div>
  );
}
