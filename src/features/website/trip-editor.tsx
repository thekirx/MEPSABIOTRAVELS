"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ExternalLink, ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { useTravelStore } from "@/store";
import { mediaById, packageStatus, publishProblem } from "@/domain/website";
import { money } from "@/domain/money";
import { Field, notify } from "@/components/shared";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SiteStatus, SitePhoto, ago } from "./shared";
import type { SitePackage, SitePackageContent } from "@/domain/types";
import "./website.css";

type Form = {
  title: string;
  destination: string;
  region: SitePackageContent["region"];
  durationLabel: string;
  summary: string;
  price: string;
  imageIds: string[];
  highlights: string;
  itinerary: string;
  inclusions: string;
  exclusions: string;
  validFrom: string;
  validUntil: string;
  featured: boolean;
  order: number;
  operationalPackageId: string;
};

const blank: SitePackageContent = {
  title: "",
  destination: "",
  region: "Domestic",
  durationLabel: "",
  summary: "",
  imageIds: [],
  highlights: [],
  itinerary: [],
  inclusions: [],
  exclusions: [],
  featured: false,
  order: 999,
};

const toForm = (c: SitePackageContent): Form => ({
  title: c.title,
  destination: c.destination,
  region: c.region,
  durationLabel: c.durationLabel,
  summary: c.summary,
  price: c.startingPriceCentavos !== undefined ? String(c.startingPriceCentavos / 100) : "",
  imageIds: [...c.imageIds],
  highlights: c.highlights.join("\n"),
  itinerary: c.itinerary.join("\n"),
  inclusions: c.inclusions.join("\n"),
  exclusions: c.exclusions.join("\n"),
  validFrom: c.validFrom ?? "",
  validUntil: c.validUntil ?? "",
  featured: c.featured,
  order: c.order,
  operationalPackageId: c.operationalPackageId ?? "",
});

const lines = (t: string) =>
  t
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);

function fromForm(f: Form): SitePackageContent {
  const price = f.price.replace(/[₱,\s]/g, "");
  const n = Number(price);
  return {
    title: f.title,
    destination: f.destination,
    region: f.region,
    durationLabel: f.durationLabel,
    summary: f.summary,
    startingPriceCentavos: price === "" ? undefined : Number.isFinite(n) ? Math.round(n * 100) : NaN,
    imageIds: f.imageIds,
    highlights: lines(f.highlights),
    itinerary: lines(f.itinerary),
    inclusions: lines(f.inclusions),
    exclusions: lines(f.exclusions),
    validFrom: f.validFrom || undefined,
    validUntil: f.validUntil || undefined,
    featured: f.featured,
    order: f.order,
    operationalPackageId: f.operationalPackageId || undefined,
  };
}

/** Shrinks an uploaded photo so it fits the demo's browser storage. */
async function compress(file: File): Promise<string> {
  const img = await createImageBitmap(file);
  for (const [max, q] of [
    [1400, 0.8],
    [1100, 0.7],
    [900, 0.6],
  ] as const) {
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * k);
    canvas.height = Math.round(img.height * k);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL("image/jpeg", q);
    if (url.length < 400_000) return url;
  }
  throw new Error("That photo is too large for the demo. Try a smaller one.");
}

export function TripEditor() {
  const params = useSearchParams();
  const id = params.get("id") ?? undefined;
  const p = useTravelStore((s) => s.website.packages.find((x) => x.id === id));
  if (id && !p)
    return (
      <>
        <Link className="back" href="/team/website/">
          ← Website
        </Link>
        <p>This trip doesn&apos;t exist. It may have been removed when the demo was reset.</p>
      </>
    );
  // Remount when the saved draft changes, so the form always starts from it.
  return <Editor key={`${id ?? "new"}-${p?.updatedAt ?? ""}`} id={id} pkg={p} />;
}

function Editor({ id, pkg }: { id?: string; pkg?: SitePackage }) {
  const s = useTravelStore();
  const router = useRouter();
  const saved = toForm(pkg?.draft ?? blank);
  const [f, setF] = useState<Form>(saved);
  const set = (patch: Partial<Form>) => setF((x) => ({ ...x, ...patch }));
  const unsaved = !pkg || JSON.stringify(f) !== JSON.stringify(saved);
  const content = fromForm(f);
  const problem =
    content.startingPriceCentavos !== undefined && !Number.isFinite(content.startingPriceCentavos)
      ? "Check the starting price."
      : publishProblem(content);
  const status = pkg && packageStatus(pkg);
  const photo = mediaById(s.website, f.imageIds[0]);

  const save = (): string | undefined => {
    try {
      const newId = s.saveSitePackageDraft(id, content);
      if (!id) router.replace(`/team/website/trip/?id=${newId}`);
      return newId;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unable to save.");
      return undefined;
    }
  };
  const publish = () => {
    if (problem) return toast.error(problem);
    const saveId = unsaved ? save() : id;
    if (!saveId) return;
    notify(
      () => s.publishSitePackage(saveId),
      status === "Changes not published" || status === "Published"
        ? "Changes are on the website"
        : `“${content.title}” is on the website`,
    );
  };

  return (
    <>
      <Link className="back" href="/team/website/">
        ← Website
      </Link>
      <section className="hello">
        <div>
          <h1>{f.title || (pkg ? "Untitled trip" : "New trip")}</h1>
          <p>
            {status ? <SiteStatus status={status} /> : "Not saved yet."}{" "}
            {pkg && <>Saved {ago(pkg.updatedAt)}.</>}{" "}
            {unsaved && pkg && <span className="ws-dirty">Unsaved edits</span>}
          </p>
        </div>
        <div className="ws-head-actions">
          {status && ["Published", "Changes not published"].includes(status) && (
            <a className="btn" href="/#trips" target="_blank" rel="noopener">
              See it on the website <ExternalLink size={16} aria-hidden />
            </a>
          )}
          <button className="btn" disabled={!unsaved} onClick={() => save() && toast.success("Draft saved. The website hasn't changed yet.")}>
            Save draft
          </button>
          {status !== "Archived" && (
            <button
              className="btn lime"
              disabled={!!problem || (!unsaved && status === "Published")}
              title={problem}
              onClick={publish}
            >
              {status === "Published" && !unsaved
                ? "Up to date"
                : status === "Published" || status === "Changes not published"
                  ? unsaved
                    ? "Save and publish"
                    : "Publish changes"
                  : unsaved
                    ? "Save and publish"
                    : "Publish"}
            </button>
          )}
        </div>
      </section>

      <div className="ws-editor">
        <div>
          <section className="sheet">
            <header className="sheet-h">
              <h2>The basics</h2>
              <span className="note">What visitors see on the trip card.</span>
            </header>
            <div className="ws-body ws-grid">
              <Field label="Trip name">
                <Input aria-label="Trip name" value={f.title} maxLength={90} onChange={(e) => set({ title: e.target.value })} />
              </Field>
              <Field label="Destination">
                <Input
                  aria-label="Destination"
                  value={f.destination}
                  maxLength={80}
                  placeholder="e.g. El Nido, Palawan"
                  onChange={(e) => set({ destination: e.target.value })}
                />
              </Field>
              <Field label="Philippines or abroad">
                <select
                  aria-label="Philippines or abroad"
                  value={f.region}
                  onChange={(e) => set({ region: e.target.value as Form["region"] })}
                >
                  <option value="Domestic">Philippines</option>
                  <option value="International">Abroad</option>
                </select>
              </Field>
              <Field label="Length">
                <Input
                  aria-label="Length"
                  value={f.durationLabel}
                  maxLength={20}
                  placeholder="e.g. 4D3N"
                  onChange={(e) => set({ durationLabel: e.target.value })}
                />
              </Field>
              <div className="wide">
                <Field label="Short summary">
                  <Textarea
                    aria-label="Short summary"
                    value={f.summary}
                    maxLength={240}
                    rows={3}
                    onChange={(e) => set({ summary: e.target.value })}
                  />
                </Field>
              </div>
              <label className="ws-check wide">
                <input type="checkbox" checked={f.featured} onChange={(e) => set({ featured: e.target.checked })} />
                Feature it first in “Popular right now”
              </label>
            </div>
          </section>

          <section className="sheet">
            <header className="sheet-h">
              <h2>Photo</h2>
              <span className="note">The first photo on the trip card and its quote form.</span>
            </header>
            <div className="ws-body">
              <div className="ws-photos" role="radiogroup" aria-label="Trip photo">
                {s.website.media.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    role="radio"
                    aria-checked={f.imageIds[0] === m.id}
                    aria-label={m.alt}
                    title={m.alt}
                    className="ws-photo"
                    onClick={() => set({ imageIds: [m.id, ...f.imageIds.filter((x) => x !== m.id)] })}
                  >
                    <SitePhoto media={m} alt="" />
                  </button>
                ))}
              </div>
              <label className="btn small ws-upload">
                <ImagePlus size={16} aria-hidden /> Upload a photo
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    try {
                      const src = await compress(file);
                      const mid = s.addSiteMedia({
                        src,
                        alt: f.destination ? `Trip photo, ${f.destination}` : "Trip photo",
                        tags: ["upload"],
                      });
                      set({ imageIds: [mid, ...f.imageIds] });
                      toast.success("Photo added. Save the trip to keep it on this trip.");
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : "Couldn't read that photo.");
                    }
                  }}
                />
              </label>
              <p className="ws-help">Photos are stored in this browser for the demo, so keep them under about 1 MB.</p>
            </div>
          </section>

          <section className="sheet">
            <header className="sheet-h">
              <h2>Price and dates</h2>
              <span className="note">The price is a guide for visitors. It never changes a quote.</span>
            </header>
            <div className="ws-body ws-grid">
              <Field label="From (₱ per person)">
                <Input
                  aria-label="Starting price in pesos"
                  inputMode="decimal"
                  value={f.price}
                  placeholder="Leave empty to show “Ask us”"
                  onChange={(e) => set({ price: e.target.value })}
                />
              </Field>
              <Field label="Start quotes from (TravelOS package)">
                <select
                  aria-label="Start quotes from"
                  value={f.operationalPackageId}
                  onChange={(e) => set({ operationalPackageId: e.target.value })}
                >
                  <option value="">Custom quote</option>
                  {s.packages.map((op) => (
                    <option key={op.id} value={op.id}>
                      {op.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Show from">
                <Input aria-label="Show from" type="date" value={f.validFrom} onChange={(e) => set({ validFrom: e.target.value })} />
              </Field>
              <Field label="Show until">
                <Input aria-label="Show until" type="date" value={f.validUntil} onChange={(e) => set({ validUntil: e.target.value })} />
              </Field>
              <p className="ws-help wide">
                Leave the dates empty to keep the trip up until you take it off. After “Show until”, it
                disappears from the website on its own.
              </p>
            </div>
          </section>

          <section className="sheet">
            <header className="sheet-h">
              <h2>Trip details</h2>
              <span className="note">One item per line. Shown when a visitor opens the trip.</span>
            </header>
            <div className="ws-body ws-grid">
              {(
                [
                  ["highlights", "Highlights"],
                  ["itinerary", "Day by day"],
                  ["inclusions", "Included"],
                  ["exclusions", "Not included"],
                ] as const
              ).map(([k, label]) => (
                <Field label={label} key={k}>
                  <Textarea
                    aria-label={label}
                    className="ws-textarea"
                    rows={5}
                    value={f[k]}
                    onChange={(e) => set({ [k]: e.target.value })}
                  />
                </Field>
              ))}
            </div>
          </section>

          {pkg && (
            <section className="sheet">
              <header className="sheet-h">
                <h2>Take it down</h2>
              </header>
              <div className="ws-body ws-foot">
                {status === "Changes not published" && !unsaved && (
                  <button className="btn small" onClick={() => notify(() => s.revertSitePackageDraft(pkg.id), "Back to what the website shows")}>
                    Undo changes
                  </button>
                )}
                {pkg.published && (
                  <button className="btn small" onClick={() => notify(() => s.unpublishSitePackage(pkg.id), "Taken off the website. It's a draft again.")}>
                    Take off the website
                  </button>
                )}
                <button
                  className="btn small"
                  onClick={() =>
                    notify(
                      () => s.archiveSitePackage(pkg.id, status !== "Archived"),
                      status === "Archived" ? "Restored as a draft" : "Archived and taken off the website",
                    )
                  }
                >
                  {status === "Archived" ? "Restore" : "Archive"}
                </button>
                <span className="ws-note">Quotes and trips already made from this page are never changed.</span>
              </div>
            </section>
          )}
        </div>

        <aside className="ws-side" aria-label="Preview">
          <div className="ws-preview">
            <div className="ws-pic">
              <SitePhoto media={photo} alt="" />
              {f.featured && <span className="ws-badge">Popular</span>}
            </div>
            <div className="ws-txt">
              <small>
                {f.destination || "Destination"}
                {f.durationLabel && ` · ${f.durationLabel}`}
              </small>
              <b>{f.title || "Trip name"}</b>
              <p>{f.summary || "A short summary of the trip."}</p>
              <span className="ws-price">
                {content.startingPriceCentavos !== undefined && Number.isFinite(content.startingPriceCentavos)
                  ? `From ${money(content.startingPriceCentavos)} per person`
                  : "Ask us for a price"}
              </span>
            </div>
          </div>
          {problem ? (
            <p className="ws-problem" role="status">
              Before publishing: {problem}
            </p>
          ) : (
            <p className="ws-help">
              Preview of the trip card. Visitors see the published version until you publish.
            </p>
          )}
        </aside>
      </div>
      {unsaved && status !== "Archived" && (
        <div className="ws-savebar" role="region" aria-label="Unsaved edits">
          <span>Unsaved edits</span>
          <button className="btn small white" onClick={() => save() && toast.success("Draft saved. The website hasn't changed yet.")}>
            Save draft
          </button>
          <button className="btn small lime" disabled={!!problem} onClick={publish}>
            Publish
          </button>
        </div>
      )}
    </>
  );
}
