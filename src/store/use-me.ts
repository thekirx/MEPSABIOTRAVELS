"use client";
import { useTravelStore } from "@/store";
import { ownsRecord, permissions } from "@/domain/roles";
/** The person using the portal (demo switcher) and what they may do. */
export function useMe() {
  const s = useTravelStore();
  const me = s.agents.find((a) => a.id === s.currentAgentId) ?? s.agents[0];
  return {
    me,
    ...permissions(me?.role),
    /** Owner, or the staff member this record belongs to: may see costs and price it. */
    owns: (assignedAgentId: string | undefined) =>
      ownsRecord(me, assignedAgentId),
  };
}
