"use client";
import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { useTravelStore } from "@/store";
import { useMe } from "@/store/use-me";
import {
  onPayroll,
  payslip,
  recentPeriods,
  type PayPeriod,
} from "@/domain/payroll";
import { money, centavos } from "@/domain/money";
import type { PayslipRecord } from "@/domain/types";
import { Block, BigNumber, Sheet } from "@/components/blocks";
import { Modal, Field, notify } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import { sortBrackets } from "@/domain/pricing";
import type { CommissionBracket } from "@/domain/types";

export const toRecord = (p: ReturnType<typeof payslip>): PayslipRecord => {
  const { agent, period: _period, ...rest } = p;
  void _period;
  return { agentId: agent.id, ...rest };
};

export function Payslip({
  slip,
  name,
  period,
  onCommission,
}: {
  slip: PayslipRecord;
  name: string;
  period: PayPeriod;
  /** Owner only, before payday is approved: change one booking's commission. */
  onCommission?: (bookingId: string, centavos: number | undefined) => void;
}) {
  const row = (label: React.ReactNode, value: number) => (
    <div className="row">
      <span>{label}</span>
      <b>{money(value)}</b>
    </div>
  );
  return (
    <div className="payslip" data-testid="payslip">
      <div className="pay-head">
        <div>
          <p className="eyebrow-sm">Payday · {period.label}</p>
          <b className="pay-title">{name}</b>
        </div>
      </div>
      <div className="slip">
        <div className="slip-col">
          <p className="slip-h">Earnings</p>
          {row("Base pay (half month)", slip.base)}
          {row(
            <>
              Commission
              <small>
                {slip.commissionBookings.length
                  ? `${slip.commissionBookings.length} ${slip.commissionBookings.length === 1 ? "booking" : "bookings"} closed, by booking price`
                  : "No bookings closed this payday"}
              </small>
            </>,
            slip.commission,
          )}
          {slip.commissionBookings.length > 0 && (
            <div className="comm-lines" data-testid="commission-lines">
              {slip.commissionBookings.map((b) => (
                <div className="comm-line" key={b.id}>
                  <span>
                    {b.ref} · client pays {money(b.price).replace(".00", "")}
                    {b.changedByOwner && (
                      <span className="changed"> · set by owner</span>
                    )}
                  </span>
                  {onCommission ? (
                    <span>
                      <Input
                        aria-label={`Commission for ${b.ref}`}
                        type="number"
                        min="0"
                        step="50"
                        defaultValue={b.commission / 100}
                        key={`${b.id}-${b.commission}`}
                        onBlur={(e) => {
                          const v = Math.round(Number(e.target.value) * 100);
                          if (v !== b.commission) onCommission(b.id, v);
                        }}
                      />
                      {b.changedByOwner && (
                        <button
                          className="linkish"
                          onClick={() => onCommission(b.id, undefined)}
                        >
                          Use bracket
                        </button>
                      )}
                    </span>
                  ) : (
                    <b>{money(b.commission)}</b>
                  )}
                </div>
              ))}
            </div>
          )}
          <div className="row tot">
            <span>Gross pay</span>
            <b>{money(slip.gross)}</b>
          </div>
        </div>
        <div className="slip-col">
          <p className="slip-h">Deductions</p>
          {row("SSS", slip.sss)}
          {row("PhilHealth", slip.philhealth)}
          {row("Pag-IBIG", slip.pagibig)}
          {row("Withholding tax", slip.tax)}
          {slip.advances > 0 && row("Cash advance", slip.advances)}
          <div className="row tot">
            <span>Total deductions</span>
            <b>{money(slip.deductions)}</b>
          </div>
        </div>
      </div>
      <div className="net">
        <span>Take-home pay</span>
        <b data-testid="payslip-net">{money(slip.net)}</b>
      </div>
    </div>
  );
}

export function Salary() {
  const s = useTravelStore(),
    { me, canSeeSalary } = useMe();
  const periods = useMemo(() => recentPeriods(new Date(), 4), []);
  const [key, setKey] = useState(periods[0].key),
    [open, setOpen] = useState<string | null>(null),
    [confirm, setConfirm] = useState(false),
    [advance, setAdvance] = useState(false);
  const period = periods.find((p) => p.key === key) ?? periods[0];

  if (!canSeeSalary)
    return (
      <>
        <section className="hello">
          <div>
            <h1>Salary</h1>
            <p>Pay and payslips.</p>
          </div>
        </section>
        <Block
          variant="white"
          title="Only the owner can see salaries"
          tag={`Signed in as ${me.name}`}
          action={
            <Link className="btn" href="/team/my-pay">
              Open My pay
            </Link>
          }
        >
          <p>Your own payslips and commission are on My pay.</p>
        </Block>
      </>
    );

  const staff = onPayroll(s.agents),
    approved = s.paydays.find((p) => p.period === period.key),
    live = staff.map((a) =>
      toRecord(
        payslip(a, period, s.bookings, s.cashAdvances, s.commissionBrackets),
      ),
    ),
    slips = approved?.slips ?? live,
    total = (k: keyof PayslipRecord) =>
      slips.reduce((sum, x) => sum + (x[k] as number), 0),
    agentOf = (id: string) => s.agents.find((a) => a.id === id)!,
    openSlip = slips.find((x) => x.agentId === open),
    payDate = format(parseISO(period.end), "EEE d MMM");

  return (
    <>
      <section className="hello">
        <div>
          <h1>Salary</h1>
          <p>
            Payday {period.label} · paid {payDate}. Commission depends on the
            price of each booking a person closed in this period.
          </p>
        </div>
        <Button variant="outline" onClick={() => setAdvance(true)}>
          + Cash advance
        </Button>
      </section>
      <nav className="filters pay-periods" aria-label="Payday">
        {periods.map((p, i) => (
          <button
            key={p.key}
            className={`chip ${p.key === key ? "active" : ""}`}
            aria-pressed={p.key === key}
            onClick={() => setKey(p.key)}
          >
            {p.label}
            {i === 0 ? " · this payday" : ""}
            {s.paydays.some((d) => d.period === p.key) ? " ✓" : ""}
          </button>
        ))}
      </nav>
      <section className="g3 salary-blocks">
        <Block variant="lime" tag="Take-home pay, all staff">
          <BigNumber value={total("net")} data-testid="payroll-net" />
          <p>
            {slips.length} staff · gross {money(total("gross"))}
          </p>
        </Block>
        <Block variant="char" tag="Commission earned">
          <BigNumber value={total("commission")} />
          <p>
            From {slips.reduce((n, x) => n + x.commissionBookings.length, 0)}{" "}
            bookings closed this payday
          </p>
        </Block>
        {approved ? (
          <Block variant="done" tag="✓ Approved" title="Payday approved">
            <p>
              By {agentOf(approved.approvedBy)?.name} on{" "}
              {format(parseISO(approved.approvedAt), "d MMM, h:mm a")}. Payslips
              are locked.
            </p>
          </Block>
        ) : (
          <Block
            variant="white"
            tag="Ready to approve"
            title="Check, then approve"
            action={
              <Button onClick={() => setConfirm(true)}>Approve payday</Button>
            }
          >
            <p>Approving locks these payslips for staff.</p>
          </Block>
        )}
      </section>

      <Sheet id="payroll" title="Payroll" note="Owner only">
        <div className="table-wrap">
          <table className="t payroll-table">
            <thead>
              <tr>
                <th>Staff</th>
                <th>Base</th>
                <th>Commission</th>
                <th>Deductions</th>
                <th>Take-home</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {slips.map((x) => {
                const a = agentOf(x.agentId);
                return (
                  <tr key={x.agentId} data-testid="payroll-row">
                    <td>
                      <b>{a.name}</b>
                    </td>
                    <td>{money(x.base)}</td>
                    <td>{money(x.commission)}</td>
                    <td>{money(x.deductions)}</td>
                    <td>
                      <b>{money(x.net)}</b>
                    </td>
                    <td>
                      <Button
                        variant="outline"
                        aria-label={`View ${a.name}'s payslip`}
                        onClick={() => setOpen(x.agentId)}
                      >
                        Payslip
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <td>Total</td>
                <td>{money(total("base"))}</td>
                <td>{money(total("commission"))}</td>
                <td>{money(total("deductions"))}</td>
                <td>{money(total("net"))}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </Sheet>

      <Sheet
        id="pay-settings"
        title="Pay settings"
        note="Changes apply to paydays not yet approved"
      >
        <div className="pay-settings">
          {staff.map((a) => (
            <form
              key={`${a.id}-${a.monthlyBaseCentavos}`}
              className="pay-setting"
              onSubmit={(e) => {
                e.preventDefault();
                const d = new FormData(e.currentTarget);
                notify(
                  () => s.updatePay(a.id, centavos(String(d.get("base")))),
                  `${a.name}'s pay updated`,
                );
              }}
            >
              <b>{a.name}</b>
              <Field label="Monthly base (PHP)">
                <Input
                  name="base"
                  aria-label={`${a.name} monthly base`}
                  type="number"
                  min="0"
                  step="100"
                  defaultValue={(a.monthlyBaseCentavos ?? 0) / 100}
                />
              </Field>
              <span />
              <Button type="submit" variant="outline">
                Save
              </Button>
            </form>
          ))}
        </div>
        <p className="subtle-note">
          Demo estimate using 2025 employee rates: SSS 5% of the monthly salary
          credit, PhilHealth 2.5%, Pag-IBIG 2% (up to ₱200 a month), and the BIR
          semi-monthly tax table. Confirm with your accountant before real use.
        </p>
      </Sheet>

      <CommissionBrackets />

      <Modal
        open={!!openSlip}
        onOpenChange={(v) => !v && setOpen(null)}
        title="Payslip"
        description={
          approved ? "Approved and locked." : "Draft until payday is approved."
        }
      >
        {openSlip && (
          <Payslip
            slip={openSlip}
            name={agentOf(openSlip.agentId).name}
            period={period}
            onCommission={
              approved
                ? undefined
                : (id, v) =>
                    notify(
                      () => s.setBookingCommission(id, v),
                      v === undefined
                        ? "Back to the bracket amount"
                        : "Commission changed for this booking",
                    )
            }
          />
        )}
      </Modal>

      <Modal
        open={confirm}
        onOpenChange={setConfirm}
        title={`Approve payday ${period.label}?`}
        description={`${slips.length} payslips, ${money(total("net"))} take-home in total. Payslips are locked after approval.`}
      >
        <div className="dialog-actions">
          <Button variant="outline" onClick={() => setConfirm(false)}>
            Not yet
          </Button>
          <Button
            onClick={() => {
              notify(
                () => s.approvePayday(period.key, live),
                "Payday approved. Payslips locked.",
              );
              setConfirm(false);
            }}
          >
            Approve payday
          </Button>
        </div>
      </Modal>

      <Modal
        open={advance}
        onOpenChange={setAdvance}
        title="Record a cash advance"
        description="It's deducted on this payday's payslip."
      >
        <form
          className="section-stack"
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            notify(() => {
              s.addCashAdvance(
                String(d.get("agent")),
                centavos(String(d.get("amount"))),
                String(d.get("note") ?? ""),
              );
              setAdvance(false);
            }, "Cash advance recorded");
          }}
        >
          <Field label="Staff">
            <select name="agent" aria-label="Advance staff">
              {staff.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </Field>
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
          <Field label="Note">
            <Input name="note" aria-label="Advance note" />
          </Field>
          <div className="dialog-actions">
            <Button type="submit">Save advance</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

/** Owner sets commission by booking price. Applies to paydays not yet approved. */
function CommissionBrackets() {
  const s = useTravelStore();
  const [rows, setRows] = useState(() =>
    sortBrackets(s.commissionBrackets).map((b) => ({
      upTo: b.upToCentavos === null ? "" : String(b.upToCentavos / 100),
      amount: String(b.commissionCentavos / 100),
    })),
  );
  const save = () =>
    notify(() => {
      const brackets: CommissionBracket[] = rows.map((r, i) => ({
        upToCentavos: i === rows.length - 1 ? null : centavos(r.upTo),
        commissionCentavos: centavos(r.amount),
      }));
      s.updateBrackets(brackets);
    }, "Commission brackets saved");
  return (
    <Sheet
      id="commission"
      title="Commission by booking price"
      note="The bigger the booking, the bigger the commission"
    >
      <div className="brackets" data-testid="brackets">
        {rows.map((r, i) => {
          const last = i === rows.length - 1,
            from =
              i === 0 ? "₱0" : `₱${Number(rows[i - 1].upTo).toLocaleString()}`;
          return (
            <div className="bracket" key={i}>
              {last ? (
                <Field label="Booking price">
                  <Input readOnly value={`${from} and up`} />
                </Field>
              ) : (
                <Field label={`From ${from}, under (PHP)`}>
                  <Input
                    aria-label={`Bracket ${i + 1} up to`}
                    type="number"
                    min="1"
                    step="1000"
                    value={r.upTo}
                    onChange={(e) =>
                      setRows(
                        rows.map((x, j) =>
                          j === i ? { ...x, upTo: e.target.value } : x,
                        ),
                      )
                    }
                  />
                </Field>
              )}
              <Field label="Commission (PHP)">
                <Input
                  aria-label={`Bracket ${i + 1} commission`}
                  type="number"
                  min="0"
                  step="50"
                  value={r.amount}
                  onChange={(e) =>
                    setRows(
                      rows.map((x, j) =>
                        j === i ? { ...x, amount: e.target.value } : x,
                      ),
                    )
                  }
                />
              </Field>
              <Button
                variant="outline"
                aria-label={`Remove bracket ${i + 1}`}
                disabled={rows.length < 2 || last}
                onClick={() => setRows(rows.filter((_, j) => j !== i))}
              >
                Remove
              </Button>
            </div>
          );
        })}
        <div className="dialog-actions">
          <Button
            variant="outline"
            onClick={() => {
              const prev = rows.at(-2)?.upTo;
              const next = String((Number(prev) || 50000) + 100000);
              setRows([
                ...rows.slice(0, -1),
                { upTo: next, amount: rows.at(-1)!.amount },
                rows.at(-1)!,
              ]);
            }}
          >
            + Add bracket
          </Button>
          <Button onClick={save}>Save brackets</Button>
        </div>
      </div>
      <p className="subtle-note">
        Each booking&apos;s commission is filled in from these brackets. Open a
        payslip to change a single booking before you approve payday.
      </p>
    </Sheet>
  );
}
