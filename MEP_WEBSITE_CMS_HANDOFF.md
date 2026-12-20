# MEP Travel Website + TravelOS CMS — Multi-AI Handoff

Updated: 17 December 2026 (Asia/Manila)
Project directory: `/Users/kiro/Desktop/MEPSABIOTRAVELS` (git repository; commit as you go)

> **Recovery note.** The original working folder `~/Desktop/MEPTRVL` was lost after 6 November (no git push, no Time Machine). This folder started as the 4 November copy from GitHub (`thekirx/MEPSABIOTRAVELS`). The 6 November data layer, tests, plan and scope were rebuilt here on 17 December. The 104 MB website audit archive (`docs/website-audit-2026-11-06/`) was **not** rebuilt; the key facts from it are kept below.

## Start here

Goal: replace MEP Travel's brochure website with a better public website and manage its content from the existing TravelOS staff portal, as a **connected demo** (one local app, browser storage, no real backend, auth, payments or email).

Read in order:
1. This file.
2. [Design scope](docs/superpowers/specs/2026-11-06-mep-website-cms-design.md).
3. [Implementation plan and contracts](docs/superpowers/specs/2026-11-06-mep-website-cms-plan.md).
4. [TravelOS README](README.md), [HANDOFF.md](HANDOFF.md), [DECISIONS.md](DECISIONS.md). Verify against source rather than older document counts.

## User decisions

- **20 Dec update: one address, `meptravelsabio.kirkorino.com`.** The public website is at `/`, TravelOS at `/team/` (welcome at `/team/`), the client approval page stays at `/approve/`. See [hosting plan](docs/superpowers/specs/2026-12-20-hosting-plan.md). Earlier plan, now replaced: TravelOS kept its routes (demo welcome at `/`) and the public website lived at `/site/` with its own client-facing layout and no TravelOS menus. Same origin only so the browser-saved demo data is shared. In production they become two linked apps (client site + team portal) on a shared backend.
- **Visual concepts first.** Public pages are built only after the user picks a direction. Data work does not wait.
- **Anyone can publish** (Owner or Staff).
- **TravelOS is the main product; the CMS is an add-on.** Combine work that shares core files; split only independent parts. Keep the demo easy to follow.
- 17 Dec: the user asked for **multiple mock directions** (design-options skill), built with the **apple-design** skill, cards/icons polished with **better-ui**, animations reviewed with **emil-design-eng**.

## Business understanding

M.E.P. Sabio Travel Services, Las Piñas City, established 21 July 2014. Customized domestic/international trips, group travel and MICE. Nine services: tour packages, air ticketing, hotel accommodation, visa assistance, passporting, land tours/transportation, MICE events, yacht rental, helicopter rental. Agency workflow: inquiry → quotation → flight options → customer approval → booking → ticketing/payments/visas. Travel insurance is part of every quote. Never imply instant confirmed bookings.

Contact details observed on the live site (confirm before launch): office 2/F Unit 205 SMB Building, #27 Naga Road, Pulang Lupa Dos, Las Piñas City; landline (02) 8887-0943; mobiles 0921-579-5145 and 0917-868-9974; email reservations@meptravel.com (a Gmail address also appears); Facebook /mepsabiotravel (a second page also appears).

Content cautions from the audit: 2020 Korea fares/departures are historical; several article CTAs were placeholder links; most destination photos are posters with captions and white frames baked in; some images are stock; accreditation claims (DOT, PTAA, PHILTOA, …) are self-published and unverified; OCR text is unverified.

## Architecture

Next.js 16 / React 19 / TypeScript, Tailwind 4, Zustand persisted to LocalStorage key `travelos-demo-v1`, static export (`output: "export"`, `trailingSlash: true`), Vitest + Playwright. Node 22.12+.

Shared files with one owner at a time: `src/domain/types.ts`, `src/store/actions.ts`, `src/store/index.ts`, `src/store/migrate.ts`, `src/components/shell/shell.tsx`, root layout, `src/app/globals.css`.

## Critical rules

- Public pages read **published snapshots** only; saving a draft never changes them; expiry is checked when reading.
- Public starting prices never reprice quotes or bookings.
- Website inquiries keep the package title snapshot, never merge customers by name, and are double-submit safe.
- Extend `migrateSaved`; never bump the Zustand persist version (its mismatch handler reseeds and wipes demo data).
- Existing payment/approval simulations stay labelled as simulated.
- Use static-export-compatible query routes for editable content.

## Workstreams

See the plan for files and status. A (data/publishing/bridge) is done. B (visual directions) is in progress. C (public site) and D (CMS) start after the user picks a direction and can run in parallel. E (E2E/QA) last.

## Checks

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run e2e
```

## Progress log

- 2026-11-06: Site scraped/analyzed; scope and handoff written; user decisions recorded; workstream A built and verified; first concepts made. (All in `~/Desktop/MEPTRVL`, later lost.)
- 2026-12-17: Folder loss found. Rebuilt in MEPSABIOTRAVELS with git: workstream A (63 unit tests pass, lint 0 errors, build passes), scope, plan and this handoff. Next: re-download curated photos, build multiple mock directions for the user to pick from.
