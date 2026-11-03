"use client";
import { useState } from "react";
import { format, parseISO } from "date-fns";
import { markupPerPax } from "@/domain/quote";
import { markupFloor, needsOwnerOk, suggestedMarkup } from "@/domain/pricing";
import { money } from "@/domain/money";
import type { Quotation } from "@/domain/types";
import { useTravelStore } from "@/store";
import { useMe } from "@/store/use-me";
import { Field, notify } from "@/components/shared";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

/** Common markups per traveler, in centavos (₱500 to ₱2,000). */
export const markupPresets = [50000, 100000, 150000, 200000];

const short = (c: number) => money(c).replace(".00", "");

/** Fixed peso markup per traveler, with quick picks and an "Other" amount. */
export function MarkupPicker({
  q,
  locked,
  onChange,
}: {
  q: Quotation;
  locked: boolean;
  onChange: (centavos: number) => void;
}) {
  const s = useTravelStore(),
    customer = s.customers.find((c) => c.id === q.customerId),
    suggested = suggestedMarkup(customer, s.pricing),
    floor = markupFloor(customer, s.pricing);
  const presets = [...new Set([...markupPresets, suggested])].sort(
    (a, b) => a - b,
  );
  const current = markupPerPax(q);
  const [other, setOther] = useState(!presets.includes(current));
  return (
    <>
      <p className="markup-rule">
        {customer?.markupPerPaxCentavos !== undefined
          ? `Owner's rate for ${customer.name.split(" ")[0]}: ${short(suggested)}`
          : `Owner's usual markup: ${short(suggested)}`}
        {" · "}below {short(floor)} needs the owner&apos;s OK
      </p>
      <div
        className="markup-options"
        role="radiogroup"
        aria-label="Markup per person"
      >
        {presets.map((v) => (
          <button
            key={v}
            role="radio"
            aria-checked={current === v}
            disabled={locked}
            className={v < floor ? "below-min" : ""}
            onClick={() => onChange(v)}
          >
            {short(v)}
            {v === suggested && <small> usual</small>}
          </button>
        ))}
      </div>
      <div className="custom-markup">
        <button
          className="linkish"
          disabled={locked}
          onClick={() => setOther(!other)}
        >
          Other amount…
        </button>
        {other && (
          <Field label="Markup per person (PHP)">
            <Input
              aria-label="Markup per person (PHP)"
              type="number"
              min="0"
              step="50"
              value={current / 100}
              disabled={locked}
              onChange={(e) =>
                onChange(Math.round(Number(e.target.value) * 100))
              }
            />
          </Field>
        )}
      </div>
      <MarkupApproval q={q} />
    </>
  );
}

/** Shows whether a low markup is waiting for, or got, the owner's OK. */
export function MarkupApproval({ q }: { q: Quotation }) {
  const s = useTravelStore(),
    { isOwner } = useMe(),
    customer = s.customers.find((c) => c.id === q.customerId),
    a = q.markupApproval;
  if (!a || q.status === "Accepted") return null;
  const who = s.agents.find((x) => x.id === a.requestedBy)?.name.split(" ")[0];
  if (needsOwnerOk(q, customer, s.pricing))
    return (
      <div className="markup-wait" role="status" data-testid="markup-waiting">
        <b>Waiting for the owner&apos;s OK</b>
        <span>
          {who} asked for {short(a.amountCentavos)} per person on{" "}
          {format(parseISO(a.at), "d MMM, h:mm a")}. The quote can&apos;t be
          sent or booked until then.
        </span>
        {isOwner && (
          <div className="markup-wait-acts">
            <Button
              onClick={() =>
                notify(
                  () => s.decideMarkup(q.id, true),
                  `Markup of ${short(a.amountCentavos)} approved`,
                )
              }
            >
              Approve {short(a.amountCentavos)}
            </Button>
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
          </div>
        )}
      </div>
    );
  if (a.status === "Declined")
    return (
      <p className="markup-note declined">
        The owner declined {short(a.amountCentavos)}. Markup is back to the
        minimum.
      </p>
    );
  return (
    <p className="markup-note ok">
      ✓ Owner approved {short(a.amountCentavos)} per person.
    </p>
  );
}
