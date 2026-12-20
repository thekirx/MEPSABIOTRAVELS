import localFont from "next/font/local";
import { SiteHome } from "@/features/site/home";

/* The public MEP website lives at "/"; TravelOS (staff) lives at /team. */
// Inter Tight (SIL Open Font License), latin subset, stored in the repo so builds don't depend on Google Fonts.
const display = localFont({
  src: "./fonts/inter-tight-latin.woff2",
  weight: "600 800",
  display: "swap",
  variable: "--font-inter-tight",
});

export default function Page() {
  return (
    <div className={display.variable}>
      <SiteHome />
    </div>
  );
}
export const metadata = {
  title: "MEP Sabio Travel · Group trips, tours and company events",
  description: "Group trips for companies, schools and families, around the Philippines and abroad. Request a free quote.",
  // Preview until MEP approves the site: keep it out of search engines.
  robots: { index: false, follow: false },
};
