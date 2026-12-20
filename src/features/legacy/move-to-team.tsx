"use client";
import { useEffect } from "react";

/** Old TravelOS address (before it moved under /team): forward to the same page there, keeping ?id= and #anchors. */
export function MoveToTeam() {
  useEffect(() => {
    const { pathname, search, hash } = window.location;
    window.location.replace(`/team${pathname}${search}${hash}`);
  }, []);
  return (
    <p style={{ padding: 24, fontFamily: "system-ui, sans-serif" }}>
      TravelOS has moved. <a href="/team/">Open TravelOS</a>
    </p>
  );
}
