import type {
  DemoData,
  Lead,
  SiteMedia,
  SitePackage,
  SitePackageContent,
  SitePages,
  SiteService,
  Versioned,
  Website,
} from "./types";

/** Today as yyyy-MM-dd in local time (same format as validity dates). */
export const today = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const withinDates = (c: SitePackageContent, day: string) =>
  (!c.validFrom || c.validFrom <= day) && (!c.validUntil || c.validUntil >= day);

/** Visitors can see this package right now. Checked when reading, not only when publishing. */
export function isLive(p: SitePackage, day = today()) {
  return !!p.published && !p.archived && withinDates(p.published, day);
}

export const hasUnpublishedChanges = <T>(v: Versioned<T>) =>
  !!v.published && JSON.stringify(v.draft) !== JSON.stringify(v.published);

export type SitePackageStatus =
  | "Draft"
  | "Published"
  | "Changes not published"
  | "Scheduled"
  | "Expired"
  | "Archived";

export function packageStatus(
  p: SitePackage,
  day = today(),
): SitePackageStatus {
  if (p.archived) return "Archived";
  if (!p.published) return "Draft";
  if (p.published.validUntil && p.published.validUntil < day) return "Expired";
  if (p.published.validFrom && p.published.validFrom > day) return "Scheduled";
  return hasUnpublishedChanges(p) ? "Changes not published" : "Published";
}

/** Why a draft can't be published yet, or undefined if it can. */
export function publishProblem(c: SitePackageContent, day = today()) {
  if (!c.title.trim()) return "Add a title.";
  if (!c.destination.trim()) return "Add a destination.";
  if (!c.summary.trim()) return "Add a short summary.";
  if (c.validUntil && c.validUntil < day)
    return "The offer has ended. Update “Valid until” first.";
  if (c.validFrom && c.validUntil && c.validFrom > c.validUntil)
    return "“Valid from” is after “Valid until”.";
  if (
    c.startingPriceCentavos !== undefined &&
    (!Number.isSafeInteger(c.startingPriceCentavos) ||
      c.startingPriceCentavos < 0)
  )
    return "Check the starting price.";
  return undefined;
}

/* ---------- Public reads: published snapshots only ---------- */

/** A package as the public website sees it: published content fields only. */
export type PublicPackage = SitePackageContent & { id: string };

const toPublic = (p: SitePackage): PublicPackage => ({
  ...structuredClone(p.published!),
  id: p.id,
});

export function publicPackages(w: Website, day = today()): PublicPackage[] {
  return w.packages
    .filter((p) => isLive(p, day))
    .map(toPublic)
    .sort(
      (a, b) =>
        Number(b.featured) - Number(a.featured) ||
        a.order - b.order ||
        a.title.localeCompare(b.title),
    );
}

/** Undefined for drafts, unpublished, archived and expired packages. */
export function publicPackage(
  w: Website,
  id: string | null | undefined,
  day = today(),
): PublicPackage | undefined {
  const p = w.packages.find((x) => x.id === id);
  return p && isLive(p, day) ? toPublic(p) : undefined;
}

export const publicServices = (w: Website): SiteService[] =>
  structuredClone(w.services.published ?? []);

export const publicPages = (w: Website): SitePages | undefined =>
  w.pages.published && structuredClone(w.pages.published);

export const mediaById = (w: Website, id: string | undefined) =>
  w.media.find((m) => m.id === id);

export const mediaSrc = (m: SiteMedia | undefined) => m?.src ?? "";

/* ---------- Staff helpers ---------- */

/**
 * Customers who may be the same person as this one (same email or phone).
 * Shown to staff to decide; records are never merged automatically.
 */
export function possibleCustomerMatches(s: DemoData, customerId: string) {
  const c = s.customers.find((x) => x.id === customerId);
  if (!c) return [];
  const email = c.email.trim().toLowerCase(),
    phone = c.phone.replace(/\D/g, "");
  return s.customers.filter(
    (o) =>
      o.id !== c.id &&
      ((email && o.email.trim().toLowerCase() === email) ||
        (phone.length >= 7 && o.phone.replace(/\D/g, "") === phone)),
  );
}

export const isWebsiteLead = (l: Lead) => l.source === "Website";
