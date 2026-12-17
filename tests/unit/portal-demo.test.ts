import { beforeEach, describe, expect, it } from "vitest";
import { buildSeed } from "@/seed";
import { useTravelStore } from "@/store";
import { migrateSaved } from "@/store/migrate";
import { ownsRecord, permissions } from "@/domain/roles";
import { commissionFor, needsOwnerOk } from "@/domain/pricing";
import { allSales, compareMonths, monthTotals } from "@/domain/revenue";
import {
  monthlyContributions,
  onPayroll,
  payslip,
  periodOf,
  recentPeriods,
  semiMonthlyTax,
} from "@/domain/payroll";
import { quoteTotals } from "@/domain/quote";
import { bookingFinancials } from "@/domain/payments";

describe("roles", () => {
  it("has two accounts: the owner sees money and pay, staff see their own records", () => {
    expect(permissions("Owner")).toEqual({
      isOwner: true,
      canSeeMoney: true,
      canSeeSalary: true,
      canSetPricing: true,
    });
    expect(permissions("Staff").canSeeMoney).toBe(false);
    expect(permissions("Staff").canSetPricing).toBe(false);
    const kat = { id: "a2", role: "Staff" as const };
    expect(ownsRecord(kat, "a2")).toBe(true);
    expect(ownsRecord(kat, "a3")).toBe(false);
    expect(ownsRecord({ id: "a1", role: "Owner" }, "a3")).toBe(true);
    expect(buildSeed().agents.map((a) => a.role)).toEqual([
      "Owner",
      "Staff",
      "Staff",
      "Staff",
      "Staff",
    ]);
  });
});

describe("commission by booking price", () => {
  const brackets = buildSeed().commissionBrackets;
  it("picks the bracket the whole price falls in", () => {
    expect(commissionFor(4999900, brackets)).toBe(50000);
    expect(commissionFor(5000000, brackets)).toBe(150000);
    expect(commissionFor(29999900, brackets)).toBe(300000);
    expect(commissionFor(90000000, brackets)).toBe(500000);
  });
});

describe("payroll math", () => {
  it("uses 2025 employee contribution rates", () => {
    expect(monthlyContributions(2200000)).toEqual({
      sss: 110000,
      philhealth: 55000,
      pagibig: 20000,
    });
    // SSS salary credit caps at ₱35,000; PhilHealth floor ₱10,000.
    expect(monthlyContributions(8000000).sss).toBe(175000);
    expect(monthlyContributions(800000).philhealth).toBe(25000);
  });
  it("applies the BIR semi-monthly tax table", () => {
    expect(semiMonthlyTax(1041700)).toBe(0);
    expect(semiMonthlyTax(2000000)).toBe(160410);
    expect(semiMonthlyTax(4000000)).toBe(593745);
  });
  it("splits months into 1–15 and 16–end paydays", () => {
    expect(periodOf(new Date(2026, 9, 21))).toMatchObject({
      key: "2026-10-2",
      start: "2026-10-16",
      end: "2026-10-31",
    });
    expect(recentPeriods(new Date(2026, 9, 3), 3).map((p) => p.key)).toEqual([
      "2026-10-1",
      "2026-09-2",
      "2026-09-1",
    ]);
  });
  it("pays bracket commission on bookings closed in the period and deducts approved advances", () => {
    const s = buildSeed(new Date(2026, 9, 21));
    const kat = s.agents.find((a) => a.id === "a2")!;
    const period = periodOf(new Date(2026, 9, 21));
    const slip = payslip(
      kat,
      period,
      s.bookings,
      s.cashAdvances,
      s.commissionBrackets,
    );
    const closed = s.bookings.filter(
      (b) =>
        b.assignedAgentId === "a2" &&
        b.createdAt >= period.start &&
        b.createdAt <= period.end,
    );
    expect(slip.base).toBe(1100000);
    expect(slip.commission).toBe(
      closed.reduce(
        (n, b) =>
          n +
          commissionFor(
            quoteTotals(b.quotationSnapshot).selling,
            s.commissionBrackets,
          ),
        0,
      ),
    );
    expect(slip.advances).toBe(100000);
    expect(slip.net).toBe(slip.gross - slip.deductions);
    // The owner's own amount for one booking replaces the bracket.
    const one = closed[0];
    if (one) {
      const changed = s.bookings.map((b) =>
        b.id === one.id ? { ...b, commissionCentavos: 12300 } : b,
      );
      const again = payslip(kat, period, changed, [], s.commissionBrackets);
      expect(
        again.commissionBookings.find((b) => b.id === one.id),
      ).toMatchObject({ commission: 12300, changedByOwner: true });
    }
    // Luis's requested advance isn't deducted until the owner approves it.
    const luis = s.agents.find((a) => a.id === "a4")!;
    expect(
      payslip(
        luis,
        periodOf(new Date()),
        [],
        s.cashAdvances,
        s.commissionBrackets,
      ).advances,
    ).toBe(0);
    expect(onPayroll(s.agents).map((a) => a.id)).toEqual([
      "a2",
      "a3",
      "a4",
      "a5",
    ]);
  });
});

describe("markup rules", () => {
  beforeEach(() => useTravelStore.getState().resetDemo());
  it("sends a low staff markup to the owner and blocks sending until OK'd", () => {
    const st = () => useTravelStore.getState();
    st().setCurrentAgent("a2");
    st().updateQuotation("q1", { markupPerPaxCentavos: 50000 });
    // Andrea has her own ₱3,500 rate, so the floor is the ₱1,000 minimum.
    expect(
      st().quotations.find((q) => q.id === "q1")!.markupApproval?.status,
    ).toBe("Waiting");
    expect(() => st().markQuotationSent("q1")).toThrow(/owner/);
    expect(() => st().acceptQuotation("q1")).toThrow(/owner/);
    expect(() => st().decideMarkup("q1", true)).toThrow(/owner/);
    st().setCurrentAgent("a1");
    st().decideMarkup("q1", true);
    const q = st().quotations.find((q) => q.id === "q1")!;
    expect(
      needsOwnerOk(
        q,
        st().customers.find((c) => c.id === q.customerId),
        st().pricing,
      ),
    ).toBe(false);
    expect(() => st().markQuotationSent("q1")).not.toThrow();
  });
  it("declining resets the markup to the minimum", () => {
    const st = () => useTravelStore.getState();
    st().decideMarkup("q9", false);
    const q = st().quotations.find((q) => q.id === "q9")!;
    expect(q.markupPerPaxCentavos).toBe(100000);
    expect(q.markupApproval?.status).toBe("Declined");
  });
  it("starts new quotes at the customer's own rate", () => {
    const st = () => useTravelStore.getState();
    st().setCustomerMarkup("c1", 275000);
    const id = st().createQuotation("l1");
    expect(st().quotations.find((q) => q.id === id)!.markupPerPaxCentavos).toBe(
      275000,
    );
    st().setCurrentAgent("a3");
    expect(() =>
      st().updatePricing({
        defaultMarkupPerPaxCentavos: 1,
        minMarkupPerPaxCentavos: 0,
      }),
    ).toThrow(/owner/);
  });
  it("lets staff ask for their own cash advance; the owner approves", () => {
    const st = () => useTravelStore.getState();
    st().setCurrentAgent("a3");
    expect(() => st().addCashAdvance("a2", 50000, "x")).toThrow();
    st().addCashAdvance("a3", 50000, "Rent");
    const req = st().cashAdvances.at(-1)!;
    expect(req.status).toBe("Requested");
    st().setCurrentAgent("a1");
    st().decideCashAdvance(req.id, true);
    expect(st().cashAdvances.at(-1)!.status).toBe("Approved");
  });
});

describe("Money page math", () => {
  const today = new Date(2026, 10, 4);
  const s = buildSeed(today);
  const sales = allSales(s);
  it("has two years of history and counts bookings made in the app", () => {
    expect(monthTotals(sales, "2024-11").count).toBeGreaterThan(0);
    expect(sales.filter((x) => !x.fromSheet).length).toBe(s.bookings.length);
  });
  it("compares this month so far with the same days last month", () => {
    const c = compareMonths(sales, "2026-11", "2026-10", today);
    expect(c.partial).toBe(true);
    expect(c.day).toBe(4);
    expect(c.before).toEqual(monthTotals(sales, "2026-10", 4));
    const full = compareMonths(sales, "2026-09", "2025-09", today);
    expect(full.partial).toBe(false);
    expect(full.now).toEqual(monthTotals(sales, "2026-09"));
  });
});

describe("client approval and staff switching", () => {
  beforeEach(() => useTravelStore.getState().resetDemo());
  it("books the trip and records the full deposit once", () => {
    const { bookingId, receiptNo } = useTravelStore
      .getState()
      .approveOnline("q1", "GCash");
    const s = useTravelStore.getState();
    const b = s.bookings.find((x) => x.id === bookingId)!;
    const f = bookingFinancials(b, s.payments, s.installments);
    expect(f.paid).toBe(6600000);
    expect(f.balance).toBe(15400000);
    expect(s.payments.at(-1)).toMatchObject({ method: "GCash", receiptNo });
    expect(
      s.quotations.find((q) => q.id === "q1")!.clientApprovedAt,
    ).toBeTruthy();
    expect(s.leads[0].stage).toBe("Won");
    expect(b.services.find((x) => x.category === "Airfare")).toMatchObject({
      status: "On Hold",
    });
    expect(() => s.approveOnline("q1", "Maya")).toThrow();
  });
  it("refuses expired quotes", () => {
    const s = useTravelStore.getState();
    useTravelStore.setState({
      quotations: s.quotations.map((q) =>
        q.id === "q1" ? { ...q, validUntil: "2000-01-01" } : q,
      ),
    });
    expect(() =>
      useTravelStore.getState().approveOnline("q1", "GCash"),
    ).toThrow(/expired/);
  });
  it("only lets the owner approve payday, and freezes the payslips", () => {
    const s = useTravelStore.getState();
    s.setCurrentAgent("a2");
    expect(() => useTravelStore.getState().approvePayday("x", [])).toThrow();
    useTravelStore.getState().setCurrentAgent("a1");
    useTravelStore.getState().approvePayday("2026-10-2", [
      {
        agentId: "a2",
        base: 1,
        commission: 0,
        commissionBookings: [],
        gross: 1,
        sss: 0,
        philhealth: 0,
        pagibig: 0,
        tax: 0,
        advances: 0,
        deductions: 0,
        net: 1,
      },
    ]);
    useTravelStore.getState().updatePay("a2", 9900000);
    expect(useTravelStore.getState().paydays[0].slips[0].net).toBe(1);
    expect(() => s.setCurrentAgent("nobody")).toThrow();
  });
});

describe("saved data from version 2", () => {
  it("keeps records and adds the staff switcher and pay rules", () => {
    const v2 = structuredClone(buildSeed(new Date(2026, 9, 21))) as Partial<
      ReturnType<typeof buildSeed>
    >;
    v2.schemaVersion = 2;
    delete v2.currentAgentId;
    delete v2.cashAdvances;
    delete v2.paydays;
    v2.agents = v2.agents!.map(
      ({ monthlyBaseCentavos: _m, ...a }) => (void _m, a),
    );
    v2.quotations![0].discountCentavos = 12345;
    const next = migrateSaved(v2)!;
    expect(next.schemaVersion).toBe(5);
    expect(next.currentAgentId).toBe("a1");
    expect(next.quotations![0].discountCentavos).toBe(12345);
    expect(next.agents!.find((a) => a.id === "a2")!.monthlyBaseCentavos).toBe(
      2200000,
    );
    expect(next.cashAdvances).toEqual([]);
  });
});

describe("saved data from version 3", () => {
  it("merges staff roles, keeps payslip totals and adds pricing and history", () => {
    const v3 = structuredClone(
      buildSeed(new Date(2026, 9, 21)),
    ) as unknown as Record<string, unknown> & ReturnType<typeof buildSeed>;
    v3.schemaVersion = 3;
    delete (v3 as Partial<typeof v3>).pricing;
    delete (v3 as Partial<typeof v3>).commissionBrackets;
    delete (v3 as Partial<typeof v3>).salesLog;
    (v3.agents as unknown as { role: string }[])[3].role = "Ticketing";
    v3.paydays = [
      {
        period: "2026-10-1",
        approvedAt: "2026-10-15T10:00:00Z",
        approvedBy: "a1",
        slips: [
          {
            agentId: "a2",
            base: 1,
            commission: 900,
            commissionBookings: [
              { id: "b1", ref: "R1", profit: 2000 },
              { id: "b2", ref: "R2", profit: 1000 },
            ] as never,
            gross: 901,
            sss: 0,
            philhealth: 0,
            pagibig: 0,
            tax: 0,
            advances: 0,
            deductions: 0,
            net: 901,
          },
        ],
      },
    ];
    const next = migrateSaved(v3)!;
    expect(next.schemaVersion).toBe(5);
    expect(next.agents!.map((a) => a.role)).toContain("Staff");
    expect(next.agents!.some((a) => (a.role as string) === "Ticketing")).toBe(
      false,
    );
    const slip = next.paydays![0].slips[0];
    expect(slip.net).toBe(901);
    expect(slip.commissionBookings.map((b) => b.commission)).toEqual([
      600, 300,
    ]);
    expect(next.pricing).toBeTruthy();
    expect(next.commissionBrackets!.length).toBe(4);
    expect(next.salesLog!.length).toBeGreaterThan(100);
  });
});
