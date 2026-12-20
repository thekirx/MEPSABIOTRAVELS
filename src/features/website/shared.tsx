/* eslint-disable @next/next/no-img-element */
"use client";
import { StatusChip } from "@/components/blocks";
import type { SitePackageStatus } from "@/domain/website";
import type { SiteMedia } from "@/domain/types";

/* Poster photos have a caption printed across the middle; show the same clean region the public site uses. */
const CROP: Record<string, [number, number, number, number]> = {
  "big-lagoon": [0.3, 0.62, 0.4, 0.3],
  "boracay-paraw": [0.45, 0.6, 0.4, 0.3],
  "chocolate-hills": [0.05, 0.13, 0.333, 0.25],
  "siargao-sugba": [0.3, 0.62, 0.4, 0.3],
};

export function SitePhoto({ media, alt }: { media?: SiteMedia; alt?: string }) {
  if (!media) return null;
  const r = CROP[media.id];
  return (
    <img
      src={media.src}
      alt={alt ?? media.alt}
      loading="lazy"
      className={r ? "region" : undefined}
      style={
        r
          ? ({ "--x": r[0], "--y": r[1], "--w": r[2], "--h": r[3] } as React.CSSProperties)
          : undefined
      }
    />
  );
}

const tones: Record<SitePackageStatus, "ok" | "next" | "wait" | "late" | "dark"> = {
  Published: "ok",
  "Changes not published": "next",
  Draft: "wait",
  Scheduled: "wait",
  Expired: "late",
  Archived: "dark",
};
const labels: Record<SitePackageStatus, string> = {
  Published: "On the website",
  "Changes not published": "Changes not published",
  Draft: "Draft",
  Scheduled: "Scheduled",
  Expired: "Offer ended",
  Archived: "Archived",
};
export function SiteStatus({ status }: { status: SitePackageStatus }) {
  return <StatusChip tone={tones[status]}>{labels[status]}</StatusChip>;
}
export const statusLabel = (s: SitePackageStatus) => labels[s];

/** "Saved 3 min ago"-style label from an ISO time. */
export function ago(iso?: string, now = Date.now()) {
  if (!iso) return "";
  const m = Math.round((now - new Date(iso).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}
