import type { StateCreator } from "zustand";
import type {
  DemoData,
  Lead,
  LeadStage,
  Quotation,
  Traveler,
  BookingService,
  Payment,
  PayslipRecord,
  VisaCase,
  Customer,
  Booking,
  CommissionBracket,
  PricingRules,
  SiteMedia,
  SitePackage,
  SitePackageContent,
  SitePages,
  SiteService,
  WebsiteInquiryInput,
} from "@/domain/types";
import { serviceKeys } from "@/domain/types";
import { publicPackage, publishProblem, today } from "@/domain/website";
import { markupFloor, needsOwnerOk, suggestedMarkup } from "@/domain/pricing";
import { buildSeed, checklistItems } from "@/seed";
import { quoteTotals, insuranceLine, packagePatch } from "@/domain/quote";
import { bookingFinancials } from "@/domain/payments";
import { addDays, format, isMatch } from "date-fns";
import { persistGate } from "./persist-gate";
const isOwner = (s: DemoData) =>
  s.agents.find((a) => a.id === s.currentAgentId)?.role === "Owner";
function ownerOnly(s: DemoData, what: string) {
  if (!isOwner(s)) throw new Error(`Only the owner can ${what}.`);
}
const ownerOkPending = (s: DemoData, q: Quotation) =>
  needsOwnerOk(
    q,
    s.customers.find((c) => c.id === q.customerId),
    s.pricing,
  );
const date = (offset = 0) => format(addDays(new Date(), offset), "yyyy-MM-dd");
export type Actions = {
  hydrated: boolean;
  setHydrated: () => void;
  resetDemo: () => void;
  createLead: (
    customer: Customer | Omit<Customer, "id" | "createdAt">,
    data: Pick<
      Lead,
      "destination" | "travelMonth" | "paxCount" | "assignedAgentId"
    >,
  ) => string;
  updateLeadStage: (id: string, stage: LeadStage) => void;
  addLeadNote: (id: string, note: string) => void;
  createQuotation: (leadId: string) => string;
  updateQuotation: (id: string, patch: Partial<Quotation>) => void;
  markQuotationSent: (id: string) => void;
  acceptQuotation: (id: string) => string;
  addTraveler: (bookingId: string, traveler: Omit<Traveler, "id">) => void;
  updateTraveler: (
    bookingId: string,
    id: string,
    patch: Partial<Traveler>,
  ) => void;
  updateServiceStatus: (
    bookingId: string,
    id: string,
    status: BookingService["status"],
    ref?: string,
    deadline?: string,
  ) => void;
  updateBooking: (
    id: string,
    patch: Partial<Pick<Booking, "status" | "assignedAgentId">>,
  ) => void;
  addBookingNote: (id: string, note: string) => void;
  recordPayment: (
    bookingId: string,
    amount: number,
    method: Payment["method"],
    note: string,
  ) => void;
  createVisaCase: (bookingId: string, travelerId: string) => string;
  toggleVisaChecklist: (id: string, index: number) => void;
  updateVisaStage: (id: string, stage: VisaCase["stage"]) => void;
  updateVisaDates: (
    id: string,
    submittedAt: string,
    expectedDecision: string,
  ) => void;
  addVisaNote: (id: string, note: string) => void;
  updateSettings: (settings: DemoData["settings"]) => void;
  setCurrentAgent: (id: string) => void;
  /** Client approves on their link and pays the deposit (simulated). */
  approveOnline: (
    quoteId: string,
    method: Payment["method"],
  ) => { bookingId: string; receiptNo: string };
  updatePay: (agentId: string, monthlyBaseCentavos: number) => void;
  updatePricing: (rules: PricingRules) => void;
  setCustomerMarkup: (customerId: string, centavos: number | undefined) => void;
  decideMarkup: (quoteId: string, approve: boolean) => void;
  updateBrackets: (brackets: CommissionBracket[]) => void;
  setBookingCommission: (
    bookingId: string,
    centavos: number | undefined,
  ) => void;
  decideCashAdvance: (id: string, approve: boolean) => void;
  addCashAdvance: (
    agentId: string,
    amountCentavos: number,
    note: string,
  ) => void;
  approvePayday: (period: string, slips: PayslipRecord[]) => void;
  /* Website CMS. Owner and Staff can both edit and publish. */
  /** Saves a draft only; the website keeps showing the published version. */
  saveSitePackageDraft: (
    id: string | undefined,
    content: SitePackageContent,
  ) => string;
  publishSitePackage: (id: string) => void;
  unpublishSitePackage: (id: string) => void;
  /** Puts the draft back to what the website shows. */
  revertSitePackageDraft: (id: string) => void;
  /** Archiving also takes the package off the website. */
  archiveSitePackage: (id: string, archived: boolean) => void;
  saveSiteServicesDraft: (services: SiteService[]) => void;
  saveSitePagesDraft: (pages: SitePages) => void;
  publishSiteSection: (section: "services" | "pages") => void;
  revertSiteSection: (section: "services" | "pages") => void;
  addSiteMedia: (media: Omit<SiteMedia, "id">) => string;
  /** Public website form → new customer + inquiry. Safe to call twice. */
  submitWebsiteInquiry: (input: WebsiteInquiryInput) => {
    leadId: string;
    ref: string;
  };
};
export type TravelStore = DemoData & Actions;
const clone = <T>(v: T): T => structuredClone(v);
/** Trimmed text, cut to a maximum length. */
const text = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";
const list = (v: string[], max = 20) =>
  v.map((x) => text(x, 200)).filter(Boolean).slice(0, max);
/** Next id like sp9 / upload3, safe even if records were removed. */
const nextId = (prefix: string, items: { id: string }[]) =>
  `${prefix}${
    Math.max(
      0,
      ...items.map((x) =>
        x.id.startsWith(prefix) ? Number(x.id.slice(prefix.length)) || 0 : 0,
      ),
    ) + 1
  }`;
function cleanPackage(c: SitePackageContent): SitePackageContent {
  const title = text(c.title, 80);
  if (!title) throw new Error("Give the package a title.");
  for (const d of [c.validFrom, c.validUntil])
    if (d && !isMatch(d, "yyyy-MM-dd")) throw new Error("Check the dates.");
  if (
    c.startingPriceCentavos !== undefined &&
    (!Number.isSafeInteger(c.startingPriceCentavos) ||
      c.startingPriceCentavos < 0)
  )
    throw new Error("Enter a starting price of ₱0 or more.");
  return {
    ...c,
    title,
    destination: text(c.destination, 80),
    durationLabel: text(c.durationLabel, 20),
    summary: text(c.summary, 400),
    region: c.region === "International" ? "International" : "Domestic",
    imageIds: c.imageIds.slice(0, 8),
    highlights: list(c.highlights, 8),
    itinerary: list(c.itinerary, 21),
    inclusions: list(c.inclusions),
    exclusions: list(c.exclusions),
    validFrom: c.validFrom || undefined,
    validUntil: c.validUntil || undefined,
    featured: !!c.featured,
    order: Number.isFinite(c.order) ? c.order : 999,
    operationalPackageId: c.operationalPackageId || undefined,
  };
}
function sitePackage(s: DemoData, id: string) {
  const p = s.website.packages.find((x) => x.id === id);
  if (!p) throw new Error("Package not found.");
  return p;
}
function setPackage(
  set: (fn: (s: TravelStore) => Partial<TravelStore>) => void,
  id: string,
  fn: (p: SitePackage) => SitePackage,
) {
  set((s) => ({
    website: {
      ...s.website,
      packages: s.website.packages.map((p) => (p.id === id ? fn(p) : p)),
    },
  }));
}
export const createActions: StateCreator<TravelStore, [], [], Actions> = (
  set,
  get,
) => ({
  hydrated: false,
  setHydrated: () => set({ hydrated: true }),
  resetDemo: () => set({ ...buildSeed(), hydrated: true }),
  createLead: (customer, data) => {
    if (
      !data.destination.trim() ||
      !Number.isInteger(data.paxCount) ||
      data.paxCount < 1
    )
      throw new Error("Destination and positive traveler count required.");
    const id = `l${get().leads.length + 1}`;
    const c =
      "id" in customer
        ? customer
        : {
            ...customer,
            id: `c${get().customers.length + 1}`,
            createdAt: date(),
          };
    set((s) => ({
      customers: s.customers.some((x) => x.id === c.id)
        ? s.customers
        : [...s.customers, c],
      leads: [
        ...s.leads,
        {
          ...data,
          id,
          customerId: c.id,
          stage: "New Inquiry",
          createdAt: date(),
          lastContactAt: date(),
          notes: [],
        },
      ],
    }));
    return id;
  },
  updateLeadStage: (id, stage) =>
    set((s) => ({
      leads: s.leads.map((l) =>
        l.id === id ? { ...l, stage, lastContactAt: date() } : l,
      ),
    })),
  addLeadNote: (id, note) => {
    if (!note.trim()) return;
    set((s) => ({
      leads: s.leads.map((l) =>
        l.id === id
          ? { ...l, notes: [...l.notes, note], lastContactAt: date() }
          : l,
      ),
    }));
  },
  createQuotation: (leadId) => {
    const l = get().leads.find((x) => x.id === leadId);
    if (!l) throw new Error("Select an inquiry first.");
    const id = `q${get().quotations.length + 1}`;
    const q: Quotation = {
      id,
      ref: `HTT-Q-2026-${String(142 + get().quotations.length).padStart(4, "0")}`,
      leadId,
      customerId: l.customerId,
      departDate: date(45),
      returnDate: date(50),
      paxCount: l.paxCount,
      lines: [
        {
          id: `${id}-air`,
          category: "Airfare",
          description: "Round-trip economy airfare",
          supplierName: "Airline",
          costCentavos: 0,
          basis: "per_pax",
        },
        insuranceLine(`${id}-ins`),
      ],
      markupPerPaxCentavos: suggestedMarkup(
        get().customers.find((c) => c.id === l.customerId),
        get().pricing,
      ),
      assignedAgentId: l.assignedAgentId,
      discountCentavos: 0,
      validUntil: date(7),
      status: "Draft",
      version: 1,
      createdAt: date(),
      itineraryDays: [],
    };
    // Website inquiry about a package linked to one of ours: start from it.
    const pkg = get().packages.find((p) => p.id === l.operationalPackageId);
    if (pkg) Object.assign(q, packagePatch(q, pkg));
    set((s) => ({ quotations: [...s.quotations, q] }));
    return id;
  },
  updateQuotation: (id, patch) => {
    const q = get().quotations.find((x) => x.id === id);
    if (!q || q.status === "Accepted")
      throw new Error("Accepted quotations are read-only.");
    const next = {
      ...q,
      ...patch,
      ...("markupPerPaxCentavos" in patch && { markupPct: undefined }),
      id: q.id,
      status: q.status,
      version: q.version + 1,
      editHistory: [
        ...(q.editHistory ?? []),
        {
          version: q.version + 1,
          at: new Date().toISOString(),
          summary: `Updated ${Object.keys(patch).join(", ")}`,
        },
      ].slice(-20),
    };
    if (
      ![next.departDate, next.returnDate, next.validUntil].every((value) =>
        isMatch(value, "yyyy-MM-dd"),
      ) ||
      !Number.isInteger(next.paxCount) ||
      next.paxCount < 1 ||
      next.paxCount > 100 ||
      (next.markupPerPaxCentavos !== undefined &&
        (!Number.isSafeInteger(next.markupPerPaxCentavos) ||
          next.markupPerPaxCentavos < 0)) ||
      (next.markupPct !== undefined &&
        (!Number.isFinite(next.markupPct) || next.markupPct < 0)) ||
      (next.flightScreenshots?.length ?? 0) > 4 ||
      !Number.isSafeInteger(next.discountCentavos) ||
      next.discountCentavos < 0 ||
      next.lines.some(
        (l) => !Number.isSafeInteger(l.costCentavos) || l.costCentavos < 0,
      ) ||
      quoteTotals(next).selling < 0 ||
      next.returnDate < next.departDate
    )
      throw new Error("Check dates, travelers, markup and amounts.");
    // Markup below the owner's minimum: staff must ask, the owner's own
    // change counts as approved.
    if (
      "markupPerPaxCentavos" in patch &&
      next.markupPerPaxCentavos !== undefined
    ) {
      const s = get(),
        customer = s.customers.find((c) => c.id === q.customerId),
        amount = next.markupPerPaxCentavos;
      if (amount >= markupFloor(customer, s.pricing))
        next.markupApproval = undefined;
      else if (isOwner(s))
        next.markupApproval = {
          status: "Approved",
          amountCentavos: amount,
          requestedBy: s.currentAgentId,
          at: new Date().toISOString(),
        };
      else if (!(
        q.markupApproval?.status === "Approved" &&
        q.markupApproval.amountCentavos === amount
      ))
        next.markupApproval = {
          status: "Waiting",
          amountCentavos: amount,
          requestedBy: s.currentAgentId,
          at: new Date().toISOString(),
        };
    }
    set((s) => ({
      quotations: s.quotations.map((x) => (x.id === id ? next : x)),
    }));
  },
  markQuotationSent: (id) => {
    const q = get().quotations.find((x) => x.id === id);
    if (!q || q.status === "Accepted" || quoteTotals(q).selling <= 0)
      throw new Error("Add a priced line before sending.");
    if (ownerOkPending(get(), q))
      throw new Error(
        "The markup is below the minimum. Wait for the owner's OK.",
      );
    set((s) => ({
      quotations: s.quotations.map((x) =>
        x.id === id ? { ...x, status: "Sent" } : x,
      ),
      leads: s.leads.map((l) =>
        l.id === q.leadId ? { ...l, stage: "Quoted" } : l,
      ),
    }));
  },
  acceptQuotation: (id) => {
    const existing = get().bookings.find((b) => b.quotationId === id);
    if (existing) return existing.id;
    const pending = get().quotations.find((x) => x.id === id);
    if (pending && ownerOkPending(get(), pending))
      throw new Error(
        "The markup is below the minimum. Wait for the owner's OK.",
      );
    const q = get().quotations.find((x) => x.id === id);
    if (
      !q ||
      !["Draft", "Sent"].includes(q.status) ||
      quoteTotals(q).selling <= 0
    )
      throw new Error("Only priced active quotations can be accepted.");
    const snapshot = clone({ ...q, status: "Accepted" as const });
    const bid = `b${get().bookings.length + 1}`,
      total = quoteTotals(q).selling,
      deposit = Math.round(total * 0.3);
    const b: Booking = {
      id: bid,
      ref: `HTT-B-2026-${String(81 + get().bookings.length).padStart(4, "0")}`,
      quotationId: id,
      quotationSnapshot: snapshot,
      customerId: q.customerId,
      travelers: Array.from({ length: q.paxCount }, (_, i) => ({
        id: `${bid}-t${i + 1}`,
        fullName: `Traveler ${i + 1}`,
        birthDate: "",
        passportExpiry: "",
        visaRequired: q.packageId === "pkg1" || q.packageId === "pkg2",
      })),
      services: q.lines.map((l, i) => ({
        id: `${bid}-s${i}`,
        category: l.category,
        description: l.description,
        supplierName: l.supplierName,
        status: "Requested",
      })),
      status: "Pending Confirmation",
      assignedAgentId:
        q.assignedAgentId ??
        get().leads.find((l) => l.id === q.leadId)!.assignedAgentId,
      notes: [
        "Quotation accepted in demo. Services requested; no real booking made.",
      ],
      createdAt: date(),
    };
    const balanceDate = format(
      addDays(new Date(q.departDate + "T12:00:00"), -30),
      "yyyy-MM-dd",
    );
    set((s) => ({
      quotations: s.quotations.map((x) => (x.id === id ? snapshot : x)),
      leads: s.leads.map((l) =>
        l.id === q.leadId ? { ...l, stage: "Won" } : l,
      ),
      bookings: [...s.bookings, b],
      installments: [
        ...s.installments,
        {
          id: `${bid}-deposit`,
          bookingId: bid,
          label: "30% deposit",
          dueDate: date(3),
          amountCentavos: deposit,
        },
        {
          id: `${bid}-balance`,
          bookingId: bid,
          label: "Final balance",
          dueDate: balanceDate,
          amountCentavos: total - deposit,
        },
      ],
    }));
    return bid;
  },
  addTraveler: (bookingId, t) => {
    if (!t.fullName.trim()) throw new Error("Traveler name required.");
    set((s) => ({
      bookings: s.bookings.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              travelers: [
                ...b.travelers,
                { ...t, id: `${b.id}-t${b.travelers.length + 1}` },
              ],
            }
          : b,
      ),
    }));
  },
  updateTraveler: (bookingId, id, patch) =>
    set((s) => ({
      bookings: s.bookings.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              travelers: b.travelers.map((t) =>
                t.id === id ? { ...t, ...patch, id: t.id } : t,
              ),
            }
          : b,
      ),
    })),
  updateServiceStatus: (bookingId, id, status, ref, deadline) => {
    if (status === "Issued" && !ref?.trim())
      throw new Error("Enter a simulated ticket / confirmation number first.");
    set((s) => ({
      bookings: s.bookings.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              services: b.services.map((x) =>
                x.id === id ? { ...x, status, supplierRef: ref, deadline } : x,
              ),
              notes: [
                ...b.notes,
                `${date()}: Service ${status.toLowerCase()} — recorded manually (simulated).`,
              ],
            }
          : b,
      ),
    }));
  },
  updateBooking: (id, patch) =>
    set((s) => ({
      bookings: s.bookings.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    })),
  addBookingNote: (id, note) => {
    if (!note.trim()) return;
    set((s) => ({
      bookings: s.bookings.map((b) =>
        b.id === id ? { ...b, notes: [...b.notes, `${date()}: ${note}`] } : b,
      ),
    }));
  },
  recordPayment: (bookingId, amountCentavos, method, note) => {
    const s = get(),
      b = s.bookings.find((b) => b.id === bookingId);
    if (!b) throw new Error("Booking not found.");
    const f = bookingFinancials(b, s.payments, s.installments);
    if (
      b.status === "Cancelled" ||
      !Number.isSafeInteger(amountCentavos) ||
      amountCentavos <= 0 ||
      amountCentavos > f.balance
    )
      throw new Error("Enter a positive amount no greater than the balance.");
    set((s) => ({
      payments: [
        ...s.payments,
        {
          id: `pay${s.payments.length + 1}`,
          bookingId,
          amountCentavos,
          method,
          receivedAt: date(),
          receiptNo: `DEMO-P-${101 + s.payments.length}`,
          note,
        },
      ],
      bookings: s.bookings.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              notes: [
                ...b.notes,
                `${date()}: Simulated payment recorded manually.`,
              ],
            }
          : b,
      ),
    }));
  },
  createVisaCase: (bookingId, travelerId) => {
    const existing = get().visas.find(
      (v) => v.bookingId === bookingId && v.travelerId === travelerId,
    );
    if (existing) return existing.id;
    const b = get().bookings.find((b) => b.id === bookingId);
    if (!b?.travelers.some((t) => t.id === travelerId))
      throw new Error("Traveler not found.");
    const id = `v${get().visas.length + 1}`;
    set((s) => ({
      visas: [
        ...s.visas,
        {
          id,
          bookingId,
          travelerId,
          country:
            s.packages.find((p) => p.id === b.quotationSnapshot.packageId)
              ?.destination ?? "Japan",
          type: "Tourist · agency-lodged",
          stage: "Collecting Requirements",
          checklist: checklistItems.map((item) => ({ item, done: false })),
          assignedAgentId: "a5",
          notes: ["Demo case created. No application submitted."],
        },
      ],
    }));
    return id;
  },
  toggleVisaChecklist: (id, index) =>
    set((s) => ({
      visas: s.visas.map((v) =>
        v.id === id
          ? {
              ...v,
              checklist: v.checklist.map((c, i) =>
                i === index ? { ...c, done: !c.done } : c,
              ),
            }
          : v,
      ),
    })),
  updateVisaStage: (id, stage) =>
    set((s) => ({
      visas: s.visas.map((v) => (v.id === id ? { ...v, stage } : v)),
    })),
  updateVisaDates: (id, submittedAt, expectedDecision) =>
    set((s) => ({
      visas: s.visas.map((v) =>
        v.id === id ? { ...v, submittedAt, expectedDecision } : v,
      ),
    })),
  addVisaNote: (id, note) => {
    if (!note.trim()) return;
    set((s) => ({
      visas: s.visas.map((v) =>
        v.id === id ? { ...v, notes: [...v.notes, note] } : v,
      ),
    }));
  },
  setCurrentAgent: (id) => {
    if (!get().agents.some((a) => a.id === id))
      throw new Error("Choose a staff member.");
    set({ currentAgentId: id });
  },
  approveOnline: (quoteId, method) => {
    const q = get().quotations.find((x) => x.id === quoteId);
    if (!q) throw new Error("This quotation link is not valid.");
    if (q.status !== "Draft" && q.status !== "Sent")
      throw new Error("This quotation can no longer be approved.");
    if (q.validUntil < date())
      throw new Error("This quotation has expired. Ask us for a new one.");
    if (ownerOkPending(get(), q))
      throw new Error(
        "This quotation is still being prepared. Please contact us.",
      );
    // Save booking, payment and approval together as one change.
    persistGate.paused = true;
    const before = get();
    let bookingId: string;
    try {
      bookingId = get().acceptQuotation(quoteId);
      const deposit = get().installments.find(
        (i) => i.bookingId === bookingId && i.label === "30% deposit",
      )!;
      get().recordPayment(
        bookingId,
        deposit.amountCentavos,
        method,
        `Deposit paid online by the client via ${method} (simulated).`,
      );
      const at = new Date().toISOString();
      set((s) => ({
        quotations: s.quotations.map((x) =>
          x.id === quoteId ? { ...x, clientApprovedAt: at } : x,
        ),
        bookings: s.bookings.map((b) =>
          b.id === bookingId
            ? {
                ...b,
                quotationSnapshot: {
                  ...b.quotationSnapshot,
                  clientApprovedAt: at,
                },
                // Deposit is in: hold the fare and give Ticketing a deadline.
                services: b.services.map((x) =>
                  x.category === "Airfare" && x.status === "Requested"
                    ? {
                        ...x,
                        status: "On Hold" as const,
                        deadline: `${date(1)}T17:00:00`,
                      }
                    : x,
                ),
                notes: [
                  ...b.notes,
                  `${date()}: Client approved the quote online and paid the deposit (simulated).`,
                ],
              }
            : b,
        ),
      }));
    } catch (e) {
      set(before, true); // undo the half-finished booking
      throw e;
    } finally {
      persistGate.paused = false;
    }
    // One write with the final state.
    set((s) => ({ ...s }));
    return {
      bookingId,
      receiptNo: get().payments[get().payments.length - 1].receiptNo,
    };
  },
  updatePay: (agentId, monthlyBaseCentavos) => {
    ownerOnly(get(), "change pay");
    if (!Number.isSafeInteger(monthlyBaseCentavos) || monthlyBaseCentavos < 0)
      throw new Error("Enter a base pay of ₱0 or more.");
    set((s) => ({
      agents: s.agents.map((a) =>
        a.id === agentId ? { ...a, monthlyBaseCentavos } : a,
      ),
    }));
  },
  addCashAdvance: (agentId, amountCentavos, note) => {
    const s = get(),
      owner = isOwner(s);
    if (!owner && agentId !== s.currentAgentId)
      throw new Error("You can only ask for your own cash advance.");
    if (!Number.isSafeInteger(amountCentavos) || amountCentavos <= 0)
      throw new Error("Enter an amount above ₱0.");
    set((s) => ({
      cashAdvances: [
        ...s.cashAdvances,
        {
          id: `adv${s.cashAdvances.length + 1}-${Date.now()}`,
          agentId,
          amountCentavos,
          date: date(),
          note: note.trim() || "Cash advance",
          status: owner ? "Approved" : "Requested",
        },
      ],
    }));
  },
  decideCashAdvance: (id, approve) => {
    ownerOnly(get(), "approve cash advances");
    set((s) => ({
      cashAdvances: approve
        ? s.cashAdvances.map((a) =>
            a.id === id
              ? { ...a, status: "Approved" as const, date: date() }
              : a,
          )
        : s.cashAdvances.filter((a) => a.id !== id),
    }));
  },
  updatePricing: (rules) => {
    ownerOnly(get(), "set prices");
    const ok = (n: number) => Number.isSafeInteger(n) && n >= 0;
    if (
      !ok(rules.defaultMarkupPerPaxCentavos) ||
      !ok(rules.minMarkupPerPaxCentavos)
    )
      throw new Error("Enter amounts of ₱0 or more.");
    if (rules.minMarkupPerPaxCentavos > rules.defaultMarkupPerPaxCentavos)
      throw new Error("The minimum can't be higher than the default markup.");
    set({ pricing: rules });
  },
  setCustomerMarkup: (customerId, centavos) => {
    ownerOnly(get(), "set customer prices");
    if (
      centavos !== undefined &&
      (!Number.isSafeInteger(centavos) || centavos < 0)
    )
      throw new Error("Enter an amount of ₱0 or more.");
    set((s) => ({
      customers: s.customers.map((c) =>
        c.id === customerId ? { ...c, markupPerPaxCentavos: centavos } : c,
      ),
    }));
  },
  decideMarkup: (quoteId, approve) => {
    const s = get();
    ownerOnly(s, "approve markups");
    const q = s.quotations.find((x) => x.id === quoteId);
    if (!q?.markupApproval || q.status === "Accepted")
      throw new Error("Nothing to approve on this quote.");
    const customer = s.customers.find((c) => c.id === q.customerId);
    set((s) => ({
      quotations: s.quotations.map((x) =>
        x.id === quoteId
          ? {
              ...x,
              // Declined: back to the lowest markup allowed without asking.
              ...(!approve && {
                markupPerPaxCentavos: markupFloor(customer, s.pricing),
                markupPct: undefined,
              }),
              markupApproval: {
                ...q.markupApproval!,
                status: approve ? ("Approved" as const) : ("Declined" as const),
                at: new Date().toISOString(),
              },
            }
          : x,
      ),
    }));
  },
  updateBrackets: (brackets) => {
    ownerOnly(get(), "set commission");
    const limits = brackets.map((b) => b.upToCentavos);
    if (
      !brackets.length ||
      brackets.some(
        (b) =>
          !Number.isSafeInteger(b.commissionCentavos) ||
          b.commissionCentavos < 0 ||
          (b.upToCentavos !== null &&
            (!Number.isSafeInteger(b.upToCentavos) || b.upToCentavos <= 0)),
      ) ||
      limits.filter((x) => x === null).length !== 1 ||
      new Set(limits).size !== limits.length
    )
      throw new Error(
        "Each price limit must be different and above ₱0, with one bracket for everything above.",
      );
    set({ commissionBrackets: brackets });
  },
  setBookingCommission: (bookingId, centavos) => {
    ownerOnly(get(), "change commission");
    if (
      centavos !== undefined &&
      (!Number.isSafeInteger(centavos) || centavos < 0)
    )
      throw new Error("Enter an amount of ₱0 or more.");
    set((s) => ({
      bookings: s.bookings.map((b) =>
        b.id === bookingId ? { ...b, commissionCentavos: centavos } : b,
      ),
    }));
  },
  approvePayday: (period, slips) => {
    const s = get();
    ownerOnly(s, "approve payday");
    if (s.paydays.some((p) => p.period === period)) return;
    set({
      paydays: [
        ...s.paydays,
        {
          period,
          approvedAt: new Date().toISOString(),
          approvedBy: s.currentAgentId,
          slips,
        },
      ],
    });
  },
  saveSitePackageDraft: (id, content) => {
    const c = cleanPackage(content);
    const now = new Date().toISOString();
    if (id) {
      if (!get().website.packages.some((p) => p.id === id))
        throw new Error("Package not found.");
      set((s) => ({
        website: {
          ...s.website,
          packages: s.website.packages.map((p) =>
            p.id === id ? { ...p, draft: c, updatedAt: now } : p,
          ),
        },
      }));
      return id;
    }
    const next = nextId("sp", get().website.packages);
    const order =
      Math.max(0, ...get().website.packages.map((p) => p.draft.order)) + 1;
    set((s) => ({
      website: {
        ...s.website,
        packages: [
          ...s.website.packages,
          { id: next, draft: { ...c, order }, updatedAt: now },
        ],
      },
    }));
    return next;
  },
  publishSitePackage: (id) => {
    const s = get(),
      p = sitePackage(s, id);
    if (p.archived) throw new Error("Restore the package before publishing.");
    const problem = publishProblem(p.draft);
    if (problem) throw new Error(problem);
    setPackage(set, id, (x) => ({
      ...x,
      published: structuredClone(x.draft),
      publishedAt: new Date().toISOString(),
      publishedBy: s.currentAgentId,
    }));
  },
  unpublishSitePackage: (id) => {
    sitePackage(get(), id);
    setPackage(set, id, (x) => ({
      ...x,
      published: undefined,
      publishedAt: undefined,
      publishedBy: undefined,
    }));
  },
  revertSitePackageDraft: (id) => {
    const p = sitePackage(get(), id);
    if (!p.published) throw new Error("Nothing published to go back to.");
    setPackage(set, id, (x) => ({
      ...x,
      draft: structuredClone(x.published!),
      updatedAt: new Date().toISOString(),
    }));
  },
  archiveSitePackage: (id, archived) => {
    sitePackage(get(), id);
    setPackage(set, id, (x) => ({
      ...x,
      archived: archived || undefined,
      ...(archived && {
        published: undefined,
        publishedAt: undefined,
        publishedBy: undefined,
      }),
    }));
  },
  saveSiteServicesDraft: (services) => {
    const keys = services.map((x) => x.key);
    if (
      new Set(keys).size !== keys.length ||
      keys.some((k) => !serviceKeys.includes(k)) ||
      services.some((x) => !x.title.trim() || !x.summary.trim())
    )
      throw new Error("Each service needs a title and a summary.");
    const draft = services.map((x) => ({
      ...x,
      title: text(x.title, 80),
      summary: text(x.summary, 200),
      body: text(x.body, 1200),
      ctaLabel: text(x.ctaLabel, 40) || "Request a quote",
    }));
    set((s) => ({
      website: {
        ...s.website,
        services: {
          ...s.website.services,
          draft,
          updatedAt: new Date().toISOString(),
        },
      },
    }));
  },
  saveSitePagesDraft: (pages) => {
    if (!pages.home.headline.trim() || !pages.contact.email.trim())
      throw new Error("The homepage headline and contact email are required.");
    if (!/^https?:\/\//.test(pages.contact.facebookUrl || "https://"))
      throw new Error("Facebook link must start with https://");
    set((s) => ({
      website: {
        ...s.website,
        pages: {
          ...s.website.pages,
          draft: structuredClone(pages),
          updatedAt: new Date().toISOString(),
        },
      },
    }));
  },
  publishSiteSection: (section) =>
    set((s) => ({
      website: {
        ...s.website,
        [section]: {
          ...s.website[section],
          published: structuredClone(s.website[section].draft),
          publishedAt: new Date().toISOString(),
          publishedBy: s.currentAgentId,
        },
      },
    })),
  revertSiteSection: (section) =>
    set((s) => {
      const v = s.website[section];
      if (!v.published) return {};
      return {
        website: {
          ...s.website,
          [section]: {
            ...v,
            draft: structuredClone(v.published),
            updatedAt: new Date().toISOString(),
          },
        },
      };
    }),
  addSiteMedia: (media) => {
    if (!media.alt.trim())
      throw new Error("Describe the image for visitors who can't see it.");
    if (media.src.startsWith("data:") && media.src.length > 400_000)
      throw new Error(
        "That image is too large for the demo's browser storage. Try a smaller one.",
      );
    if (!media.src.startsWith("data:image/") && !media.src.startsWith("/"))
      throw new Error("Unsupported image.");
    const id = nextId("upload", get().website.media);
    set((s) => ({
      website: {
        ...s.website,
        media: [
          ...s.website.media,
          { ...media, id, alt: text(media.alt, 160), uploaded: true },
        ],
      },
    }));
    return id;
  },
  submitWebsiteInquiry: (input) => {
    const s = get();
    const sid = text(input.submissionId, 80);
    if (!sid) throw new Error("Something went wrong. Please try again.");
    const dup = s.leads.find((l) => l.submissionId === sid);
    if (dup) return { leadId: dup.id, ref: dup.websiteRef ?? dup.id };
    const name = text(input.name, 80),
      email = text(input.email, 120).toLowerCase(),
      phone = text(input.phone, 30),
      message = text(input.message ?? "", 1500),
      travelDates = text(input.travelDates ?? "", 80);
    const pkg = input.sitePackageId
      ? publicPackage(s.website, input.sitePackageId)
      : undefined;
    if (input.sitePackageId && !pkg)
      throw new Error(
        "This package is no longer offered. Send us a general request instead.",
      );
    const destination = text(input.destination ?? "", 120) || pkg?.destination;
    const problem =
      name.length < 2
        ? "Please enter your name."
        : !email && !phone
          ? "Please enter an email or mobile number so we can reply."
          : email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
            ? "Please check your email address."
            : phone && phone.replace(/\D/g, "").length < 7
              ? "Please check your mobile number."
              : !destination
                ? "Tell us where you'd like to go."
                : !Number.isInteger(input.travelers) ||
                    input.travelers < 1 ||
                    input.travelers > 100
                  ? "Number of travelers must be between 1 and 100."
                  : !input.travelMonth ||
                      !isMatch(input.travelMonth, "yyyy-MM") ||
                      input.travelMonth < today().slice(0, 7)
                    ? "Choose the month you'd like to travel."
                    : input.service && !serviceKeys.includes(input.service)
                      ? "Choose a service."
                      : undefined;
    if (problem) throw new Error(problem);
    // Always a new customer: people are never merged by name. Staff see
    // possible matches (same email or phone) and decide.
    const customerId = `c${s.customers.length + 1}`,
      leadId = `l${s.leads.length + 1}`,
      year = new Date().getFullYear(),
      refNo =
        Math.max(
          0,
          ...s.leads.map((l) => Number(l.websiteRef?.split("-")[2]) || 0),
        ) + 1,
      ref = `WEB-${year}-${String(refNo).padStart(4, "0")}`;
    // The staff member with the fewest open inquiries picks it up.
    const open = (id: string) =>
      s.leads.filter(
        (l) => l.assignedAgentId === id && !["Won", "Lost"].includes(l.stage),
      ).length;
    const staff = s.agents.filter((a) => a.role === "Staff");
    const assignee =
      [...staff].sort((a, b) => open(a.id) - open(b.id))[0]?.id ??
      s.agents[0].id;
    set((x) => ({
      customers: [
        ...x.customers,
        {
          id: customerId,
          name,
          email,
          phone,
          city: "",
          source: "Website",
          createdAt: date(),
        },
      ],
      leads: [
        ...x.leads,
        {
          id: leadId,
          customerId,
          destination: destination!,
          travelMonth: input.travelMonth!,
          paxCount: input.travelers,
          stage: "New Inquiry",
          assignedAgentId: assignee,
          notes: [],
          createdAt: date(),
          lastContactAt: date(),
          source: "Website",
          service: input.service ?? (pkg ? "tours" : undefined),
          sitePackageId: pkg?.id,
          packageTitle: pkg?.title,
          operationalPackageId: pkg?.operationalPackageId,
          travelDates: travelDates || undefined,
          message: message || undefined,
          websiteRef: ref,
          submissionId: sid,
        },
      ],
    }));
    return { leadId, ref };
  },
  updateSettings: (settings) => {
    if (!settings.agencyName.trim() || !settings.logoText.trim())
      throw new Error("Agency name and logo text are required.");
    set({ settings });
  },
});
