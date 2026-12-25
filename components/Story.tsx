'use client';
import { useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { GREETINGS } from '@/lib/card';
import { seg, stage } from '@/lib/stage';

gsap.registerPlugin(useGSAP, ScrollTrigger);
const TOUR = GREETINGS.slice(1);

export const goToMaker = () => scrollTo({ top: document.documentElement.scrollHeight, behavior: stage.still ? 'instant' : 'smooth' });

/** The scroll story. ScrollTrigger turns scroll into one 0–1 value: the 3D scene and these words both follow it. */
export default function Story({ missing, onDismiss }: { missing: boolean; onDismiss: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const [word, setWord] = useState(0);

  useGSAP(() => {
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: ref.current!.parentElement, start: 'top top', end: 'bottom bottom', scrub: stage.still ? true : 0.5,
        onUpdate: (self) => {
          stage.target = self.progress;
          setWord(Math.min(TOUR.length - 1, Math.floor(seg(self.progress, 0.32, 0.71) * TOUR.length)));
        },
        onRefresh: (self) => { stage.target = self.progress; },
      },
    });
    tl.to('.hero-copy', { autoAlpha: 0, y: -40, duration: 0.05 }, 0.06)
      .fromTo('.beat-open', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.04 }, 0.2)
      .to('.beat-open', { autoAlpha: 0, y: -40, duration: 0.04 }, 0.3)
      .fromTo('.beat-tour', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.03 }, 0.35)
      .to('.beat-tour', { autoAlpha: 0, y: -30, duration: 0.03 }, 0.67)
      .fromTo('.beat-tree', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.03 }, 0.73)
      .to('.beat-tree', { autoAlpha: 0, duration: 0.03 }, 0.82)
      .to({}, { duration: 0.001 }, 0.999);
  }, { scope: ref });

  return (
    <section ref={ref} className="story" aria-labelledby="title">
      <div className="pin">
        <header className="bar">
          <span className="brand">Kérésì</span>
          <button className="btn small" onClick={goToMaker}>Make a card</button>
        </header>
        <h1 id="title" className="sr" lang="yo">Ẹ kú ọdún Kérésìmesì</h1>
        <div className="hero-copy">
          <p className="lead">Merry Christmas, the way your people say it.</p>
          <div className="row">
            <button className="btn solid" onClick={goToMaker}>Make your card</button>
            <span className="hint">or scroll to open the gift</span>
          </div>
        </div>
        <div className="beat beat-open"><h2>What’s inside?</h2></div>
        <div className="beat beat-tour" aria-live="off">
          <p className="tongue">{TOUR[word].lang}</p>
          <div className="ticks" aria-hidden="true">{TOUR.map((g, i) => <i key={g.lang} data-on={i <= word || undefined} />)}</div>
        </div>
        <div className="beat beat-tree"><h2>Oya, dress the tree.</h2></div>
        {missing && <div className="notice" role="status"><p>We couldn’t find that card. The link may have expired, or a letter is missing.</p><button className="btn small" onClick={onDismiss}>Okay</button></div>}
      </div>
    </section>
  );
}
