import type { TreeId } from '@/lib/card';

const G = '#0E7A55'; const D = '#0B5D44'; const B = '#7A3B2C'; const R = '#D3122E'; const P = '#FF7D9B';
/** Small flat drawings of each tree for the picker. */
export default function TreeIcon({ id }: { id: TreeId }) {
  const layers = <><path d="M22 41h4v5h-4z" fill={B} /><path d="M24 20 38 42H10z" fill={D} /><path d="M24 12 35 31H13z" fill={G} /><path d="M24 4l8 15H16z" fill={G} /></>;
  return (
    <svg viewBox="0 0 48 48" width="46" height="46" aria-hidden="true">
      {id === 'fir' && layers}
      {id === 'snowy' && <>{layers}<path d="M24 4l4.5 8.400c-2 1.5-3.5-.5-4.7 1-1.5-1.6-2.8.6-4.4-.8zM17.5 24 13 31l4 .3 3-2.3 4 2.6 4-2.6 3 2.3 4-.3-4.5-7-3 2-3.5-2-3.5 2zM14.5 35 10 42l5 .3 4-2.5 5 2.7 5-2.7 4 2.5 5-.3-4.5-7-4 2-5.5-2-5.5 2z" fill="#fff" /></>}
      {id === 'pine' && <><path d="M23 10h2v36h-2z" fill={B} /><g fill="none" stroke={G} strokeWidth="2.6" strokeLinecap="round"><path d="M24 4v8M24 12c-2 0-4 2-5 5M24 12c2 0 4 2 5 5M24 18c-3 0-6 2-8 6M24 18c3 0 6 2 8 6M24 25c-4 0-7 2-10 7M24 25c4 0 7 2 10 7M24 32c-4 0-8 2-11 7M24 32c4 0 8 2 11 7" /></g></>}
      {id === 'palm' && <><path d="M22.5 18c1 9 .5 19-1 28h5c.5-9 0-19-1.5-28z" fill={B} /><g fill="none" stroke={G} strokeWidth="4" strokeLinecap="round"><path d="M24 17C18 9 11 10 7 17M24 17c6-8 13-7 17 0M24 17c-7-2-12 3-13 11M24 17c7-2 12 3 13 11M24 17c-1-5-3-8-6-10M24 17c1-5 3-8 6-10" /></g></>}
      {id === 'baobab' && <><path d="M17 46c1-8 0-13-7-21l4-1 6 6 2-8h4l2 8 6-6 4 1c-7 8-8 13-7 21z" fill={B} /><g fill={G}><circle cx="10" cy="21" r="6" /><circle cx="38" cy="21" r="6" /><circle cx="19" cy="15" r="6.5" /><circle cx="29" cy="15" r="6.5" /></g></>}
      {id === 'flamboyant' && <><path d="M22 46c1-7 .5-10-7-18l3-1 5 5 1-6 1 6 5-5 3 1c-7 8-8 11-7 18z" fill={B} /><path d="M3 27C5 14 14 9 24 9s19 5 21 18c-6 3-36 3-42 0z" fill={G} />{[[10, 20], [17, 14], [25, 12], [33, 15], [39, 21], [21, 20], [30, 22], [13, 25]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.7" fill={R} />)}</>}
      {id === 'mango' && <><path d="M21 34h6v12h-6z" fill={B} /><path d="M24 5c12 0 18 8 18 17S35 38 24 38 6 31 6 22 12 5 24 5z" fill={G} />{[[15, 20], [31, 16], [24, 28], [35, 27], [13, 30]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="2.7" ry="3.6" fill={P} />)}</>}
      {id === 'candy' && <><path d="M22 34h4v12h-4z" fill={R} /><path d="M22 38l4-3v3l-4 3zM22 44l4-3v3l-4 3z" fill="#fff" /><path d="M24 4c5 6 12 17 12 24 0 6-5 8-12 8s-12-2-12-8c0-7 7-18 12-24z" fill={P} />{[[24, 13, R], [19, 21, '#fff'], [28, 21, G], [16, 29, R], [24, 29, '#fff'], [32, 29, R]].map(([x, y, f]) => <circle key={`${x}${y}`} cx={x} cy={y} r="3.2" fill={f as string} />)}</>}
    </svg>
  );
}
