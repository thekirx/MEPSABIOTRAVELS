"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon, PauseIcon, PinIcon, PlayIcon } from "./icons";

/* "Go together.": two rows of MEP clips and photos drifting in opposite directions; tap one to open it big. */
const V = "/site-media/intramuros/video/",
  P = "/site-media/mep/";
type Item = { v?: string; p?: string; cap: string; ar?: string; pos?: string };
const items: Item[] = [
  { v: "luneta", cap: "Rizal Park, Manila" },
  { p: "team-building-hosts", cap: "Team building, hosted by MEP", ar: "3 / 2", pos: "50% 30%" },
  { p: "atlas-studios-group", cap: "Atlas Studios, Morocco", ar: "9 / 16" },
  { p: "desert-camels", cap: "Desert camel trek", ar: "16 / 9" },
  { v: "steps-cheer", cap: "National Museum, Manila" },
  { p: "year-end-party", cap: "Company year-end party", ar: "3 / 2" },
  { p: "macau-street", cap: "Macau", ar: "3 / 2" },
  { p: "romblon-group", cap: "Romblon tourism programme", ar: "3 / 2" },
  { v: "atrium-crowd", cap: "Museum atrium, Manila" },
  { p: "beach-dinner", cap: "Beach dinner by the water", ar: "4 / 3" },
  { p: "kalesa-ride", cap: "Kalesa ride, Manila", ar: "2 / 3" },
  { p: "mariachi-night", cap: "Themed night with live mariachi", ar: "4 / 3", pos: "50% 40%" },
  { v: "museum-steps", cap: "Museum steps, Manila" },
  { p: "company-seminar", cap: "Company seminar", ar: "4 / 3" },
  { p: "island-arrival", cap: "Island arrival", ar: "3 / 2", pos: "40% 40%" },
  { p: "cinema-group", cap: "3D cinema stop", ar: "3 / 2" },
  { p: "zoo-guide-tagaytay", cap: "Guided zoo walk", ar: "4 / 3" },
];
const rowA = items.filter((_, i) => i % 2 === 0),
  rowB = items.filter((_, i) => i % 2 === 1);

export function GoTogether({ onQuote }: { onQuote: (e: React.MouseEvent) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const lb = useRef<HTMLDialogElement>(null);
  // With Reduce motion the rows start paused; the button still lets people play them.
  const reduceMotion = useSyncExternalStore(
    (cb) => {
      const m = matchMedia("(prefers-reduced-motion: reduce)");
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
  const [userPaused, setUserPaused] = useState<boolean | null>(null);
  const paused = userPaused ?? reduceMotion;
  const [cur, setCur] = useState<number | null>(null);
  const [closing, setClosing] = useState(false);
  const still = useRef(false);
  const sx = useRef<number | null>(null);

  useEffect(() => {
    still.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Clips in the rows play only while on screen, never with Reduce motion.
    const vio = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          const v = e.target as HTMLVideoElement;
          if (e.isIntersecting && !still.current) v.play().catch(() => {});
          else v.pause();
        }),
      { threshold: 0.35 },
    );
    root.current?.querySelectorAll("video").forEach((v) => {
      v.preload = "metadata";
      vio.observe(v);
    });
    return () => vio.disconnect();
  }, []);

  const open = (i: number) => {
    setCur(i);
    lb.current?.showModal();
  };
  const close = () => {
    setClosing(true);
    setTimeout(
      () => {
        lb.current?.close();
        setClosing(false);
        setCur(null);
      },
      still.current ? 0 : 150,
    );
  };
  const step = (d: number) => setCur((c) => ((c ?? 0) + d + items.length) % items.length);
  const it = cur === null ? undefined : items[cur];

  const tile = (t: Item, dup: boolean, key: string) => (
    <button
      key={key}
      type="button"
      className="media"
      style={{ "--ar": t.v ? "9 / 16" : t.ar } as React.CSSProperties}
      tabIndex={dup ? -1 : undefined}
      aria-hidden={dup || undefined}
      aria-label={dup ? undefined : `${t.v ? "Play clip" : "Open photo"}: ${t.cap}`}
      onClick={() => open(items.indexOf(t))}
    >
      {t.v ? (
        <>
          <video muted playsInline loop preload="none" poster={`${V}${t.v}.jpg`} src={`${V}${t.v}.mp4`} />
          <span className="vid glass" aria-hidden="true">
            <PlayIcon />
          </span>
        </>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`${P}${t.p}.jpg`} alt="" loading="lazy" style={{ objectPosition: t.pos || "50% 50%" }} />
      )}
      <span className="tag glass" aria-hidden="true">
        <PinIcon />
        {t.cap}
      </span>
    </button>
  );
  const row = (arr: Item[], rev: boolean, dur: number) => (
    <div className={`row${rev ? " rev" : ""}`} style={{ "--dur": `${dur}s` } as React.CSSProperties}>
      {[...arr, ...arr].map((t, j) => tile(t, j >= arr.length, `${j}`))}
    </div>
  );

  return (
    <div className="go" id="go" ref={root}>
      <div className="go-hd">
        <div>
          <p className="eyebrow">Filmed and shot on MEP trips</p>
          <h2 className="display">
            Go <em>together.</em>
          </h2>
        </div>
        <p className="go-lede">Clips and photos from groups we&apos;ve taken places. Hover to hold the rows still, tap any one to see it big.</p>
      </div>
      <div className="pane" role="region" aria-label="Photos and clips from MEP trips">
        <div className={`drift full${paused ? " paused" : ""}`}>
          {row(rowA, false, 90)}
          {row(rowB, true, 110)}
        </div>
        <div className="drift-ctl">
          <button type="button" aria-label={paused ? "Play the moving gallery" : "Pause the moving gallery"} onClick={() => setUserPaused(!paused)}>
            {paused ? <PlayIcon /> : <PauseIcon />}
          </button>
          <span>{paused ? "Paused." : "Moving slowly. Pause any time."}</span>
        </div>
      </div>
      <div className="go-cta">
        <a className="btn btn-lime press" href="#where" onClick={onQuote}>
          Plan our group trip <Icon name="arrow" strokeWidth={2} />
        </a>
        <a className="btn btn-line press" href="#trips">
          See all trips
        </a>
      </div>

      <dialog
        ref={lb}
        className={`go-lb${closing ? " closing" : ""}`}
        aria-label="Photo and video viewer"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClick={(e) => {
          const t = e.target as HTMLElement;
          if (t === e.currentTarget || t.classList.contains("st")) close();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
        onPointerDown={(e) => (sx.current = e.clientX)}
        onPointerUp={(e) => {
          if (sx.current !== null && Math.abs(e.clientX - sx.current) > 50) step(e.clientX < sx.current ? 1 : -1);
          sx.current = null;
        }}
      >
        <div className="st">
          {it?.v ? (
            <video key={it.v} src={`${V}${it.v}.mp4`} poster={`${V}${it.v}.jpg`} controls playsInline autoPlay muted loop />
          ) : it?.p ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={it.p} src={`${P}${it.p}.jpg`} alt={it.cap} />
          ) : null}
        </div>
        <button className="x glass" type="button" aria-label="Close" onClick={close}>
          <Icon name="close" strokeWidth={2} />
        </button>
        <button className="nv p glass" type="button" aria-label="Previous" onClick={() => step(-1)}>
          <Icon name="left" strokeWidth={2} />
        </button>
        <button className="nv n glass" type="button" aria-label="Next" onClick={() => step(1)}>
          <Icon name="right" strokeWidth={2} />
        </button>
        <div className="meta">
          <span className="tag glass">
            <PinIcon />
            {it?.cap}
          </span>
          <span className="count">{cur === null ? "" : `${cur + 1} / ${items.length}`}</span>
        </div>
      </dialog>
    </div>
  );
}
