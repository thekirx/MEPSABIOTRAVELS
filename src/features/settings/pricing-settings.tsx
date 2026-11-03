"use client";
import { useState } from "react";
import { useTravelStore } from "@/store";
import { money, centavos } from "@/domain/money";
import { Field, notify } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const short = (c: number) => money(c).replace(".00", "");

/** Owner only: the markup staff start from, the minimum, and customer rates. */
export function PricingSettings() {
  const s = useTravelStore();
  const [pick, setPick] = useState("");
  const withRate = s.customers.filter(
    (c) => c.markupPerPaxCentavos !== undefined,
  );
  const without = s.customers.filter(
    (c) => c.markupPerPaxCentavos === undefined,
  );
  return (
    <section className="sheet pricing-settings" id="pricing">
      <div className="panel-header">
        <h2>Prices &amp; markup</h2>
        <span className="subtle-note">Owner only</span>
      </div>
      <form
        className="panel-body section-stack"
        key={`${s.pricing.defaultMarkupPerPaxCentavos}-${s.pricing.minMarkupPerPaxCentavos}`}
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          notify(
            () =>
              s.updatePricing({
                defaultMarkupPerPaxCentavos: centavos(String(d.get("def"))),
                minMarkupPerPaxCentavos: centavos(String(d.get("min"))),
              }),
            "Markup rules saved",
          );
        }}
      >
        <p>
          New quotes start with the usual markup. Staff can change it, but
          anything below the minimum comes to you for an OK first.
        </p>
        <div className="form-grid">
          <Field label="Usual markup per person (PHP)">
            <Input
              name="def"
              aria-label="Usual markup per person"
              type="number"
              min="0"
              step="50"
              defaultValue={s.pricing.defaultMarkupPerPaxCentavos / 100}
            />
          </Field>
          <Field label="Minimum without your OK (PHP)">
            <Input
              name="min"
              aria-label="Minimum markup per person"
              type="number"
              min="0"
              step="50"
              defaultValue={s.pricing.minMarkupPerPaxCentavos / 100}
            />
          </Field>
        </div>
        <div>
          <Button type="submit">Save markup rules</Button>
        </div>
      </form>
      <div className="panel-body section-stack">
        <h3>Customer rates</h3>
        <p className="subtle-note">
          A customer&apos;s own rate replaces the usual markup on their quotes.
          A rate below the minimum counts as already approved.
        </p>
        <div className="table-wrap">
          <table className="t" data-testid="customer-rates">
            <tbody>
              {withRate.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>
                    <Input
                      aria-label={`Markup for ${c.name}`}
                      type="number"
                      min="0"
                      step="50"
                      key={`${c.id}-${c.markupPerPaxCentavos}`}
                      defaultValue={(c.markupPerPaxCentavos ?? 0) / 100}
                      onBlur={(e) => {
                        const v = centavos(e.target.value);
                        if (v !== c.markupPerPaxCentavos)
                          notify(
                            () => s.setCustomerMarkup(c.id, v),
                            `${c.name}: ${short(v)} per person`,
                          );
                      }}
                    />
                  </td>
                  <td>
                    <button
                      className="linkish"
                      onClick={() =>
                        notify(
                          () => s.setCustomerMarkup(c.id, undefined),
                          `${c.name} back to the usual markup`,
                        )
                      }
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
              {!withRate.length && (
                <tr>
                  <td className="muted">No customer rates yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="customer-rate-add">
          <select
            aria-label="Customer to add a rate for"
            value={pick}
            onChange={(e) => setPick(e.target.value)}
          >
            <option value="">Choose a customer…</option>
            {without.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <Button
            variant="outline"
            disabled={!pick}
            onClick={() =>
              notify(() => {
                s.setCustomerMarkup(
                  pick,
                  s.pricing.defaultMarkupPerPaxCentavos,
                );
                setPick("");
              }, "Customer rate added. Set the amount in the list.")
            }
          >
            Add customer rate
          </Button>
        </div>
      </div>
    </section>
  );
}
