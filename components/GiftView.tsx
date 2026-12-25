'use client';
import { useEffect, useRef, useState } from 'react';
import type { Card } from '@/lib/card';
import { stage } from '@/lib/stage';
import { whatsapp } from '@/lib/share';
import { loadTune, playTune, resumeTune, stopTune } from '@/lib/tune';
import type { GiftKind } from './Site';

/** What a friend sees: a wrapped gift with their name, then the tree, greeting and message. */
export default function GiftView({ card, kind, onClose }: { card: Card; kind: GiftKind; onClose: () => void }) {
  const [open, setOpen] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const main = useRef<HTMLElement>(null);
  const low = useRef<HTMLDivElement>(null);
  // The camera keeps the gift clear of these words, however long the message is.
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => { stage.low = e.borderBoxSize[0].blockSize; });
    ro.observe(low.current!);
    return () => ro.disconnect();
  }, []);
  useEffect(() => { main.current?.focus({ preventScroll: true }); loadTune(); return stopTune; }, []);

  const unwrap = () => { stage.giftTarget = 1; setOpen(true); if (!quiet) playTune(); };
  const rewrap = () => { stopTune(); stage.giftTarget = 0; stage.g = 0; setOpen(false); };

  return (
    <main className="gift" ref={main} tabIndex={-1} data-open={open || undefined}>
      <header className="bar">
        <span className="brand">Kérésì</span>
        <button className="btn small" aria-pressed={quiet} onClick={() => { setQuiet(!quiet); if (!quiet) stopTune(); else if (open) resumeTune(); }}>{quiet ? 'Sound is off' : 'Sound is on'}</button>
      </header>
      {!open && <button className="box-tap" onClick={unwrap} aria-label="Open the gift" />}
      {open && card.to && <p className="to">For {card.to}</p>}
      <div className="gift-low" ref={low}>
        {!open
          ? <><h1>{card.to ? `For ${card.to}` : 'This one is for you'}</h1><p>{card.from ? `${card.from} wrapped something for you.` : 'Someone wrapped something for you.'}</p>
              <button className="btn solid" onClick={unwrap}>Tap to open</button></>
          : <div className="read"><h1 className="sr">{card.greet}</h1><p className="msg">{card.msg}</p>{card.from && <p className="by">{card.from}</p>}
              <div className="row centre">
                <button className="btn solid" onClick={onClose}>{kind === 'preview' ? 'Back to my card' : 'Make your own'}</button>
                {kind === 'received' && <a className="btn" href={whatsapp(`Thank you${card.from ? `, ${card.from}` : ''}! I just opened your gift. Merry Christmas to you too!`)} target="_blank" rel="noopener">Say thank you</a>}
                <button className="btn" onClick={rewrap}>Wrap again</button>
              </div></div>}
      </div>
    </main>
  );
}
