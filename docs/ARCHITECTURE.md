# Architecture

- **Next.js 15** (App Router) on Vercel, **React 19**, **TypeScript strict**, **Tailwind 3.4** with tokens from `docs/DESIGN_SYSTEM.md`.
- Fonts: Chelsea Market for headings, Bricolage Grotesque for text, self-hosted through `next/font`.
- No animation library: motion is CSS, short films and small hooks.

```
app/                    one folder per address; pages stay thin and call the parts below
src/components/         market (home), shop, store (product, cart, checkout, account),
                        recipes, library, story, policies, layout, seo, ui
src/lib/store/          the server client (api.ts reads for pages, browser calls beside it),
                        cart, orders, live refresh
src/lib/library/        the guides: list, bodies and links between them
content/library/        the guides' text (JSON)
public/media/           pictures and films, already sized
tests/                  node:test, needs Node 24 (`npm test`)
```

How pages are kept and refreshed: `docs/PERFORMANCE.md`. Why things are the way they are: `docs/DECISIONS.md`.
