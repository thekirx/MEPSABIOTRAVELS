# MEP website + TravelOS CMS — implementation plan and contracts

Date: 6 November 2026, recreated 17 December 2026. Builds on the [design scope](2026-11-06-mep-website-cms-design.md) and the user decisions in `MEP_WEBSITE_CMS_HANDOFF.md`.

TravelOS is the main product. The website CMS is an add-on: one "Website" area in the staff portal, plus a separate client-facing site.

## Route map

| Audience | Route | Notes |
|---|---|---|
| Staff | existing routes unchanged | `/` demo welcome, `/dashboard`, `/inquiries`, `/quotations`, … |
| Staff | `/website/` | CMS: overview, trips, services, pages, photos (tabs, one route) |
| Staff | `/website/package/?id=` | trip editor (query route, static-export safe) |
| Public | `/site/` | home |
| Public | `/site/tours/`, `/site/tours/view/?id=` | catalog and detail (published content only) |
| Public | `/site/services/`, `/site/visa/`, `/site/about/`, `/site/contact/` | |

The Shell renders `/site/*` without staff chrome, the demo tour or the Shift+R reset shortcut (done). Public styles are scoped under `.site-root` in their own stylesheet.

## Workstreams and ownership

| # | Work | Status | Files |
|---|---|---|---|
| A | Data, publishing, migration, inquiry→quote bridge | **done** | `src/domain/types.ts`, `src/domain/website.ts`, `src/domain/quote.ts`, `src/store/*`, `src/seed/*`, shell gate, `tests/unit/website.test.ts` |
| B | Visual directions + curated media | in progress | `design/mocks/website/`, `public/site-media/` |
| C | Public site | after B is picked | `src/app/site/**`, `src/features/site/**` |
| D | Website CMS in TravelOS + inquiry context on People asking | after B is picked | `src/app/website/**`, `src/features/website/**`, `src/features/inquiries/`, one nav entry |
| E | Integration / QA | after C + D | `tests/e2e/website.spec.ts`, handoff log |

C and D touch different folders and consume only the contracts below, so they can run in parallel.

## Contracts (workstream A — implemented)

Content model in `src/domain/types.ts`: `Versioned<T>` (`draft`, `published?`, `publishedAt?`, `publishedBy?`, `updatedAt`), `SitePackageContent`, `SitePackage` (+ `id`, `archived?`), `SiteService`, `SitePages`, `SiteMedia`, `Website`, `WebsiteInquiryInput`; `DemoData.website`. Operational `Package` records are untouched.

Publication rules in `src/domain/website.ts`: `isLive`, `packageStatus` (Draft / Published / Changes not published / Scheduled / Expired / Archived), `publishProblem`, `publicPackages`, `publicPackage` (undefined for draft, unpublished, archived, expired), `publicServices`, `publicPages`, `mediaById`, `possibleCustomerMatches`. Expiry is evaluated when reading.

Store actions (Owner or Staff): `saveSitePackageDraft`, `publishSitePackage`, `unpublishSitePackage`, `revertSitePackageDraft`, `archiveSitePackage`, `saveSiteServicesDraft`, `saveSitePagesDraft`, `publishSiteSection`, `revertSiteSection`, `addSiteMedia`, `submitWebsiteInquiry`, and `createQuotation` now applies `lead.operationalPackageId` through the shared `packagePatch` (same logic as the quote editor's package picker; insurance kept).

Inquiry rules: `submissionId` makes resubmits return the same lead; requires name, email or phone, 1–100 travelers, a destination or live package, and a current-or-future `travelMonth` (UI screens parse it as a date); always creates a new `Website` customer, never merges by name; stores package title and mapping snapshots and a `WEB-YYYY-NNNN` reference; assigns the least-busy Staff member.

Persistence: key `travelos-demo-v1` and Zustand version 1 unchanged; `schemaVersion` 5 via `fromV4`, chained from v1–v3; `website` persisted; reset reseeds it; cross-tab sync copies the whole saved state.

Seed: 8 trips (El Nido, Boracay, Tokyo–Osaka, Hong Kong link to operational packages; Batanes is draft-only; Ilocos has ended), 9 services, page copy rewritten from the audit, and one sample website inquiry (Trisha Gonzales, WEB-2026-0001).

## Verification

Done for A: typecheck, lint (0 errors), 63 unit tests (19 new: draft isolation, unpublish/archive/expiry, publish blocked when ended, validation, double submit, no merge by name, package→quote with insurance, CMS never changes quotes/bookings, v3/v4 migration keeps records), build.

Still to do after C and D: E2E publish → public catalog/detail in another tab; draft not leaking; inquiry → People asking → quote with package; desktop and phone layouts.
