"use client";
import Link from "next/link";
import { useTravelStore } from "@/store";
import { needsOwnerOk } from "@/domain/pricing";
import { quoteTotals } from "@/domain/quote";
import { money } from "@/domain/money";
import { notify } from "@/components/shared";
import { Button } from "@/components/ui/button";

const short = (c: number) => money(c).replace(".00", "");

/** Owner's Home: low markups and cash advances waiting for a yes or no. */
export function OwnerApprovals() {
  const s = useTravelStore(),
    name = (id: string) =>
      s.agents.find((a) => a.id === id)?.name.split(" ")[0] ?? "Staff";
  const markups = s.quotations.filter((q) =>
    needsOwnerOk(
      q,
      s.customers.find((c) => c.id === q.customerId),
      s.pricing,
    ),
  );
  const advances = s.cashAdvances.filter((a) => a.status === "Requested");
  const count = markups.length + advances.length;
  if (!count) return null;
  return (
    <section className="approvals" aria-label="Needs your OK">
      <header>
        <h2>Needs your OK</h2>
        <span>
          {count} {count === 1 ? "request" : "requests"} from staff
        </span>
      </header>
      {markups.map((q) => {
        const a = q.markupApproval,
          customer = s.customers.find((c) => c.id === q.customerId),
          amount = a?.amountCentavos ?? 0;
        return (
          <div className="approval" key={q.id} data-testid="approval-markup">
            <div>
              <b>
                {name(a?.requestedBy ?? "")} wants {short(amount)} markup per
                person
              </b>
              <span>
                {customer?.name} · {q.paxCount} people · client pays{" "}
                {money(quoteTotals(q).selling)} · your minimum is{" "}
                {short(s.pricing.minMarkupPerPaxCentavos)}
              </span>
            </div>
            <div className="approval-acts">
              <Link className="btn ghost" href={`/team/quotations/view?id=${q.id}`}>
                See quote
              </Link>
              <Button
                variant="outline"
                onClick={() =>
                  notify(
                    () => s.decideMarkup(q.id, false),
                    "Declined. Markup set back to the minimum.",
                  )
                }
              >
                Decline
              </Button>
              <Button
                onClick={() =>
                  notify(
                    () => s.decideMarkup(q.id, true),
                    `Approved ${short(amount)} markup`,
                  )
                }
              >
                Approve
              </Button>
            </div>
          </div>
        );
      })}
      {advances.map((a) => (
        <div className="approval" key={a.id} data-testid="approval-advance">
          <div>
            <b>
              {name(a.agentId)} asks for a {short(a.amountCentavos)} cash
              advance
            </b>
            <span>&ldquo;{a.note}&rdquo; · taken off their next payslip</span>
          </div>
          <div className="approval-acts">
            <Button
              variant="outline"
              onClick={() =>
                notify(
                  () => s.decideCashAdvance(a.id, false),
                  "Cash advance declined",
                )
              }
            >
              Decline
            </Button>
            <Button
              onClick={() =>
                notify(
                  () => s.decideCashAdvance(a.id, true),
                  "Cash advance approved",
                )
              }
            >
              Approve
            </Button>
          </div>
        </div>
      ))}
    </section>
  );
}
