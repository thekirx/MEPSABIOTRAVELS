"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { useTravelStore } from "@/store";
import { useMe } from "@/store/use-me";
import { payslip, recentPeriods } from "@/domain/payroll";
import { money, centavos } from "@/domain/money";
import { Block, BigNumber, Sheet } from "@/components/blocks";
import { Modal, Field, notify } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Payslip, toRecord } from "./salary";

/** A staff member's own pay: this payday so far, past payslips, cash advances. */
export function MyPay() {
  const s = useTravelStore(),
    { me, isOwner } = useMe();
  const periods = useMemo(() => recentPeriods(new Date(), 6), []);
  const [open, setOpen] = useState<string | null>(null),
    [ask, setAsk] = useState(false);

  if (isOwner)
    return (
      <>
        <section className="hello">
          <div>
            <h1>My pay</h1>
            <p>Staff see their own payslips here.</p>
          </div>
        </section>
        <Block
          variant="white"
          title="You're the owner"
          action={
            <Link className="btn" href="/team/salary">
              Open Salary
            </Link>
          }
        >
          <p>Everyone&apos;s pay is on the Salary page.</p>
        </Block>
      </>
    );

  const current = periods[0],
    slipOf = (key: string) => {
      const p = periods.find((x) => x.key === key)!;
      return (
        s.paydays
          .find((d) => d.period === key)
          ?.slips.find((x) => x.agentId === me.id) ??
        toRecord(
          payslip(me, p, s.bookings, s.cashAdvances, s.commissionBrackets),
        )
      );
    },
    now = slipOf(current.key),
    approvedNow = s.paydays.some((d) => d.period === current.key),
    past = periods
      .slice(1)
      .filter((p) => s.paydays.some((d) => d.period === p.key)),
    requests = s.cashAdvances.filter(
      (a) => a.agentId === me.id && a.status === "Requested",
    ),
    openPeriod = periods.find((p) => p.key === open);

  return (
    <>
      <section className="hello">
        <div>
          <h1>My pay</h1>
          <p>
            Hi {me.name.split(" ")[0]}. This is only your pay. Nobody else on
            staff can see it.
          </p>
        </div>
        <Button variant="outline" onClick={() => setAsk(true)}>
          Ask for a cash advance
        </Button>
      </section>

      <section className="g3 my-pay-blocks">
        <Block
          variant="lime"
          tag={`Commission · payday ${current.label}`}
          data-testid="my-commission"
        >
          <BigNumber value={now.commission} />
          <p>
            From {now.commissionBookings.length}{" "}
            {now.commissionBookings.length === 1 ? "booking" : "bookings"} you
            closed so far. The bigger the booking, the bigger the commission.
          </p>
        </Block>
        <Block
          variant="char"
          tag={approvedNow ? "✓ Approved" : "Take-home so far"}
          action={
            <Button
              variant="outline"
              className="on-dark"
              onClick={() => setOpen(current.key)}
            >
              See payslip
            </Button>
          }
        >
          <BigNumber value={now.net} />
          <p>
            Paid {format(parseISO(current.end), "EEE d MMM")}.{" "}
            {approvedNow
              ? "The owner approved this payday."
              : "Can still change until the owner approves payday."}
          </p>
        </Block>
        <Block
          variant="white"
          tag="Cash advance"
          title={
            requests.length
              ? `Waiting for the owner: ${money(requests.reduce((n, a) => n + a.amountCentavos, 0))}`
              : "No requests waiting"
          }
        >
          <p>
            {now.advances
              ? `${money(now.advances)} will come off this payday.`
              : "Approved advances come off your next payslip."}
          </p>
        </Block>
      </section>

      <Sheet id="my-bookings" title="My commission this payday">
        {now.commissionBookings.length ? (
          <div className="table-wrap">
            <table className="t">
              <thead>
                <tr>
                  <th>Trip</th>
                  <th>Client pays</th>
                  <th>Your commission</th>
                </tr>
              </thead>
              <tbody>
                {now.commissionBookings.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <Link href={`/team/bookings/view?id=${b.id}`}>{b.ref}</Link>
                    </td>
                    <td>{money(b.price)}</td>
                    <td>
                      <b>{money(b.commission)}</b>
                      {b.changedByOwner && (
                        <small className="block-sub">Set by the owner</small>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">
            No bookings closed yet this payday. Commission shows here as soon as
            a client books.
          </p>
        )}
      </Sheet>

      <Sheet id="my-payslips" title="Past payslips">
        {past.length ? (
          <div className="table-wrap">
            <table className="t">
              <tbody>
                {past.map((p) => {
                  const x = slipOf(p.key);
                  return (
                    <tr key={p.key}>
                      <td>Payday {p.label}</td>
                      <td>
                        <b>{money(x.net)}</b>
                      </td>
                      <td>
                        <Button
                          variant="outline"
                          onClick={() => setOpen(p.key)}
                        >
                          Payslip
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">
            Approved payslips will show here after each payday.
          </p>
        )}
      </Sheet>

      <Modal
        open={!!openPeriod}
        onOpenChange={(v) => !v && setOpen(null)}
        title="My payslip"
      >
        {openPeriod && (
          <Payslip
            slip={slipOf(openPeriod.key)}
            name={me.name}
            period={openPeriod}
          />
        )}
      </Modal>

      <Modal
        open={ask}
        onOpenChange={setAsk}
        title="Ask for a cash advance"
        description="The owner gets your request on their Home page. If approved, it comes off your next payslip."
      >
        <form
          className="section-stack"
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            notify(() => {
              s.addCashAdvance(
                me.id,
                centavos(String(d.get("amount"))),
                String(d.get("note") ?? ""),
              );
              setAsk(false);
            }, "Request sent to the owner");
          }}
        >
          <Field label="Amount (PHP)">
            <Input
              name="amount"
              aria-label="Advance amount"
              type="number"
              min="1"
              step="1"
              required
            />
          </Field>
          <Field label="What it's for (optional)">
            <Input name="note" aria-label="Advance note" />
          </Field>
          <div className="dialog-actions">
            <Button type="submit">Send request</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
