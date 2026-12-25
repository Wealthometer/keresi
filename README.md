# Kérésì

3D Christmas cards for WhatsApp. Next.js, React Three Fiber, GSAP ScrollTrigger.

## Run it

```
npm install
npm run dev
```

Open http://localhost:3000. Scroll to open the gift, dress the tree, then send.

## Put it online (Vercel)

1. Push this folder to GitHub and import it at vercel.com.
2. Add a Redis database and set `KV_REST_API_URL` and `KV_REST_API_TOKEN` (see `.env.example`). Some Vercel integrations set these for you.
3. Deploy, then connect your own web address.

Without the database everything still works, but links are long because the whole card sits inside them.

## Where things are

| Change | File |
|---|---|
| Greetings, messages, colours, starting decorations | `lib/card.ts` |
| Words on the scroll story | `components/Story.tsx` |
| When things happen as you scroll | `lib/stage.ts` |
| 3D scene, camera, gift | `components/scene/Scene.tsx` |
| The eight trees | `components/scene/trees.ts` |
| Picture, caption and share sheet | `lib/share.ts` |
| Page colours and type | `app/globals.css` |
| Song when a gift opens | `public/unwrap.mp3` |

Lettering is Paytone One and text is Be Vietnam Pro, both under the SIL Open Font License.
