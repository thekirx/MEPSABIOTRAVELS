"use client";
import Link from "next/link";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { useTravelStore } from "@/store";
import {
  hasUnpublishedChanges,
  isWebsiteLead,
  mediaById,
  packageStatus,
  publishProblem,
  type SitePackageStatus,
} from "@/domain/website";
import { displayDate } from "@/domain/dates";
import { money } from "@/domain/money";
import { Block } from "@/components/blocks";
import { EmptyState, notify } from "@/components/shared";
import { SiteStatus, SitePhoto, ago } from "./shared";
import { SectionEditors } from "./section-editors";
import type { SitePackage } from "@/domain/types";
import "./website.css";

const filters: { label: string; match: (s: SitePackageStatus) => boolean }[] = [
  { label: "All", match: (s) => s !== "Archived" },
  { label: "On the website", match: (s) => s === "Published" || s === "Changes not published" },
  { label: "Changes not published", match: (s) => s === "Changes not published" },
  { label: "Drafts", match: (s) => s === "Draft" || s === "Scheduled" },
  { label: "Offer ended", match: (s) => s === "Expired" },
  { label: "Archived", match: (s) => s === "Archived" },
];

/** TravelOS › Website: what the public site shows, and what's waiting to be published. */
export function WebsiteScreen() {
  const s = useTravelStore(),
    params = useSearchParams();
  const [filter, setFilter] = useState(params.get("filter") ?? "All");
  const w = s.website;
  const status = (p: SitePackage) => packageStatus(p);
  const live = w.packages.filter((p) => ["Published", "Changes not published"].includes(status(p)));
  const waiting =
    w.packages.filter((p) => status(p) === "Changes not published").length +
    Number(hasUnpublishedChanges(w.services)) +
    Number(hasUnpublishedChanges(w.pages));
  const requests = s.leads
    .filter(isWebsiteLead)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const newRequests = requests.filter((l) => l.stage === "New Inquiry");
  const f = filters.find((x) => x.label === filter) ?? filters[0];
  const rows = [...w.packages]
    .filter((p) => f.match(status(p)))
    .sort((a, b) => a.draft.order - b.draft.order);
  const name = (id?: string) => s.agents.find((a) => a.id === id)?.name.split(" ")[0];

  return (
    <>
      <section className="hello">
        <div>
          <h1>Website</h1>
          <p>
            Trips, services and contact details on MEP&apos;s public website. Edits stay as drafts
            until you publish them.
          </p>
        </div>
        <div className="ws-head-actions">
          <a className="btn" href="/" target="_blank" rel="noopener">
            Open the website <ExternalLink size={16} aria-hidden />
          </a>
          <Link className="btn lime" href="/team/website/trip/">
            + New trip
          </Link>
        </div>
      </section>

      <section className="stats ws-stats">
        <Block tag="Trips on the website">
          <div className="big num" data-testid="ws-live">{live.length}</div>
          <p>Visitors can see and ask about these now.</p>
        </Block>
        <Block tag="Changes not published" variant={waiting ? "lime" : "white"}>
          <div className="big num">{waiting}</div>
          <p>{waiting ? "Saved, but visitors still see the old version." : "Everything saved is live."}</p>
        </Block>
        <Block tag="New website requests" variant={newRequests.length ? "char" : "white"}>
          <div className="big num">{newRequests.length}</div>
          <p>
            <Link href="/team/inquiries/?stage=New%20Inquiry">Open in People asking</Link>
          </p>
        </Block>
        <Block tag="Drafts">
          <div className="big num">
            {w.packages.filter((p) => ["Draft", "Scheduled"].includes(status(p))).length}
          </div>
          <p>Not on the website yet.</p>
        </Block>
      </section>

      <div className="filters" aria-label="Trip filters">
        {filters.map((x) => (
          <button
            key={x.label}
            className={filter === x.label ? "on" : ""}
            aria-pressed={filter === x.label}
            onClick={() => setFilter(x.label)}
          >
            {x.label} <b>{w.packages.filter((p) => x.match(status(p))).length}</b>
          </button>
        ))}
      </div>

      <section className="sheet table-wrap ws-wrap">
        <table className="t">
          <thead>
            <tr>
              <th>Trip</th>
              <th>Status</th>
              <th className="r">From</th>
              <th>Shown until</th>
              <th>Last change</th>
              <th className="r">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => {
              const st = status(p),
                c = p.draft,
                problem = publishProblem(c);
              const href = `/team/website/trip/?id=${p.id}`;
              return (
                <tr key={p.id}>
                  <td>
                    <Link className="ws-trip" href={href}>
                      <span className="ws-thumb">
                        <SitePhoto media={mediaById(w, c.imageIds[0])} alt="" />
                      </span>
                      <span>
                        <b>{c.title || "Untitled trip"}</b>
                        <small>
                          {c.destination || "No destination yet"}
                          {c.durationLabel && ` · ${c.durationLabel}`}
                          {c.featured && " · Featured"}
                        </small>
                      </span>
                    </Link>
                  </td>
                  <td>
                    <SiteStatus status={st} />
                  </td>
                  <td className="r num">
                    {c.startingPriceCentavos !== undefined ? money(c.startingPriceCentavos) : "Ask us"}
                  </td>
                  <td>
                    {c.validUntil ? displayDate(c.validUntil, "d MMM yyyy") : <span className="muted">No end date</span>}
                  </td>
                  <td>
                    <b>{ago(p.updatedAt)}</b>
                    {p.publishedAt && (
                      <small>
                        Published {ago(p.publishedAt)}
                        {name(p.publishedBy) && ` by ${name(p.publishedBy)}`}
                      </small>
                    )}
                  </td>
                  <td>
                    <div className="ws-actions">
                      <Link className="btn small" href={href} aria-label={`Edit ${c.title}`}>
                        Edit
                      </Link>
                      {(st === "Draft" || st === "Changes not published") && (
                        <button
                          className="btn small lime"
                          disabled={!!problem}
                          title={problem}
                          aria-label={`Publish ${c.title}`}
                          onClick={() =>
                            notify(() => s.publishSitePackage(p.id), `“${c.title}” is on the website`)
                          }
                        >
                          {st === "Draft" ? "Publish" : "Publish changes"}
                        </button>
                      )}
                      {st === "Archived" && (
                        <button
                          className="btn small"
                          onClick={() => notify(() => s.archiveSitePackage(p.id, false), "Restored as a draft")}
                        >
                          Restore
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length && <EmptyState text="No trips here." />}
      </section>

      <SectionEditors />

      <section className="sheet ws-section" aria-labelledby="ws-requests">
        <header className="sheet-h">
          <h2 id="ws-requests">Latest website requests</h2>
          <span className="note">Quote requests sent from the website land in People asking.</span>
          <div className="right">
            <Link className="btn small" href="/team/inquiries/?stage=New%20Inquiry">
              Open People asking
            </Link>
          </div>
        </header>
        <div className="table-wrap">
          <table className="t">
            <thead>
              <tr>
                <th>From</th>
                <th>Asked about</th>
                <th>Travelers</th>
                <th>When</th>
                <th>Received</th>
                <th>Stage</th>
              </tr>
            </thead>
            <tbody>
              {requests.slice(0, 6).map((l) => {
                const c = s.customers.find((x) => x.id === l.customerId);
                return (
                  <tr key={l.id}>
                    <td>
                      <Link href={`/team/customers/view?id=${l.customerId}`}>
                        <b>{c?.name}</b>
                      </Link>
                      <small>{l.websiteRef}</small>
                    </td>
                    <td>
                      <b>{l.packageTitle ?? l.destination}</b>
                      {l.packageTitle && <small>{l.destination}</small>}
                    </td>
                    <td className="num">{l.paxCount}</td>
                    <td>{l.travelDates || (l.travelMonth && displayDate(`${l.travelMonth}-01`, "MMM yyyy"))}</td>
                    <td>{ago(l.createdAt)}</td>
                    <td>{l.stage}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!requests.length && <EmptyState text="No website requests yet." />}
        </div>
      </section>
    </>
  );
}
