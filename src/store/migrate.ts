import type { DemoData } from "@/domain/types";
import { quoteTotals } from "@/domain/quote";
import { demoBrackets, demoPayRules, demoPricing, demoSalesLog } from "@/seed";
import { buildWebsite } from "@/seed/website";
export const schemaVersion = 5;
/**
 * Version 1 saved a percentage markup. Open quotes switch to a fixed peso
 * markup per traveler with the same price. Accepted quotes and booking
 * snapshots keep their percentage so locked prices never move.
 */
function fromV1(saved: Partial<DemoData>): Partial<DemoData> {
  return {
    ...saved,
    schemaVersion: 2,
    quotations: saved.quotations!.map((q) => {
      if (q.status === "Accepted" || q.markupPerPaxCentavos !== undefined)
        return q;
      const { markupPct: _old, ...rest } = q;
      void _old;
      return {
        ...rest,
        markupPerPaxCentavos: Math.round(quoteTotals(q).markup / q.paxCount),
      };
    }),
  };
}
/** Version 3 adds the staff switcher and demo payroll. Records are kept. */
function fromV2(saved: Partial<DemoData>): Partial<DemoData> {
  return {
    ...saved,
    schemaVersion: 3,
    currentAgentId:
      saved.agents?.find((a) => a.role === "Owner")?.id ??
      saved.agents?.[0]?.id ??
      "a1",
    agents: saved.agents?.map((a) => ({ ...demoPayRules[a.id], ...a })),
    cashAdvances: saved.cashAdvances ?? [],
    paydays: saved.paydays ?? [],
  };
}
type OldAgent = DemoData["agents"][number] & {
  role: string;
  commissionPct?: number;
};
type OldLine = { id: string; ref: string; profit?: number; price?: number };
/**
 * Version 4: one Staff account instead of Sales/Ticketing/Visa, owner pricing
 * rules, commission by booking price, and past sales for the Money page.
 * Approved payslips keep their totals; each booking's share is worked out
 * from its old profit so the lines still add up.
 */
function fromV3(saved: Partial<DemoData>): Partial<DemoData> {
  const bookings = saved.bookings ?? [];
  return {
    ...saved,
    schemaVersion: 4,
    agents: (saved.agents as OldAgent[] | undefined)?.map(
      ({ commissionPct: _pct, ...a }) => (
        void _pct,
        { ...a, role: a.role === "Owner" ? "Owner" : "Staff" }
      ),
    ),
    paydays: saved.paydays?.map((d) => ({
      ...d,
      slips: d.slips.map((slip) => {
        const lines = slip.commissionBookings as unknown as OldLine[],
          profit = lines.reduce((n, l) => n + (l.profit ?? 0), 0);
        return {
          ...slip,
          commissionBookings: lines.map((l) => {
            const b = bookings.find((x) => x.id === l.id);
            return {
              id: l.id,
              ref: l.ref,
              price:
                l.price ?? (b ? quoteTotals(b.quotationSnapshot).selling : 0),
              commission: profit
                ? Math.round((slip.commission * (l.profit ?? 0)) / profit)
                : 0,
              changedByOwner: false,
            };
          }),
        };
      }),
    })),
    pricing: saved.pricing ?? { ...demoPricing },
    commissionBrackets:
      saved.commissionBrackets ?? demoBrackets.map((b) => ({ ...b })),
    salesLog:
      saved.salesLog ??
      demoSalesLog(
        new Date(),
        (saved.customers ?? []).map((c) => c.name),
      ),
  };
}
/**
 * Version 5 adds the public website content (CMS add-on). Every saved
 * operation (customers, inquiries, quotes, bookings, payments) is kept as is.
 */
function fromV4(saved: Partial<DemoData>): Partial<DemoData> {
  return {
    ...saved,
    schemaVersion: 5,
    website: saved.website ?? buildWebsite(),
  };
}
export function migrateSaved(saved: Partial<DemoData> | undefined) {
  if (!saved) return undefined;
  if (saved.schemaVersion === schemaVersion) return saved;
  if (saved.schemaVersion === 1 && saved.quotations)
    return fromV4(fromV3(fromV2(fromV1(saved))));
  if (saved.schemaVersion === 2 && saved.quotations)
    return fromV4(fromV3(fromV2(saved)));
  if (saved.schemaVersion === 3 && saved.quotations)
    return fromV4(fromV3(saved));
  if (saved.schemaVersion === 4 && saved.quotations) return fromV4(saved);
  return undefined;
}
