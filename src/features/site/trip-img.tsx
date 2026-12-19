/* eslint-disable @next/next/no-img-element */
/** ₱ with thousands separators, from centavos. */
export const peso = (centavos: number) => "₱" + Math.round(centavos / 100).toLocaleString("en-PH");

/* MEP's destination photos are posters with a caption printed across the middle.
   Show a clean region (x, y, width, height as fractions of the photo) until MEP sends originals. */
const CROP: Record<string, [number, number, number, number]> = {
  "big-lagoon": [0.3, 0.62, 0.4, 0.3],
  "boracay-paraw": [0.45, 0.6, 0.4, 0.3],
  "chocolate-hills": [0.05, 0.13, 0.333, 0.25],
  "siargao-sugba": [0.3, 0.62, 0.4, 0.3],
};

/** A trip photo. Poster photos get the caption-free crop; `wide` widens it for the trip sheet's taller frame. */
export function TripImg({ src, imageId, alt = "", wide = false, eager = false }: { src: string; imageId?: string; alt?: string; wide?: boolean; eager?: boolean }) {
  const r = imageId ? CROP[imageId] : undefined;
  if (!src) return null;
  if (!r) return <img src={src} alt={alt} loading={eager ? undefined : "lazy"} />;
  const [x, y, w, h] = wide ? [Math.max(0, r[0] - 0.1), r[1], Math.min(0.88, r[2] + 0.2), r[3]] : r;
  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? undefined : "lazy"}
      className="region"
      style={{ "--x": x, "--y": y, "--w": w, "--h": h, ...(wide && { objectFit: "cover" }) } as React.CSSProperties}
    />
  );
}
