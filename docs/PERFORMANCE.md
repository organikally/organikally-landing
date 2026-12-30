# Performance

Rules shared by every app are in the project folder's `docs/PERFORMANCE_AND_AUDIT_STANDARDS.md`. This page is how the website meets them.

## Targets (phone)

LCP under 2.0 s · CLS under 0.1 · TBT under 200 ms · first byte under 0.3 s.

## Where pages are made

Functions run in Mumbai (`regions` in `vercel.json`), beside the server and most visitors. Before 29 December 2026 they ran in Washington, and every fresh page paid for the trip twice.

| Pages | How | Why |
|---|---|---|
| Home, story, policies, library, recipes | kept, made again after 5 minutes | the same for everyone |
| Product, khapli atta | made for each visit, product read fresh | price and stock on the page and in Google's data are never old |
| Shop, category, recipe list | made for each visit, data read fresh | filters are in the address, and Amplify keeps whole pages only, not the data behind them |
| Cart, checkout, account, orders | made for each visit, data read in the browser | personal |

Product pages could be kept as well, for a first byte near 0.05 s. That needs the server to be able to say "this product changed" (`REVALIDATE_SECRET` equal on both sides). Without it the first visitor after a quiet week could see an old price.

## Reading from the server (`src/lib/store/api.ts`)

- Every read gives up after 6 s (20 s in a build).
- One visit asks for the same thing once: header, page and footer share the answer (`readOnce`). Nothing is carried over to the next visit. The time limit switches off Next's own sharing, so do not call `fetch` for shop data anywhere else.
- One question for a list, never one for each thing in it. The recipe list names the products each recipe uses (`product_slugs`), so a product page does not open the recipes to choose three.
- Shop reads throw on failure, so a good kept page is not replaced by an empty one.
- Tags: `store-products`, `store-settings` (delivery fee, legal details, Club plan), `recipes`.
- When something is saved, the server calls `/api/revalidate` with the shared secret and the tags. The old copy is thrown away at once, so the next visitor gets the new page. No secret set, or a wrong one, is refused. If the call is lost, the 5 minutes above still apply.

## Live screens

`useLiveRefresh` with the intervals in `order-state.ts`. Use it for anything staff, a courier or the bank can change.

**The Club page** (`ClubGate.tsx`, rules in `club-wait.ts`): while a payment is being confirmed it asks every 10 seconds, every 30 after three minutes, and at once when the shopper comes back. Join and Renew are gone until the answer is in, also when the membership could not be read at all (then it asks every 30 seconds). The page has several Join buttons; `ClubGate` does the buying for all of them, so only one purchase can run. A payment made on the page is believed for half an hour even if the server has not heard of it.

**The cart:**

- Signed out: the cart is in the browser (`guest-cart.ts`). Every change starts from the saved copy, never from the tab's memory, and the other tabs hear about it.
- Signed in: another open tab shows a change after its next cart call or a reload. The number follows quick taps at once and only the last one is sent, one call at a time (`cart-queue.ts`). The server's answer always wins. Checkout asks for the price only when nothing is still being saved.

## Pictures and films

- Pages are never kept by browsers. Next.js adds "show the old one for a year while fetching" to kept pages, and Amplify passes that on, so after a publish a returning shopper could get a blank page. `NEXT_PRIVATE_CDN_CONSUMED_SWR_CACHE_CONTROL=1` in the build script removes it (vercel/next.js#99726). Do not use `expireTime` for this: it makes the first visitor after five quiet minutes wait for a new page.
- `/media`, `/hero` and `/brand` are kept by browsers for a week, then checked in the background. A changed file still needs a new name to show at once.
- The banner film loads after the page and not on a slow line, with data saving or with reduced motion.
- Product links have `prefetch={false}`: those pages are made per visit, so loading them ahead only costs the server.
