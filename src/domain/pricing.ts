import type {
  Booking,
  CommissionBracket,
  Customer,
  PricingRules,
  Quotation,
} from "./types";
import { markupPerPax, quoteTotals } from "./quote";

/** The markup a new quote starts with: the customer's own rate, else the default. */
export const suggestedMarkup = (
  customer: Customer | undefined,
  rules: PricingRules,
) => customer?.markupPerPaxCentavos ?? rules.defaultMarkupPerPaxCentavos;

/**
 * Lowest markup staff may use without asking. A customer rate the owner set
 * below the minimum counts as already approved.
 */
export const markupFloor = (
  customer: Customer | undefined,
  rules: PricingRules,
) =>
  Math.min(
    rules.minMarkupPerPaxCentavos,
    customer?.markupPerPaxCentavos ?? Infinity,
  );

/** True while a quote's markup is below the floor and the owner hasn't OK'd it. */
export function needsOwnerOk(
  q: Quotation,
  customer: Customer | undefined,
  rules: PricingRules,
) {
  if (q.status === "Accepted") return false;
  const m = markupPerPax(q);
  if (m >= markupFloor(customer, rules)) return false;
  return !(
    q.markupApproval?.status === "Approved" &&
    q.markupApproval.amountCentavos === m
  );
}

/** Brackets sorted low to high, with the open-ended one last. */
export const sortBrackets = (brackets: CommissionBracket[]) =>
  [...brackets].sort(
    (a, b) => (a.upToCentavos ?? Infinity) - (b.upToCentavos ?? Infinity),
  );

/** Commission for a booking that costs the client `price` centavos. */
export function commissionFor(price: number, brackets: CommissionBracket[]) {
  const hit = sortBrackets(brackets).find(
    (b) => b.upToCentavos === null || price < b.upToCentavos,
  );
  return hit?.commissionCentavos ?? 0;
}

/** A booking's commission: the owner's own amount if set, else the brackets. */
export function bookingCommission(b: Booking, brackets: CommissionBracket[]) {
  const price = quoteTotals(b.quotationSnapshot).selling;
  return {
    price,
    commission: b.commissionCentavos ?? commissionFor(price, brackets),
    changedByOwner: b.commissionCentavos !== undefined,
  };
}
