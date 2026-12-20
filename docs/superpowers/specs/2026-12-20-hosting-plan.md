# Hosting plan: website at meptravelsabio.kirkorino.com, TravelOS at /team

Updated: 20 December 2026. Status: **all 6 steps done** (20 Dec).

## Target

| Address | What | Who |
|---|---|---|
| `meptravelsabio.kirkorino.com/` | MEP public website (the Q home mock, built for real) | Clients |
| `meptravelsabio.kirkorino.com/trips/…`, `/quote/…` | Trip pages, quote form | Clients |
| `meptravelsabio.kirkorino.com/team/` | TravelOS (demo welcome, then dashboard, quotations, bookings…) | MEP staff |
| `meptravelsabio.kirkorino.com/team/website/` | TravelOS "Website" screen: edit and publish trips, see website inquiries | MEP staff |

One app, one address. Because the website and TravelOS share the same origin, they share the demo's browser storage (`travelos-demo-v1`): a quote request sent on the website shows up in TravelOS straight away in the same browser, and a trip published in TravelOS shows on the website. This is the "connected demo" the handoff asks for.

**Limit to say out loud in the demo:** storage is per browser. A client on their phone and staff on their laptop do not see each other's data until there is a shared backend (Supabase is already a connected service and is the natural next step).

## What we found

- kirkorino.com is hosted on **Vercel** with DNS on **Cloudflare** (`thea`/`anuj.ns.cloudflare.com`). `meptravelsabio.kirkorino.com` does not exist yet.
- TravelOS is Next.js 16 with `output: "export"` and `trailingSlash: true`: plain static files, so any static host works and Vercel is simplest.
- Today TravelOS owns `/` (demo welcome) and top-level routes `/dashboard/`, `/quotations/`, `/bookings/` … About 32 internal links point at those.
- GitHub repo `thekirx/MEPSABIOTRAVELS` is **public**; the new work is on branch `website-cms`.

## Steps

1. **Move TravelOS under `/team`** — **done 20 Dec**. Pages live in `src/app/team/`; links were prefixed directly (`/team/quotations/…`) rather than through a helper; the shell treats everything outside `/team` and `/approve` as public; `/approve/` stays at the root because customers open it from an email; `/` shows a temporary "Preview" page until step 2; old addresses forward to `/team/…` (see below).
   - Move `src/app/{dashboard,quotations,bookings,…}` into `src/app/team/…`; the demo welcome moves to `src/app/team/page.tsx`.
   - Replace hard-coded links with one helper (`teamPath("/quotations")`) so the prefix lives in one place.
   - Old links keep working: `/dashboard/`, `/bookings/view/?id=…` etc. forward to the same page under `/team/`, keeping `?id=` and `#` anchors. These are small pages in `src/app/<old path>/` using `src/features/legacy/move-to-team.tsx`. (Redirects in `vercel.json` were tried first, but Vercel ignored them for this static export, so `vercel.json` is now empty.)
   - Check: typecheck, lint, unit tests, build, Playwright (update its URLs).
2. **Build the public site at `/`** from the approved mock (Q home: Unfold hero, Where to next bar, Go together gallery, What we do, Popular right now, About, FAQs, map footer). — **done 20 Dec**. Code in `src/features/site/` (`home.tsx`, `gallery.tsx`, `quote-sheet.tsx`); styles in `site.css`, all scoped under `.mep` so they never reach `/team`. Trips, services, About text and contact details read the **published** website data; the "Where to next?" bar and every trip open a quote form that calls `submitWebsiteInquiry`, so a request shows up in TravelOS under People asking → New Inquiry. Inter Tight is stored in `src/app/fonts/` because the Google Fonts download failed in Turbopack builds. Hero copy, gallery captions and FAQs are still fixed text (editable in step 3 if wanted).
   - Its own layout, no TravelOS menus; reads **published** trips only; quote bar creates a website inquiry through the existing bridge.
   - Media from `public/site-media/`.
3. **TravelOS Website screen** at `/team/website/`: trip list with Published / Changes not published / Draft / Expired, edit, publish, and the inquiry inbox. Anyone can publish (your decision). — **done 20 Dec**. Code in `src/features/website/`. "Website" is in the TravelOS menu for everyone. The list shows each trip's status (On the website, Changes not published, Draft, Scheduled, Offer ended, Archived) with one-click publish; the trip editor (`/team/website/trip/?id=…`, no id = new trip) edits name, destination, length, summary, photo (pick or upload), "from" price, show-from/until dates, linked TravelOS package and the detail lists, with a live card preview; services (What we do) and contact details + About text publish as sections; the latest website requests link to People asking. Still fixed text on the site: hero headline, gallery captions and FAQs. The TravelOS menu bar now scrolls sideways on narrower laptops instead of widening the page.
4. **Preview deploy** on Vercel from branch `website-cms` — **done 20 Dec**. No new project was needed: the existing Vercel project `mepsabiotravels` is connected to the GitHub repo, so every push to `website-cms` builds a preview automatically. Fixed address for the branch: `https://mepsabiotravels-git-website-cms-thekirxs-projects.vercel.app/` (TravelOS at `/team/`). Previews are behind Vercel's login (Vercel Authentication), so only signed-in team members can open them; a temporary share link (23 h) was created through the Vercel connector to test it. Production (`mepsabiotravels.vercel.app`) still serves `main` and was not touched.
5. **Attach the domain** — **partly done 20 Dec**: the domain is added to the Vercel project `mepsabiotravels`, tied to branch `website-cms`, and Cloudflare has `CNAME meptravelsabio → d9be744f627364f0.vercel-dns-017.com` (DNS only). HTTPS works. But a domain tied to a branch counts as a preview, so Vercel's login (Standard Protection) still covers it: visitors see a Vercel login page. **Then (20 Dec, your call) Vercel Authentication was turned off for the project**, so the domain is public. Side effect: every preview build of `mepsabiotravels` (past and future) can be opened by anyone with its link. To protect previews again later: Vercel → project → Settings → Deployment Protection → Vercel Authentication → Standard Protection (the domain would then need to move to production first, step 6). Pages still carry `noindex`, so search engines shouldn't list them.
   - Vercel: add `meptravelsabio.kirkorino.com` to the project.
   - Cloudflare: `CNAME meptravelsabio → cname.vercel-dns.com`, **DNS only (grey cloud)** so Vercel issues the certificate; proxying can be turned on later with SSL set to Full (strict).
6. **Merge** `website-cms` into `main` once you approve the preview. — **done 20 Dec**: `website-cms` merged into `main` (merge commit `7256aa0`, no conflicts). Production (`mepsabiotravels.vercel.app`) now serves the new site at `/` and TravelOS at `/team/`; old TravelOS addresses forward. `meptravelsabio.kirkorino.com` was then moved to production (no Git branch), so only `main` goes live there; `website-cms` pushes stay previews. Vercel login is still off for the project; with the domain on production it can be turned back on (Settings → Deployment Protection → Standard Protection) without locking the site. `mepsabiotravels.kirkorino.com` was already on the project but has no DNS record, so it doesn't load.

## Decisions for you

1. **Who can open `/team`?** Right now anyone with the link can. Options: leave it open (it's a demo with sample data), a simple demo PIN screen, or Vercel password protection (needs a paid Vercel plan).
2. **Keep search engines out?** The site uses MEP's real name, logo and client photos but isn't MEP's official site yet. Recommend `noindex` on everything plus a small "Preview" label until MEP signs off.
3. **GitHub repo visibility.** It is public, so the client photos and MEP branding are public there. Fine for now per your call; revisit before MEP's final photos go in.
4. **Old TravelOS demo links** (shared earlier at the old address, if any): redirect them, or let them break.

## Not in this plan

Real backend (accounts, shared data, emails), payments, analytics, and MEP's own domain (meptravel.com). Each is a later step once MEP approves the site.
