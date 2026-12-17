import { beforeEach, describe, expect, it } from "vitest";
import { addDays, format } from "date-fns";
import { buildSeed } from "@/seed";
import { useTravelStore } from "@/store";
import { migrateSaved, schemaVersion } from "@/store/migrate";
import { hasInsurance, quoteTotals } from "@/domain/quote";
import {
  packageStatus,
  possibleCustomerMatches,
  publicPackage,
  publicPackages,
  publicPages,
} from "@/domain/website";
import type { DemoData, WebsiteInquiryInput } from "@/domain/types";

const st = () => useTravelStore.getState();
const day = (offset: number) => format(addDays(new Date(), offset), "yyyy-MM-dd");
const nextMonth = format(addDays(new Date(), 35), "yyyy-MM");
const inquiry = (o: Partial<WebsiteInquiryInput> = {}): WebsiteInquiryInput => ({
  submissionId: "form-1",
  name: "Test Visitor",
  email: "visitor@example.com",
  phone: "",
  travelers: 3,
  travelMonth: nextMonth,
  destination: "Cebu",
  ...o,
});

describe("website publishing", () => {
  beforeEach(() => st().resetDemo());

  it("shows only published, current packages to visitors", () => {
    const ids = publicPackages(st().website).map((p) => p.id);
    expect(ids).toContain("sp1");
    expect(ids).not.toContain("sp7"); // draft only
    expect(ids).not.toContain("sp8"); // offer ended
    expect(publicPackage(st().website, "sp7")).toBeUndefined();
    expect(publicPackage(st().website, "sp8")).toBeUndefined();
    expect(packageStatus(st().website.packages.find((p) => p.id === "sp8")!)).toBe(
      "Expired",
    );
  });

  it("saving a draft leaves the public version unchanged until publish", () => {
    const p = st().website.packages.find((x) => x.id === "sp1")!;
    st().saveSitePackageDraft("sp1", { ...p.draft, title: "El Nido (new)" });
    expect(publicPackage(st().website, "sp1")!.title).toBe("El Nido Island Days");
    expect(packageStatus(st().website.packages[0])).toBe("Changes not published");
    st().publishSitePackage("sp1");
    expect(publicPackage(st().website, "sp1")!.title).toBe("El Nido (new)");
    expect(packageStatus(st().website.packages[0])).toBe("Published");
  });

  it("revert puts the draft back to the published version", () => {
    const p = st().website.packages[0];
    st().saveSitePackageDraft(p.id, { ...p.draft, summary: "Changed" });
    st().revertSitePackageDraft(p.id);
    expect(st().website.packages[0].draft.summary).toBe(p.draft.summary);
  });

  it("unpublish and archive remove a package from the catalog and its detail page", () => {
    st().unpublishSitePackage("sp1");
    expect(publicPackage(st().website, "sp1")).toBeUndefined();
    expect(publicPackages(st().website).map((p) => p.id)).not.toContain("sp1");
    st().publishSitePackage("sp1");
    st().archiveSitePackage("sp1", true);
    expect(publicPackage(st().website, "sp1")).toBeUndefined();
    expect(() => st().publishSitePackage("sp1")).toThrow(/Restore/);
  });

  it("blocks publishing an ended offer, and expiry is checked when reading", () => {
    const p = st().website.packages.find((x) => x.id === "sp8")!;
    expect(() => st().publishSitePackage("sp8")).toThrow(/ended/);
    st().saveSitePackageDraft("sp8", { ...p.draft, validUntil: day(10) });
    st().publishSitePackage("sp8");
    expect(publicPackage(st().website, "sp8")).toBeDefined();
    // Ten days later the same published snapshot is no longer shown.
    expect(publicPackage(st().website, "sp8", day(11))).toBeUndefined();
  });

  it("creates new draft packages that stay hidden until published", () => {
    const id = st().saveSitePackageDraft(undefined, {
      ...st().website.packages[0].draft,
      title: "Cebu Whale Sharks",
      destination: "Cebu",
    });
    expect(id).toBe("sp9");
    expect(publicPackage(st().website, id)).toBeUndefined();
    st().publishSitePackage(id);
    expect(publicPackage(st().website, id)!.title).toBe("Cebu Whale Sharks");
  });

  it("pages publish as a section and public pages read the snapshot", () => {
    const pages = structuredClone(st().website.pages.draft);
    pages.home.headline = "New headline";
    st().saveSitePagesDraft(pages);
    expect(publicPages(st().website)!.home.headline).toBe(
      "Your reliable travel partner",
    );
    st().publishSiteSection("pages");
    expect(publicPages(st().website)!.home.headline).toBe("New headline");
  });

  it("public package data has no internal costs or customers", () => {
    const p = publicPackage(st().website, "sp1")!;
    expect(Object.keys(p)).not.toContain("draft");
    expect(JSON.stringify(p)).not.toMatch(/costCentavos|customerId|notes/);
  });

  it("website edits never change existing quotes or bookings", () => {
    const before = JSON.stringify([st().quotations, st().bookings]);
    const p = st().website.packages[0];
    st().saveSitePackageDraft(p.id, { ...p.draft, startingPriceCentavos: 1 });
    st().publishSitePackage(p.id);
    expect(JSON.stringify([st().quotations, st().bookings])).toBe(before);
  });
});

describe("website inquiry → TravelOS", () => {
  beforeEach(() => st().resetDemo());

  it("records a package inquiry with its context", () => {
    const { leadId, ref } = st().submitWebsiteInquiry(
      inquiry({ sitePackageId: "sp1", destination: "", message: "Hi!" }),
    );
    const l = st().leads.find((x) => x.id === leadId)!;
    expect(ref).toBe(`WEB-${new Date().getFullYear()}-0002`);
    expect(l).toMatchObject({
      source: "Website",
      service: "tours",
      sitePackageId: "sp1",
      packageTitle: "El Nido Island Days",
      operationalPackageId: "pkg5",
      destination: "El Nido, Palawan",
      paxCount: 3,
      message: "Hi!",
      stage: "New Inquiry",
    });
    const c = st().customers.find((x) => x.id === l.customerId)!;
    expect(c.source).toBe("Website");
    expect(st().agents.find((a) => a.id === l.assignedAgentId)!.role).toBe("Staff");
  });

  it("keeps the submitted package title after the website changes", () => {
    const { leadId } = st().submitWebsiteInquiry(inquiry({ sitePackageId: "sp1" }));
    const p = st().website.packages[0];
    st().saveSitePackageDraft("sp1", { ...p.draft, title: "Renamed" });
    st().publishSitePackage("sp1");
    expect(st().leads.find((l) => l.id === leadId)!.packageTitle).toBe(
      "El Nido Island Days",
    );
  });

  it("a double click makes one inquiry", () => {
    const a = st().submitWebsiteInquiry(inquiry());
    const count = st().leads.length;
    const b = st().submitWebsiteInquiry(inquiry());
    expect(b).toEqual(a);
    expect(st().leads.length).toBe(count);
  });

  it("validates the form", () => {
    expect(() => st().submitWebsiteInquiry(inquiry({ name: "" }))).toThrow(/name/);
    expect(() =>
      st().submitWebsiteInquiry(inquiry({ email: "", phone: "" })),
    ).toThrow(/email or mobile/);
    expect(() =>
      st().submitWebsiteInquiry(inquiry({ email: "nope" })),
    ).toThrow(/email/);
    expect(() =>
      st().submitWebsiteInquiry(inquiry({ travelers: 0 })),
    ).toThrow(/travelers/);
    expect(() =>
      st().submitWebsiteInquiry(inquiry({ travelMonth: "2020-01" })),
    ).toThrow(/month/);
    expect(() =>
      st().submitWebsiteInquiry(inquiry({ destination: "" })),
    ).toThrow(/where/);
    // Hidden packages can't be inquired about through a stale link.
    expect(() =>
      st().submitWebsiteInquiry(inquiry({ sitePackageId: "sp7" })),
    ).toThrow(/no longer/);
  });

  it("never merges people by name; flags same email or phone for staff", () => {
    const existing = st().customers[0];
    const n = st().customers.length;
    const { leadId } = st().submitWebsiteInquiry(
      inquiry({ name: existing.name, email: "other@example.com" }),
    );
    expect(st().customers.length).toBe(n + 1);
    const l = st().leads.find((x) => x.id === leadId)!;
    expect(possibleCustomerMatches(st(), l.customerId)).toEqual([]);
    const second = st().submitWebsiteInquiry(
      inquiry({ submissionId: "form-2", name: "Someone", email: existing.email }),
    );
    const c2 = st().leads.find((x) => x.id === second.leadId)!.customerId;
    expect(possibleCustomerMatches(st(), c2).map((c) => c.id)).toEqual([
      existing.id,
    ]);
  });

  it("starts the quote from the linked package, keeping insurance", () => {
    const { leadId } = st().submitWebsiteInquiry(inquiry({ sitePackageId: "sp1" }));
    const qid = st().createQuotation(leadId);
    const q = st().quotations.find((x) => x.id === qid)!;
    const pkg = st().packages.find((p) => p.id === "pkg5")!;
    expect(q.packageId).toBe("pkg5");
    expect(q.itineraryDays).toEqual(pkg.itineraryDays);
    expect(q.paxCount).toBe(3);
    expect(hasInsurance(q)).toBe(true);
    expect(quoteTotals(q).netCost).toBeGreaterThan(0);
  });

  it("an inquiry without a linked package starts a custom quote as before", () => {
    const { leadId } = st().submitWebsiteInquiry(inquiry());
    const qid = st().createQuotation(leadId);
    const q = st().quotations.find((x) => x.id === qid)!;
    expect(q.packageId).toBeUndefined();
    expect(q.lines.map((l) => l.category)).toEqual(["Airfare", "Insurance"]);
  });
});

describe("saved data", () => {
  it("version 4 saves keep every record and gain website content", () => {
    const old = buildSeed() as Partial<DemoData>;
    delete old.website;
    old.schemaVersion = 4;
    old.leads = old.leads!.slice(0, 18); // no website inquiry in older saves
    old.customers = [
      ...old.customers!,
      { ...old.customers![0], id: "c99", name: "Saved Before Upgrade" },
    ];
    const saved = migrateSaved(structuredClone(old))!;
    expect(saved.schemaVersion).toBe(schemaVersion);
    expect(schemaVersion).toBe(5);
    for (const k of [
      "customers",
      "leads",
      "quotations",
      "bookings",
      "payments",
      "visas",
      "paydays",
    ] as const)
      expect(saved[k]).toEqual(old[k]);
    expect(saved.website!.packages.length).toBeGreaterThan(0);
  });

  it("older versions still migrate through to version 5", () => {
    const old = buildSeed() as Partial<DemoData>;
    delete old.website;
    old.schemaVersion = 3;
    const saved = migrateSaved(structuredClone(old))!;
    expect(saved.schemaVersion).toBe(5);
    expect(saved.website).toBeDefined();
  });

  it("website content is saved to browser storage and reset restores it", () => {
    st().unpublishSitePackage("sp1");
    const raw = JSON.parse(localStorage.getItem("travelos-demo-v1")!);
    expect(raw.state.website.packages[0].published).toBeUndefined();
    st().resetDemo();
    expect(publicPackage(st().website, "sp1")).toBeDefined();
  });
});
