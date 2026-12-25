'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { type Card, COLOURS, GREETINGS, HANG, KINDS, MAX_ORNS, MESSAGES, preset, THEME_IDS, THEMES, TREE_IDS, TREES } from '@/lib/card';
import { savePicture, sendParcel, whatsapp, wrapParcel, type Parcel } from '@/lib/share';
import { stage } from '@/lib/stage';
import Icon from './Icon';
import TreeIcon from './TreeIcon';

type Tool = { k: number; c: number };
type Props = {
  card: Card; edit: (patch: Partial<Card>, merge?: boolean) => void; undo?: () => void;
  tool: Tool; setTool: (t: Tool) => void; hang: (u: number, v: number) => void; onPreview: () => void;
};
const TABS = [['tree', 'Tree'], ['hang', 'Decorate'], ['words', 'Words'], ['send', 'Send']] as const;
type Tab = (typeof TABS)[number][0];

function Pick({ on, onClick, children, swatch, label, className = 'chip' }: { on: boolean; onClick: () => void; children?: ReactNode; swatch?: string; label?: string; className?: string }) {
  return <button type="button" className={className} aria-pressed={on} aria-label={label} onClick={onClick} style={swatch ? { ['--c' as string]: swatch } : undefined}>{children}</button>;
}

export default function Maker({ card, edit, undo, tool, setTool, hang, onPreview }: Props) {
  const [tab, setTab] = useState<Tab>('tree');
  const panel = useRef<HTMLDivElement>(null);
  const typing = useRef('');

  // Tells the camera how much of the screen the panel covers, so the tree stays centred in the rest.
  useEffect(() => {
    const el = panel.current!;
    const ro = new ResizeObserver(([e]) => {
      const side = matchMedia('(min-width: 820px)').matches;
      const { inlineSize: w, blockSize: h } = e.borderBoxSize[0];
      stage.panel = side ? { w: w + 32, h: 0 } : { w: 0, h };
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const type = (key: 'to' | 'from' | 'greet' | 'msg') => ({
    value: card[key],
    onChange: (e: { target: { value: string } }) => { edit({ [key]: e.target.value }, typing.current === key); typing.current = key; },
    onBlur: () => { typing.current = ''; },
  });
  const surprise = () => {
    const r = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
    const tree = r(TREE_IDS);
    edit({ theme: r(THEME_IDS.filter((t) => t !== card.theme)), tree, greet: r(GREETINGS).text, orns: preset(tree).map((o) => (o.k === 2 || o.k === 5 ? o : { ...o, k: r([0, 1, 3, 4]), c: r([0, 1, 2, 3, 4, 5]) })) });
  };
  const step = (d: number) => { const i = (TABS.findIndex((t) => t[0] === tab) + d + TABS.length) % TABS.length; setTab(TABS[i][0]); document.getElementById(`tab-${TABS[i][0]}`)?.focus(); };

  return (
    <section className="maker" id="make" aria-label="Make your card">
      <div className="panel" ref={panel}>
        <div className="panel-top">
          <div className="tabs" role="tablist" aria-label="Card maker" onKeyDown={(e) => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); }}>
            {TABS.map(([id, name]) => <button key={id} id={`tab-${id}`} role="tab" aria-selected={tab === id} aria-controls="tabpanel" tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)}>{name}</button>)}
          </div>
        </div>
        <div className="panel-body" id="tabpanel" role="tabpanel" aria-labelledby={`tab-${tab}`} key={tab}>
          {tab === 'tree' && <>
            <h3>Tree</h3>
            <div className="trees">{TREE_IDS.map((t) => <Pick key={t} className="tree" on={card.tree === t} onClick={() => edit({ tree: t, orns: preset(t) })}><span><TreeIcon id={t} /></span>{TREES[t]}</Pick>)}</div>
            <h3>Colour</h3>
            <div className="themes">{THEME_IDS.map((t) => <Pick key={t} className="theme" on={card.theme === t} onClick={() => edit({ theme: t })}>
              <span className="tile" style={{ background: THEMES[t].bg }}><i style={{ background: THEMES[t].tree }} /><i style={{ background: THEMES[t].box }} /></span>{THEMES[t].name}</Pick>)}</div>
            <div className="wrap end"><button className="chip" onClick={surprise}>Surprise me</button><button className="chip" disabled={!undo} onClick={undo}>Undo</button></div>
          </>}
          {tab === 'hang' && <>
            <h3>Pick one, then tap the tree</h3>
            <div className="kinds">{KINDS.map((n, i) => <Pick key={n} className="kind" label={n} on={tool.k === i} onClick={() => setTool({ ...tool, k: i })}><Icon k={i} colour={COLOURS[tool.c].hex} /></Pick>)}</div>
            <h3>Colour</h3>
            <div className="wrap">{COLOURS.map((c, i) => <Pick key={c.name} className="dot" label={c.name} swatch={c.hex} on={tool.c === i} onClick={() => setTool({ ...tool, c: i })} />)}</div>
            <p className="note">Drag sideways to turn the tree. Tap a decoration to take it down.{card.orns.length >= MAX_ORNS && ' The tree is full, so take one down first.'}</p>
            <div className="wrap end">
              <button className="chip" onClick={() => hang((((-stage.spin / (Math.PI * 2)) % 1) + 1 + (Math.random() - 0.5) * 0.36) % 1, HANG[card.tree][0] + Math.random() * (HANG[card.tree][1] - HANG[card.tree][0]))}>Hang one for me</button>
              <button className="chip" disabled={!card.orns.length} onClick={() => edit({ orns: [] })}>Clear all</button>
              <button className="chip" disabled={!undo} onClick={undo}>Undo</button>
            </div>
          </>}
          {tab === 'words' && <>
            <h3 id="g-lab">Greeting</h3>
            <div className="wrap">{GREETINGS.map((g) => <Pick key={g.lang} on={card.greet === g.text} onClick={() => edit({ greet: g.text })}>{g.lang}</Pick>)}</div>
            <input id="greet" aria-labelledby="g-lab" maxLength={32} autoComplete="off" {...type('greet')} />
            <div className="pair">
              <label>For<input id="to" maxLength={24} placeholder="Mum, Tolu, everyone" autoComplete="off" {...type('to')} /></label>
              <label>From<input id="from" maxLength={24} placeholder="Your name" autoComplete="off" {...type('from')} /></label>
            </div>
            <label>Message<textarea id="msg" maxLength={160} rows={3} {...type('msg')} /></label>
            <div className="lines">{MESSAGES.map((m) => <button key={m.text} className="line" aria-pressed={card.msg === m.text} onClick={() => edit({ msg: m.text })}>{m.text}</button>)}</div>
          </>}
          {tab === 'send' && <Send card={card} onPreview={onPreview} />}
        </div>
      </div>
    </section>
  );
}

function Send({ card, onPreview }: { card: Card; onPreview: () => void }) {
  const [parcel, setParcel] = useState<Parcel | null>(null);
  const [failed, setFailed] = useState(false);
  const [steps, setSteps] = useState(false);
  const [say, setSay] = useState('');
  const [hold, setHold] = useState(false);

  // The picture and link are wrapped as soon as this tab opens, so the share sheet can open on the first tap.
  useEffect(() => {
    let live = true;
    const t = setTimeout(() => { wrapParcel(card).then((p) => { if (live) { setParcel(p); setFailed(!p); } }).catch(() => live && setFailed(true)); }, 350);
    return () => { live = false; clearTimeout(t); };
  }, [card]);

  const extra = useRef<HTMLDivElement>(null);
  useEffect(() => { if (steps) extra.current?.scrollIntoView({ block: hold ? 'end' : 'nearest', behavior: stage.still ? 'instant' : 'smooth' }); }, [steps, hold]);

  const copy = async (text: string, done: string) => { try { await navigator.clipboard.writeText(text); setSay(done); } catch { setSay('This browser blocked copying. Use “Or send just the link” instead.'); } };
  const send = async () => { if (!parcel) return; if (!(await sendParcel(parcel))) setSteps(true); };
  const save = async () => { if (!parcel) return; if (await savePicture(parcel)) setSay('Picture saved.'); else setHold(true); };

  return (
    <div className="send">
      <div className="ticket">
        {parcel ? <img src={parcel.image} width={90} height={160} alt="Your card as a picture, with the link printed on it" /> : <span className="ghost" />}
        <div><h3>Picture, with the link as caption</h3><p className="note">{failed ? 'This phone couldn’t draw the picture. The link still works.' : 'They tap the link, open the gift and see your tree in 3D.'}</p></div>
      </div>
      {failed
        ? <a className="btn solid wide" href={whatsapp(`${card.greet}!\n`)} target="_blank" rel="noopener">Open WhatsApp</a>
        : <button className="btn solid wide" disabled={!parcel} onClick={send}>{parcel ? 'Send on WhatsApp' : 'Wrapping your card…'}</button>}
      <div className="pair"><button className="chip" onClick={onPreview}>Preview the gift</button><button className="chip" disabled={!parcel} onClick={() => parcel && copy(parcel.link, 'Link copied.')}>Copy link</button></div>
      {steps && parcel && <div className="steps">
        <p className="note">This browser can’t share the two together, so do it in two steps.</p>
        <button className="chip" onClick={save}>Save picture</button>
        <button className="chip" onClick={() => copy(parcel.text, 'Caption copied. Paste it under the picture.')}>Copy caption</button>
        <a className="chip" href={whatsapp(parcel.text)} target="_blank" rel="noopener">Or send just the link</a>
      </div>}
      <div ref={extra}>{hold && parcel && <figure className="hold"><img src={parcel.image} width={1080} height={1920} alt="Your card. Press and hold to save it." /><figcaption className="note">Press and hold the picture to save it.</figcaption></figure>}
      <p className="note" role="status">{say}</p></div>
    </div>
  );
}
