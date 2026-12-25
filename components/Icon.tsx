/** Flat icons for the six decorations. */
export default function Icon({ k, colour }: { k: number; colour: string }) {
  const f = { fill: colour, stroke: '#3A0714', strokeWidth: 1.6, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  const line = { ...f, fill: 'none' };
  return (
    <svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true">
      {(k === 0 || k === 1) && <><circle cx="20" cy="23" r="12.5" {...f} /><path d="M17 10.6h6v-3h-6z" {...f} fill="#fff" /></>}
      {k === 0 && <path d="M12.5 20a8.5 8.5 0 0 1 5-5" {...line} stroke="#fff" strokeWidth="2.2" />}
      {k === 1 && <><circle cx="20" cy="23" r="7.6" {...f} fill="#fff" /><circle cx="20" cy="23" r="3.4" {...f} /></>}
      {k === 2 && <path d="m20 5 4.6 9.6 10.4 1.3-7.7 7.2 2 10.4L20 28.400l-9.3 5.1 2-10.400L5 15.900l10.4-1.300z" {...f} />}
      {k === 3 && <><path d="M7 29c4-3 4.5-6 4.5-11.500a8.5 8.5 0 0 1 17 0C28.5 23 29 26 33 29z" {...f} /><path d="M16.5 32a3.6 3.6 0 0 0 7 0" {...line} /></>}
      {k === 4 && <><path d="M14 35V14a7.5 7.5 0 0 1 15 0v2" {...line} strokeWidth="8" /><path d="M14 34V14a7.5 7.5 0 0 1 15 0v1" {...line} stroke="#fff" strokeWidth="5" /><path d="M14 34V14a7.5 7.5 0 0 1 15 0v1" {...line} stroke={colour === '#FFFFFF' ? '#D3122E' : colour} strokeWidth="5" strokeDasharray="4 5" strokeLinecap="butt" /></>}
      {k === 5 && <><path d="M8 18h24v16H8zM6 12h28v6H6z" {...f} /><path d="M20 12v22M20 12c-9 0-9-7-5-7 3 0 5 7 5 7s2-7 5-7c4 0 4 7-5 7z" {...line} /></>}
    </svg>
  );
}
