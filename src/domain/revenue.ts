import { addMonths, format, getDaysInMonth, parseISO } from "date-fns";
import type { DemoData } from "./types";
import { quoteTotals } from "./quote";

/** One sale, from a booking in TravelOS or from the old Google Sheets log. */
export type Sale = {
  id: string;
  date: string;
  month: string;
  agentId: string;
  customerName: string;
  destination: string;
  sales: number;
  profit: number;
  fromSheet: boolean;
};

type Data = Pick<
  DemoData,
  "bookings" | "salesLog" | "customers" | "packages" | "leads"
>;

export function allSales(s: Data): Sale[] {
  const fromApp = s.bookings
    .filter((b) => b.status !== "Cancelled")
    .map((b) => {
      const q = b.quotationSnapshot,
        t = quoteTotals(q);
      return {
        id: b.id,
        date: b.createdAt,
        month: b.createdAt.slice(0, 7),
        agentId: b.assignedAgentId,
        customerName:
          s.customers.find((c) => c.id === b.customerId)?.name ?? "Customer",
        destination:
          s.packages.find((p) => p.id === q.packageId)?.destination ??
          s.leads.find((l) => l.id === q.leadId)?.destination ??
          "Other",
        sales: t.selling,
        profit: t.grossProfit,
        fromSheet: false,
      };
    });
  const fromSheet = s.salesLog.map((x) => ({
    id: x.id,
    date: x.date,
    month: x.date.slice(0, 7),
    agentId: x.agentId,
    customerName: x.customerName,
    destination: x.destination,
    sales: x.salesCentavos,
    profit: x.profitCentavos,
    fromSheet: true,
  }));
  return [...fromSheet, ...fromApp];
}

export type MonthTotals = {
  month: string;
  sales: number;
  profit: number;
  count: number;
};

/** Totals for "yyyy-MM". With `throughDay`, only days 1..throughDay count. */
export function monthTotals(
  sales: Sale[],
  month: string,
  throughDay?: number,
): MonthTotals {
  const list = sales.filter(
    (x) =>
      x.month === month &&
      (throughDay === undefined || Number(x.date.slice(8, 10)) <= throughDay),
  );
  return {
    month,
    sales: list.reduce((n, x) => n + x.sales, 0),
    profit: list.reduce((n, x) => n + x.profit, 0),
    count: list.length,
  };
}

export const shiftMonth = (month: string, by: number) =>
  format(addMonths(parseISO(`${month}-01`), by), "yyyy-MM");

export const monthLabel = (month: string, pattern = "MMMM yyyy") =>
  format(parseISO(`${month}-01`), pattern);

/** The 12 months ending with `month`, oldest first. */
export const last12 = (month: string) =>
  Array.from({ length: 12 }, (_, i) => shiftMonth(month, i - 11));

/** Change from `before` to `now`: pesos and percent (null when before is 0). */
export function change(now: number, before: number) {
  return {
    diff: now - before,
    pct: before ? Math.round(((now - before) / before) * 1000) / 10 : null,
  };
}

/**
 * Compare two months fairly. If `month` is the current month, both sides
 * count only up to today's day of the month ("so far" vs "same point").
 */
export function compareMonths(
  sales: Sale[],
  month: string,
  other: string,
  today: Date,
) {
  const current = format(today, "yyyy-MM") === month;
  const day = current ? today.getDate() : undefined;
  const otherDay =
    day === undefined
      ? undefined
      : Math.min(day, getDaysInMonth(parseISO(`${other}-01`)));
  return {
    partial: current,
    day,
    now: monthTotals(sales, month, day),
    before: monthTotals(sales, other, otherDay),
  };
}

/** Group a month's sales by a key, biggest sales first. */
export function breakdown(
  sales: Sale[],
  month: string,
  key: (x: Sale) => string,
) {
  const map = new Map<
    string,
    { sales: number; profit: number; count: number }
  >();
  for (const x of sales.filter((x) => x.month === month)) {
    const k = key(x),
      cur = map.get(k) ?? { sales: 0, profit: 0, count: 0 };
    map.set(k, {
      sales: cur.sales + x.sales,
      profit: cur.profit + x.profit,
      count: cur.count + 1,
    });
  }
  return [...map.entries()]
    .map(([name, v]) => ({ name, ...v }))
    .sort((a, b) => b.sales - a.sales);
}
