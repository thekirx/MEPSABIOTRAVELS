import { Suspense } from "react";
import { WebsiteScreen } from "@/features/website/website-screen";
export default function Page() {
  return (
    <Suspense>
      <WebsiteScreen />
    </Suspense>
  );
}

export const metadata = { title: "Website · MEP Sabio Travel" };
