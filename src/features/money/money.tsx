"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { useTravelStore } from "@/store";
import { useMe } from "@/store/use-me";
import { financials } from "@/store/selectors";
import { money } from "@/domain/money";
import {
  allSales,
  breakdown,
  change,
  compareMonths,
  last12,
  monthLabel,
  monthTotals,
  shiftMonth,
  type Sale,
} from "@/domain/revenue";
import { Block, Sheet } from "@/components/blocks";
import { Button } from "@/components/ui/button";

/** "₱1.2M" / "₱850k" for chart labels. */
const compact = (c: number) => {
  const p = c / 100;
  return p >= 1e6
    ? `₱${(p / 1e6).toFixed(p >= 1e7 ? 0 : 1)}M`
    : p >= 1e3
      ? `₱${Math.round(p / 1e3)}k`
      : `₱${Math.round(p)}`;
};

/** Whole pesos, no centavos: big numbers and comparison tables. */
const pesos = (c: number) =>
  money(Math.round(c / 100) * 100).replace(".00", "");

/** Just the percentage (or the peso change when there's nothing to compare). */
function Pct({ now, before }: { now: number; before: number }) {
  const { diff, pct } = change(now, before),
    up = diff >= 0;
  return (
    <span
      className={`delta ${up ? "up" : "down"}`}
      title={`${up ? "+" : "−"}${pesos(Math.abs(diff))}`}
    >
      {up ? "▲" : "▼"}{" "}
      {pct !== null ? `${Math.abs(pct)}%` : pesos(Math.abs(diff))}
    </span>
  );
}

function Delta({ now, before }: { now: number; before: number }) {
  const { diff, pct } = change(now, before);
  const up = diff >= 0;
  return (
    <span className={`delta ${up ? "up" : "down"}`}>
      {up ? "▲" : "▼"} {money(Math.abs(diff)).replace(".00", "")}
      {pct !== null && ` (${up ? "+" : "−"}${Math.abs(pct)}%)`}
    </span>
  );
}

type CompareMode = "previous" | "lastYear" | "pick";

export function Money() {
  const s = useTravelStore(),
    { me, canSeeMoney } = useMe();
  const today = useMemo(() => new Date(), []),
    thisMonth = format(today, "yyyy-MM");
  const [month, setMonth] = useState(thisMonth),
    [mode, setMode] = useState<CompareMode>("previous"),
    [picked, setPicked] = useState(shiftMonth(thisMonth, -2)),
    [hover, setHover] = useState<string | null>(null),
    [asTable, setAsTable] = useState(false);
  const sales: Sale[] = useMemo(
    () => allSales(s),
    [s.bookings, s.salesLog, s.customers, s.packages, s.leads],
  );

  if (!canSeeMoney)
    return (
      <>
        <section className="hello">
          <div>
            <h1>Money</h1>
            <p>Company sales and profit.</p>
          </div>
        </section>
        <Block
          variant="white"
          title="Only the owner sees company money"
          tag={`Signed in as ${me.name}`}
          action={
            <Link className="btn" href="/team/my-pay">
              Open My pay
            </Link>
          }
        >
          <p>Your own commission and payslips are on My pay.</p>
        </Block>
      </>
    );

  const other =
    mode === "previous"
      ? shiftMonth(month, -1)
      : mode === "lastYear"
        ? shiftMonth(month, -12)
        : picked;
  const cmp = compareMonths(sales, month, other, today),
    vsPrev = compareMonths(sales, month, shiftMonth(month, -1), today);
  const range = (m: string) =>
    cmp.partial ? `${monthLabel(m, "MMM")} 1–${cmp.day}` : monthLabel(m);
  const months = Array.from({ length: 24 }, (_, i) =>
    shiftMonth(thisMonth, -i),
  );
  const chartMonths = last12(month),
    series = chartMonths.map((m) => ({
      m,
      now: monthTotals(sales, m).sales,
      before: monthTotals(sales, shiftMonth(m, -12)).sales,
    })),
    max = Math.max(1, ...series.flatMap((x) => [x.now, x.before]));
  const owed = s.bookings
    .filter((b) => b.status !== "Cancelled")
    .map((b) => ({ b, f: financials(s, b) }))
    .filter((x) => x.f.balance > 0);
  const owedTotal = owed.reduce((n, x) => n + x.f.balance, 0),
    late = owed.filter((x) => x.f.status === "Overdue");
  const name = (id: string) =>
    s.agents.find((a) => a.id === id)?.name ?? "Staff";
  const byStaff = breakdown(sales, month, (x) => name(x.agentId)),
    byPlace = breakdown(sales, month, (x) => x.destination),
    byCustomer = breakdown(sales, month, (x) => x.customerName).slice(0, 5),
    monthTotal = monthTotals(sales, month);
  const rows: [string, number, number, (n: number) => string][] = [
    ["Sales", cmp.now.sales, cmp.before.sales, pesos],
    ["Profit", cmp.now.profit, cmp.before.profit, pesos],
    ["Bookings", cmp.now.count, cmp.before.count, String],
    [
      "Avg. booking",
      cmp.now.count ? Math.round(cmp.now.sales / cmp.now.count) : 0,
      cmp.before.count ? Math.round(cmp.before.sales / cmp.before.count) : 0,
      pesos,
    ],
  ];

  return (
    <>
      <section className="hello">
        <div>
          <h1>Money</h1>
          <p>
            How much the agency sold, month by month. Only you can see this
            page.
          </p>
        </div>
        <div className="month-pick" aria-label="Month">
          <Button
            variant="outline"
            aria-label="Previous month"
            disabled={month === months.at(-1)}
            onClick={() => setMonth(shiftMonth(month, -1))}
          >
            ←
          </Button>
          <select
            aria-label="Choose month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          >
            {months.map((m) => (
              <option key={m} value={m}>
                {monthLabel(m)}
                {m === thisMonth ? " (this month)" : ""}
              </option>
            ))}
          </select>
          <Button
            variant="outline"
            aria-label="Next month"
            disabled={month === thisMonth}
            onClick={() => setMonth(shiftMonth(month, 1))}
          >
            →
          </Button>
        </div>
      </section>

      <section className="g3 money-blocks">
        <Block
          variant="lime"
          tag={`Sales · ${monthLabel(month)}${vsPrev.partial ? " so far" : ""}`}
        >
          <div className="big num" data-testid="money-sales">
            {pesos(vsPrev.now.sales)}
          </div>
          <p className="money-vs">
            <Delta now={vsPrev.now.sales} before={vsPrev.before.sales} /> vs{" "}
            {vsPrev.partial
              ? `${monthLabel(shiftMonth(month, -1), "MMM")} 1–${vsPrev.day}`
              : monthLabel(shiftMonth(month, -1), "MMMM")}
          </p>
          <p className="money-sub">
            Profit <b>{pesos(vsPrev.now.profit)}</b> · {vsPrev.now.count}{" "}
            {vsPrev.now.count === 1 ? "booking" : "bookings"}
          </p>
        </Block>

        <Block variant="white" tag="Compare" className="money-compare">
          <div className="compare-pick">
            <select
              aria-label="Compare with"
              value={mode}
              onChange={(e) => setMode(e.target.value as CompareMode)}
            >
              <option value="previous">Month before</option>
              <option value="lastYear">Same month last year</option>
              <option value="pick">Pick a month…</option>
            </select>
            {mode === "pick" && (
              <select
                aria-label="Month to compare"
                value={picked}
                onChange={(e) => setPicked(e.target.value)}
              >
                {months
                  .filter((m) => m !== month)
                  .map((m) => (
                    <option key={m} value={m}>
                      {monthLabel(m)}
                    </option>
                  ))}
              </select>
            )}
          </div>
          <table className="t compare-table" data-testid="compare-table">
            <thead>
              <tr>
                <th />
                <th>{range(month)}</th>
                <th>{range(other)}</th>
                <th>Change</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, now, before, fmt], i) => (
                <tr key={label} className={i === 0 ? "lead" : ""}>
                  <td>{label}</td>
                  <td>
                    <b>{fmt(now)}</b>
                  </td>
                  <td>{fmt(before)}</td>
                  <td>
                    {i === 2 ? (
                      <span
                        className={`delta ${now >= before ? "up" : "down"}`}
                      >
                        {now >= before ? "+" : "−"}
                        {Math.abs(now - before)}
                      </span>
                    ) : (
                      <Pct now={now} before={before} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {cmp.partial && (
            <p className="money-sub">
              This month isn&apos;t over, so both months count days 1–{cmp.day}{" "}
              only.
            </p>
          )}
        </Block>

        <Block
          variant="char"
          tag="Still to collect"
          action={
            <Link className="btn lime" href="/team/payments">
              Open payments
            </Link>
          }
        >
          <div className="big num">{pesos(owedTotal)}</div>
          <p>
            Clients still owe on {owed.length}{" "}
            {owed.length === 1 ? "trip" : "trips"}
            {late.length ? ` · ${late.length} late` : ""}. Sales only become
            cash once they pay.
          </p>
        </Block>
      </section>

      <Sheet
        id="by-month"
        title="Sales by month"
        note={`12 months to ${monthLabel(month, "MMM yyyy")}, against the year before`}
        action={
          <button className="linkish" onClick={() => setAsTable(!asTable)}>
            {asTable ? "Show chart" : "Show as table"}
          </button>
        }
      >
        <div className="chart-legend" aria-hidden={asTable}>
          <span>
            <i className="sw now" />
            This year
          </span>
          <span>
            <i className="sw before" />
            Year before
          </span>
          <span className="chart-hint">Tap a month to open it</span>
        </div>
        {asTable ? (
          <div className="table-wrap">
            <table className="t" data-testid="month-table">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Sales</th>
                  <th>Year before</th>
                  <th>Change</th>
                </tr>
              </thead>
              <tbody>
                {series
                  .slice()
                  .reverse()
                  .map((x) => (
                    <tr key={x.m}>
                      <td>{monthLabel(x.m, "MMM yyyy")}</td>
                      <td>
                        <b>{money(x.now)}</b>
                      </td>
                      <td>{money(x.before)}</td>
                      <td>
                        <Delta now={x.now} before={x.before} />
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div
            className="month-chart"
            role="img"
            aria-label={`Sales by month. ${monthLabel(month)}: ${money(monthTotal.sales)}.`}
          >
            <div className="grid" aria-hidden>
              {[1, 0.5, 0].map((f) => (
                <span key={f} style={{ bottom: `${f * 100}%` }}>
                  {compact(max * f)}
                </span>
              ))}
            </div>
            <div className="cols">
              {series.map((x) => {
                const { pct } = change(x.now, x.before);
                const partial = x.m === thisMonth;
                return (
                  <button
                    key={x.m}
                    className={`col ${x.m === month ? "on" : ""}`}
                    onMouseEnter={() => setHover(x.m)}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(x.m)}
                    onBlur={() => setHover(null)}
                    onClick={() => setMonth(x.m)}
                    aria-label={`${monthLabel(x.m)}: ${money(x.now)}, year before ${money(x.before)}`}
                  >
                    <span className="bars">
                      <span
                        className="bar before"
                        style={{ height: `${(x.before / max) * 100}%` }}
                      />
                      <span
                        className="bar now"
                        style={{ height: `${(x.now / max) * 100}%` }}
                      >
                        {x.m === month && (
                          <em className="bar-label">{compact(x.now)}</em>
                        )}
                      </span>
                    </span>
                    <span className="m">
                      {monthLabel(x.m, "MMM")}
                      {partial ? "*" : ""}
                    </span>
                    {hover === x.m && (
                      <span className="tip" role="tooltip">
                        <b>{monthLabel(x.m)}</b>
                        <span>
                          <i className="sw now" /> {money(x.now)}
                          {partial ? " so far" : ""}
                        </span>
                        <span>
                          <i className="sw before" />{" "}
                          {monthLabel(shiftMonth(x.m, -12), "MMM yyyy")}{" "}
                          {money(x.before)}
                        </span>
                        {pct !== null && (
                          <span>
                            {pct >= 0 ? "+" : "−"}
                            {Math.abs(pct)}% on the year before
                          </span>
                        )}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <p className="subtle-note">
          * This month so far. Sales before TravelOS come from your Google
          Sheets log (demo data).
        </p>
      </Sheet>

      <section className="money-breakdowns">
        <Breakdown
          id="by-staff"
          title="Sales by staff"
          month={month}
          rows={byStaff}
          total={monthTotal.sales}
        />
        <Breakdown
          id="by-place"
          title="Sales by destination"
          month={month}
          rows={byPlace}
          total={monthTotal.sales}
        />
        <Breakdown
          id="by-customer"
          title="Top customers"
          month={month}
          rows={byCustomer}
          total={monthTotal.sales}
        />
      </section>
    </>
  );
}

function Breakdown({
  id,
  title,
  month,
  rows,
  total,
}: {
  id: string;
  title: string;
  month: string;
  rows: ReturnType<typeof breakdown>;
  total: number;
}) {
  return (
    <Sheet id={id} title={title} note={monthLabel(month, "MMM yyyy")}>
      {rows.length ? (
        <ul className="share-list">
          {rows.map((r) => (
            <li key={r.name}>
              <div className="share-top">
                <span>{r.name}</span>
                <b>{money(r.sales).replace(".00", "")}</b>
              </div>
              <span className="share-bar">
                <span
                  style={{ width: `${total ? (r.sales / total) * 100 : 0}%` }}
                />
              </span>
              <small>
                {r.count} {r.count === 1 ? "booking" : "bookings"} · profit{" "}
                {money(r.profit).replace(".00", "")}
              </small>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">No sales this month yet.</p>
      )}
    </Sheet>
  );
}
