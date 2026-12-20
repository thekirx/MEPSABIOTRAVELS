import { Suspense } from "react";
import { TripEditor } from "@/features/website/trip-editor";
export default function Page() {
  return (
    <Suspense>
      <TripEditor />
    </Suspense>
  );
}

export const metadata = { title: "Website · MEP Sabio Travel" };
