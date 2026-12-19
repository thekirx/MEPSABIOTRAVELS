import { SiteHolding } from "@/features/site/holding";
/** Public website home. Placeholder until the website build (step 2 of the hosting plan) lands here. */
export default function Page() {
  return <SiteHolding />;
}
export const metadata = {
  title: "MEP Sabio Travel",
  robots: { index: false, follow: false },
};
