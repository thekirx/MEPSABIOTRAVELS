# MEP Travel website and TravelOS CMS — connected demo

Status: proposed for review. Date: 6 November 2026. Recreated 17 December 2026 after the original project folder was lost; content unchanged except where marked.

## Intent and agreed scope

The user wants a better MEP Travel website integrated with TravelOS as a CMS. They chose a connected demo first, before production infrastructure. The website audit (originally `docs/website-audit-2026-11-06/ANALYSIS.md`; lost with the original folder, see the handoff) is the content reference.

Success means demonstrating one complete loop: a staff member edits and publishes a package in TravelOS; the public website displays it; a visitor submits a package inquiry; staff see that inquiry with its source and package context and can begin the existing quotation workflow.

Everything below not explicitly agreed above is the builder's proposal for approval.

## Approaches and recommendation

1. Extend the existing Next.js project with public pages and a Website section in TravelOS. Reuse the domain/store and same-origin browser persistence. This gives a working connected demo with minimal duplication. Recommended.
2. Create a separate public app and a separate content system. This provides independent deployment but requires shared infrastructure just to demonstrate integration; two separate browser stores cannot synchronize across origins.
3. Build a full shared backend now. Appropriate for production, but outside the chosen demo-first phase.

## Public experience

**Decided:** the public site lives at `/site/` (its own client-facing layout); TravelOS routes, including the demo welcome at `/`, are unchanged. (Originally proposed: public homepage at `/`, welcome moved to `/demo/`.)

Proposed public pages:

- Home: clear MEP proposition, featured trips, service overview, group/corporate travel, selected real trip imagery, inquiry action.
- Tours: searchable/filterable destination catalog with starting price and duration when supplied.
- Tour detail: images, overview, itinerary, inclusions/exclusions, validity, and a package-specific inquiry form.
- Services: the nine service categories found on the live website, including MICE and custom travel.
- Visa assistance: service process and reviewed informational content; avoid unverified current requirements or guarantees.
- About: company story and selected past travel/event imagery.
- Contact/request a quote: name, contact details, destination, dates/month, travelers, service, message.

Static-export-compatible query detail routes may be used, such as `/site/tours/view?id=...`, to support newly created demo content without a server rebuild.

No instant-booking claim. Primary actions are “Request a quote” and “Plan my trip.” Submission confirmation explains the next step and shows a demo inquiry reference.

## TravelOS Website section

Add a focused content workspace, without redesigning unrelated staff operations:

- Overview with published/draft counts and links to preview the site.
- Packages: list, create/edit, draft/publish/unpublish, featured ordering, validity dates.
- Services: editable descriptions and inquiry calls to action.
- Pages: editable homepage, About, visa introduction, contact information and SEO fields.
- Media: choose from a curated local asset library; optional compressed local image upload with clear storage failure feedback.

Use structured fields rather than a general page builder. **Decided:** anyone (Owner or Staff) can publish.

Draft edits must not overwrite the current public content until Publish. Store a separate published snapshot. An unpublished or draft package must not appear in the public catalog or be readable through its detail URL. Publishing an expired offer must be blocked or require corrected validity. Archived offers should be distinct from active content.

## Data and integration

Keep existing package records used by quotation math intact. Introduce separate website content/publication records linked to an operational package when applicable. Public starting prices do not automatically reprice existing or accepted quotes.

A new inquiry records source `Website`, service, package identifier/title snapshot, destination, travelers, travel dates/month, customer contact and message. Create records only through validated store actions. Reuse the existing customer/lead workflow, without silently merging different people by name. Retain the submitted package title so later content changes do not erase inquiry context.

Public views receive explicit published content fields; they must not render operational costs, profit, payroll, customer lists or private notes. Because the demo still uses one browser store and has no authentication, this is a presentation boundary rather than a secure production boundary. Use synthetic inquiry/customer data in demonstrations.

Add versioned migration/defaults for website content through the existing `migrateSaved` schema chain. Retain the current storage key and middleware persistence version: its version-mismatch handler reseeds data, so a blind version bump would destroy the demo records. Preserve saved customers, quotations, bookings and payments. Keep existing reset behavior and extend cross-tab sync to include website records.

Same-origin tabs in one browser share updates. Different devices/browsers do not. There is no real email delivery, payment collection, login, CMS server or cloud upload in this phase. Existing simulated payment behavior stays labeled as simulated.

## Content and visual direction

A photographic travel website using the real MEP logo and a restrained adaptation of the charcoal, lime, red and cream TravelOS palette. Customer experience welcoming and destination-led; the staff CMS follows the existing practical interface.

Generate visual concepts before product implementation, covering homepage, catalog/detail, and CMS editor, with mobile behavior defined. Review before treating it as the visual specification.

Do not carry forward 2020 fares/departures, mismatched slideshow assets, generic “Picture” alt text, or placeholder links. Illustrative rates are presented as demo content. Credential claims, visa requirements, contact identities and legal text need owner verification before a live launch.

## Acceptance checks

1. Publish an edited package and see the published values on the public website in the same browser, including another open tab.
2. Save draft changes and confirm public content remains at the previous published version.
3. Unpublish a package and confirm catalog and direct detail access exclude it.
4. Submit a valid package inquiry and see it in TravelOS with all context; repeated clicks do not create duplicate leads.
5. Start the existing quote workflow from the inquiry, preserving the selected package when it has an operational mapping.
6. Refresh and confirm content/inquiries persist. Confirm existing saved operations survive migration.
7. Verify forms, empty/error states, links, image loading, keyboard access, desktop and mobile layouts.
8. Run type, lint, build, domain and browser checks. Compare rendered UI with accepted visual concepts.

## Later production phase

Shared database and media storage, real staff authentication, server-side permissions, safe public content endpoints, spam-protected inquiry intake, notifications, backups, audit history and publication/revalidation. Public quote approval requires secure share links. Real payments require verified provider events.
