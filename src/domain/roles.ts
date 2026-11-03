import type { Agent } from "./types";
/**
 * Two accounts: the owner and staff. Demo only: there is no real login yet.
 * Staff see costs, markup and commission only on their own quotes and trips.
 */
export function permissions(role: Agent["role"] | undefined) {
  const isOwner = role === "Owner";
  return {
    isOwner,
    /** Money page: company sales and profit. */
    canSeeMoney: isOwner,
    /** Salary tab and everyone's pay. */
    canSeeSalary: isOwner,
    /** Default markup, customer markups, minimum, commission brackets. */
    canSetPricing: isOwner,
  };
}
/** True when this person may see costs and change the price of a record. */
export function ownsRecord(
  me: Pick<Agent, "id" | "role"> | undefined,
  assignedAgentId: string | undefined,
) {
  if (!me) return false;
  return me.role === "Owner" || !assignedAgentId || assignedAgentId === me.id;
}
export function greeting(now = new Date()) {
  const h = now.getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}
