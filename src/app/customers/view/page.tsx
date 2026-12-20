import { MoveToTeam } from "@/features/legacy/move-to-team";
// Old address from before TravelOS moved under /team.
export default function Page() {
  return <MoveToTeam />;
}
export const metadata = { title: "TravelOS has moved", robots: { index: false } };
