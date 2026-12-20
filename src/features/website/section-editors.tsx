"use client";
import { useState } from "react";
import { toast } from "sonner";
import { useTravelStore } from "@/store";
import { hasUnpublishedChanges } from "@/domain/website";
import { Field, notify } from "@/components/shared";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { StatusChip } from "@/components/blocks";
import { ago } from "./shared";
import type { SitePages, SiteService, Versioned } from "@/domain/types";

function sectionState<T>(v: Versioned<T>, unsaved: boolean) {
  if (unsaved) return <span className="ws-dirty">Unsaved edits</span>;
  if (!v.published) return <StatusChip tone="wait">Not published</StatusChip>;
  if (hasUnpublishedChanges(v)) return <StatusChip tone="next">Changes not published</StatusChip>;
  return <StatusChip tone="ok">On the website</StatusChip>;
}

/** Services and contact details publish as a whole section, the way the data layer stores them. */
export function SectionEditors() {
  const w = useTravelStore((s) => s.website);
  // Remount the forms when the saved draft changes from elsewhere (undo, another tab).
  return (
    <>
      <ServicesEditor key={`svc-${w.services.updatedAt}`} />
      <ContactEditor key={`pg-${w.pages.updatedAt}`} />
    </>
  );
}

function SectionFoot({
  section,
  unsaved,
  onSave,
  label,
}: {
  section: "services" | "pages";
  unsaved: boolean;
  onSave: () => boolean;
  label: string;
}) {
  const s = useTravelStore();
  const v: Versioned<unknown> = s.website[section];
  const changes = hasUnpublishedChanges(v) || !v.published;
  return (
    <div className="ws-foot">
      <span className="ws-note">
        {v.publishedAt ? `Published ${ago(v.publishedAt)}.` : "Never published."}{" "}
        Visitors see the published version until you publish.
      </span>
      {hasUnpublishedChanges(v) && !unsaved && (
        <button
          type="button"
          className="btn small"
          onClick={() => notify(() => s.revertSiteSection(section), "Back to what the website shows")}
        >
          Undo changes
        </button>
      )}
      <button
        type="button"
        className="btn small"
        disabled={!unsaved}
        onClick={() => {
          if (onSave()) toast.success("Draft saved. The website hasn't changed yet.");
        }}
      >
        Save draft
      </button>
      <button
        type="button"
        className="btn small lime"
        disabled={!unsaved && !changes}
        onClick={() => {
          if (unsaved && !onSave()) return;
          notify(() => s.publishSiteSection(section), `${label} published`);
        }}
      >
        {unsaved ? "Save and publish" : "Publish"}
      </button>
    </div>
  );
}

function ServicesEditor() {
  const s = useTravelStore();
  const saved = s.website.services;
  const [list, setList] = useState<SiteService[]>(() => structuredClone(saved.draft));
  const unsaved = JSON.stringify(list) !== JSON.stringify(saved.draft);
  const edit = (i: number, patch: Partial<SiteService>) =>
    setList((l) => l.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const save = () => {
    try {
      s.saveSiteServicesDraft(list);
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unable to save.");
      return false;
    }
  };
  return (
    <section className="sheet ws-section" aria-labelledby="ws-services">
      <header className="sheet-h">
        <h2 id="ws-services">What we do</h2>
        <span className="note">The services on the homepage. They publish together.</span>
        <div className="right">{sectionState(saved, unsaved)}</div>
      </header>
      <div className="ws-body">
        <div className="ws-services">
          {list.map((x, i) => (
            <div className="ws-service" key={x.key}>
              <h3>{x.key === "mice" ? "MICE & events" : x.key}</h3>
              <Field label="Name">
                <Input
                  aria-label={`${x.key} name`}
                  value={x.title}
                  maxLength={80}
                  onChange={(e) => edit(i, { title: e.target.value })}
                />
              </Field>
              <Field label="One-line summary">
                <Textarea
                  aria-label={`${x.key} summary`}
                  value={x.summary}
                  maxLength={200}
                  rows={2}
                  onChange={(e) => edit(i, { summary: e.target.value })}
                />
              </Field>
            </div>
          ))}
        </div>
        <SectionFoot
          section="services"
          unsaved={unsaved}
          label="Services"
          onSave={save}
        />
      </div>
    </section>
  );
}

function ContactEditor() {
  const s = useTravelStore();
  const saved = s.website.pages;
  const [pages, setPages] = useState<SitePages>(() => structuredClone(saved.draft));
  const unsaved = JSON.stringify(pages) !== JSON.stringify(saved.draft);
  const c = pages.contact;
  const setContact = (patch: Partial<SitePages["contact"]>) =>
    setPages((p) => ({ ...p, contact: { ...p.contact, ...patch } }));
  const save = () => {
    try {
      s.saveSitePagesDraft(pages);
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unable to save.");
      return false;
    }
  };
  const fields: [keyof SitePages["contact"], string, string][] = [
    ["phone", "Office phone", "tel"],
    ["mobile", "Mobile numbers (separate with ·)", "text"],
    ["email", "Email", "email"],
    ["hours", "Office hours", "text"],
    ["facebookUrl", "Facebook page", "url"],
  ];
  return (
    <section className="sheet ws-section" aria-labelledby="ws-contact">
      <header className="sheet-h">
        <h2 id="ws-contact">Contact details and About</h2>
        <span className="note">Shown in the menu, the About section and the footer map.</span>
        <div className="right">{sectionState(saved, unsaved)}</div>
      </header>
      <div className="ws-body">
        <div className="ws-grid">
          {fields.map(([k, label, type]) => (
            <Field label={label} key={k}>
              <Input
                aria-label={label}
                type={type}
                value={c[k]}
                onChange={(e) => setContact({ [k]: e.target.value })}
              />
            </Field>
          ))}
          <div className="wide">
            <Field label="Office address">
              <Input
                aria-label="Office address"
                value={c.address}
                onChange={(e) => setContact({ address: e.target.value })}
              />
            </Field>
          </div>
          <div className="wide">
            <Field label="About MEP (the About section's intro)">
              <Textarea
                aria-label="About MEP"
                className="ws-textarea"
                value={pages.about.body}
                maxLength={1200}
                onChange={(e) => setPages((p) => ({ ...p, about: { ...p.about, body: e.target.value } }))}
              />
            </Field>
          </div>
        </div>
        <SectionFoot
          section="pages"
          unsaved={unsaved}
          label="Contact details"
          onSave={save}
        />
      </div>
    </section>
  );
}
