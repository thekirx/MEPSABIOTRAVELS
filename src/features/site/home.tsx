"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { mediaById, mediaSrc, publicPackages, publicPages, publicServices, type PublicPackage } from "@/domain/website";
import type { ServiceKey, SiteService } from "@/domain/types";
import { useTravelStore } from "@/store";
import { GoTogether } from "./gallery";
import { Icon } from "./icons";
import { QuoteSheet, type QuoteTarget } from "./quote-sheet";
import { TripImg, peso } from "./trip-img";
import "./site.css";

/* MEP public website, home page. Built from the approved mock (design/mocks/website/q-home.html):
   pill navbar whose Menu opens the Destinations panel, Unfold hero with three photos that slide up,
   the "Where to next?" bar on the hero's edge, "Go together." gallery, What we do, Popular right now,
   About, FAQs and the map footer. Trips, services and contact details come from what staff publish in TravelOS. */

const MEP_FACEBOOK = "https://www.facebook.com/mepsabiotravel";
const fallbackContact = {
  phone: "(02) 8887-0943",
  mobile: "0917-868-9974 · 0921-579-5145",
  email: "reservations@meptravel.com",
  address: "2/F Unit 205 SMB Building, #27 Naga Road, Pulang Lupa Dos, Las Piñas City",
  hours: "",
  facebookUrl: MEP_FACEBOOK,
};
const tel = (n: string) => "tel:" + (n.replace(/[^\d+]/g, "").replace(/^0(?=2)/, "+63").replace(/^0(?=9)/, "+63"));
const stdInclusions = ["Hotel accommodation, twin sharing", "Daily breakfast", "Airport or port transfers", "Tours listed in the itinerary", "Travel insurance"];

/* What we do: bento order and MEP's own photos for the services whose image is still the stock default. */
const ORDER: ServiceKey[] = ["tours", "mice", "land", "yacht", "air", "visa", "passport", "hotel", "helicopter"];
const OWN: Partial<Record<ServiceKey, { stock: string; src: string; pos: string }>> = {
  tours: { stock: "coron-group", src: "/site-media/mep/atlas-studios-group.jpg", pos: "50% 62%" },
  mice: { stock: "team-building", src: "/site-media/mep/team-building-hosts.jpg", pos: "50% 30%" },
  land: { stock: "bus", src: "/site-media/mep/coaches.jpg", pos: "60% 50%" },
  hotel: { stock: "kayangan-lake", src: "/site-media/mep/cabin-room.jpg", pos: "50% 50%" },
};

const FAQ: { q: string; a: React.ReactNode }[] = [
  {
    q: "Are you a registered travel agency?",
    a: <p>Yes. MEP is an accredited member of the Department of Tourism (DOT), the Bureau of Immigration (BI), PTAA, PHILTOA, NAITAS, the Tourism Promotions Board (TPB), Tourism Congress of the Philippines (TCP) and Women in Travel.</p>,
  },
  {
    q: "Is a quotation free?",
    a: <p>Yes. Tell us your name, how to reach you, how many are travelling, your dates and where you want to go, plus anything we should know (no airfare, infants or seniors in the group). We send a proposal as soon as we can.</p>,
  },
  { q: "Do you handle company events and MICE?", a: <p>Yes. Meetings, incentive trips, conferences and events, local and abroad, are a speciality of the team, along with team building and group outings.</p> },
  { q: "How do I pay?", a: <p>By cheque or cash deposit over the counter at BDO or Security Bank.</p> },
  {
    q: "What do you need from me to book?",
    a: (
      <ul>
        <li>Philippine trips: a copy of a valid government ID.</li>
        <li>Trips abroad: a passport valid for at least 6 months, and a visa if the country needs one. Passports and visas must be in good condition, with no water damage, tears, unofficial marks or missing pages.</li>
      </ul>
    ),
  },
  { q: "What is your refund policy?", a: null },
];

const ACCR = [
  ["dot", "Department of Tourism"],
  ["bi", "Bureau of Immigration"],
  ["ptaa", "Philippine Travel Agencies Association"],
  ["tpb", "Tourism Promotions Board Philippines"],
  ["philtoa", "Philippine Tour Operators Association"],
  ["naitas", "National Association of Independent Travel Agencies"],
  ["tcp", "Tourism Congress of the Philippines"],
  ["wit", "Women in Travel Manila"],
];

const noop = () => () => {};
const monthNow = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

export function SiteHome() {
  const website = useTravelStore((s) => s.website);
  const trips = useMemo(() => publicPackages(website), [website]);
  const services = useMemo(() => publicServices(website), [website]);
  const contact = publicPages(website)?.contact ?? fallbackContact;
  const about = publicPages(website)?.about;
  const home = publicPages(website)?.home;
  const img = (id?: string) => mediaSrc(mediaById(website, id));

  const rootRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLFormElement>(null);
  const whereRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const menuOpenRef = useRef(false);
  const [current, setCurrent] = useState("");
  const [barIn, setBarIn] = useState(false);
  // True once running in the browser (the server render shows everything without scroll effects).
  const js = useSyncExternalStore(noop, () => true, () => false);
  const [where, setWhere] = useState("");
  const [when, setWhen] = useState("");
  const [pax, setPax] = useState("20");
  const minMonth = useSyncExternalStore(noop, monthNow, () => undefined);
  const [service, setService] = useState<ServiceKey | undefined>(undefined);
  const [faqOpen, setFaqOpen] = useState<Set<number>>(() => new Set([0]));
  const [target, setTargetState] = useState<QuoteTarget | null>(null);
  // A fresh sheet (and form) for every request; kept while it closes.
  const [sheetKey, setSheetKey] = useState(0);
  const setTarget = (t: QuoteTarget | null) => {
    if (t) setSheetKey((k) => k + 1);
    setTargetState(t);
  };

  /* ---------- Menu: the pill grows into the Destinations panel. Esc, the scrim or any link closes it. ---------- */
  const setMenu = (open: boolean, refocus = true) => {
    menuOpenRef.current = open;
    setMenuOpen(open);
    if (open) navRef.current?.removeAttribute("data-hidden");
    else if (refocus && navRef.current?.contains(document.activeElement)) menuBtnRef.current?.focus();
  };
  useEffect(() => {
    if (!menuOpen) return;
    const first = [...(panelRef.current?.querySelectorAll<HTMLElement>("a, summary") ?? [])].find((e) => e.offsetParent);
    first?.focus({ preventScroll: true });
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [menuOpen]);

  /* Every "Get a quote" goes to the bar and puts you in the first field. */
  const goQuote = (e?: React.MouseEvent, svc?: ServiceKey) => {
    e?.preventDefault();
    if (svc) setService(svc);
    setMenu(false, false);
    const bar = barRef.current;
    if (!bar) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    scrollTo({ top: bar.getBoundingClientRect().top + scrollY - innerHeight * 0.3, behavior: reduce ? "auto" : "smooth" });
    setTimeout(() => whereRef.current?.focus({ preventScroll: true }), reduce ? 0 : 500);
  };
  const openTrip = (p: PublicPackage, e?: React.MouseEvent) => {
    e?.preventDefault();
    setMenu(false, false);
    setTarget({ kind: "trip", pkg: p, src: img(p.imageIds[0]), imageId: p.imageIds[0] });
  };

  /* ---------- Hero: unfold the first photo, then each next photo slides up over the last ---------- */
  useEffect(() => {
    const stage = stageRef.current!,
      pin = stage.firstElementChild as HTMLElement;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mq = matchMedia("(orientation: landscape) and (max-height: 500px), (horizontal-viewport-segments: 2)");
    const slides = [...stage.querySelectorAll<HTMLElement>(".slide")],
      overs = [...stage.querySelectorAll<HTMLElement>(".over")],
      dots = [...stage.querySelectorAll<HTMLElement>(".places li")];
    const clamp = (v: number) => Math.max(0, Math.min(1, v));
    const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const isStatic = () => reduce || mq.matches;
    const story = () => {
      const p = parseFloat(stage.style.getPropertyValue("--p")) || 0,
        still = stage.classList.contains("static");
      const f2 = still ? 0 : ease(clamp((p - 0.44) / 0.11)),
        f3 = still ? 0 : ease(clamp((p - 0.7) / 0.11));
      slides[0].style.translate = `0 ${-12 * f2}%`;
      slides[0].style.setProperty("--dim", (0.55 * f2).toFixed(3));
      slides[1].style.translate = `0 ${(1 - f2) * 100 - 12 * f3}%`;
      slides[1].style.setProperty("--dim", (0.55 * f3).toFixed(3));
      slides[2].style.translate = `0 ${(1 - f3) * 100}%`;
      slides.forEach((s, i) => {
        const a = [0.26, 0.5, 0.76][i],
          b = [0.55, 0.81, 1][i];
        s.style.setProperty("--k", (1.06 - 0.06 * clamp((p - a) / (b - a))).toFixed(4));
      });
      const cur = f3 > 0.5 ? 2 : f2 > 0.5 ? 1 : 0;
      dots.forEach((d, i) => d.classList.toggle("on", i === cur));
      overs.forEach((o, i) => {
        const on = still ? i === 0 : p >= +o.dataset.show! && p < +o.dataset.hide!;
        o.classList.toggle("on", on);
        o.inert = !on;
      });
    };
    let raf = 0;
    const upd = () => {
      raf = 0;
      if (isStatic()) return;
      const top = parseFloat(getComputedStyle(pin).top) || 0;
      const range = stage.offsetHeight - pin.offsetHeight;
      const p = Math.min(1, Math.max(0, (top - stage.getBoundingClientRect().top) / Math.max(1, range)));
      stage.style.setProperty("--p", p.toFixed(4));
      stage.classList.toggle("done", p > 0.72);
      story();
    };
    const apply = () => {
      stage.classList.toggle("static", isStatic());
      if (isStatic()) {
        stage.style.setProperty("--p", "1");
        stage.classList.add("done");
        story();
      } else upd();
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(upd);
    };
    mq.addEventListener("change", apply);
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", upd);
    apply();

    /* The framed photo starts just under the headline and buttons, whatever their height. */
    const intro = introRef.current!,
      frame = frameRef.current!;
    const fit = () => {
      const h = intro.parentElement!.offsetHeight;
      if (!h) return;
      const t = Math.min(Math.max((intro.offsetHeight + 28) / h, 0.4), 0.64);
      frame.style.setProperty("--T", (t * 100).toFixed(2) + "%");
    };
    const ro = new ResizeObserver(fit);
    ro.observe(intro);
    addEventListener("resize", fit);
    fit();
    return () => {
      cancelAnimationFrame(raf);
      mq.removeEventListener("change", apply);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", upd);
      removeEventListener("resize", fit);
      ro.disconnect();
    };
  }, []);

  /* ---------- Bar, navbar, where-you-are, reveal ---------- */
  useEffect(() => {
    const root = rootRef.current!,
      bar = barRef.current!,
      nav = navRef.current!,
      stage = stageRef.current!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // The bar straddles the hero edge: share half its height with the photo and the gallery.
    const ro = new ResizeObserver(() => root.style.setProperty("--half", Math.round(bar.offsetHeight / 2) + "px"));
    ro.observe(bar);
    const barIO = new IntersectionObserver(
      ([e], o) => {
        if (e.isIntersecting) {
          setBarIn(true);
          o.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    barIO.observe(bar);
    // Navbar: stays put through the hero; after it, hides on scroll down and comes back on scroll up.
    let lastY = scrollY;
    const onScroll = () => {
      const y = scrollY,
        past = y > stage.offsetTop + stage.offsetHeight - innerHeight * 0.5;
      const open = menuOpenRef.current || nav.contains(document.activeElement);
      nav.toggleAttribute("data-hidden", !reduce && past && y > lastY + 4 && !open);
      if (y < lastY - 4 || !past) nav.removeAttribute("data-hidden");
      lastY = y;
    };
    addEventListener("scroll", onScroll, { passive: true });
    // Where you are: underline the matching link.
    const obs: IntersectionObserver[] = [];
    const watch = (el: Element | null, id: string, margin: string) => {
      if (!el) return;
      const o = new IntersectionObserver(([e]) => e.isIntersecting && setCurrent(id), { rootMargin: margin });
      o.observe(el);
      obs.push(o);
    };
    watch(stage, "", "-45% 0px -50% 0px");
    watch(root.querySelector("#where"), "where", "-40% 0px -55% 0px");
    ["reels", "services", "trips", "about", "faq"].forEach((id) => watch(root.querySelector("#" + id), id, "-40% 0px -55% 0px"));
    // Folds in the menu: both trip lists open on wide screens; on phones only the first.
    const wide = matchMedia("(min-width: 861px)");
    const folds = () => root.querySelectorAll<HTMLDetailsElement>(".fold").forEach((d, i) => (d.open = wide.matches || i === 0));
    wide.addEventListener("change", folds);
    folds();
    if (document.hidden) root.querySelectorAll(".rise").forEach((el) => el.classList.remove("rise"));
    return () => {
      ro.disconnect();
      barIO.disconnect();
      removeEventListener("scroll", onScroll);
      obs.forEach((o) => o.disconnect());
      wide.removeEventListener("change", folds);
    };
  }, []);

  /* Reveal on scroll (once), and count the About facts up the first time they're seen. Re-checks after data changes. */
  const rvIO = useRef<IntersectionObserver | null>(null);
  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const count = (el: HTMLElement) => {
      const to = +el.dataset.count!;
      if (still) return;
      const t0 = performance.now(),
        d = 900;
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / d);
        el.textContent = String(Math.round(to * (1 - Math.pow(1 - k, 3))));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      setTimeout(() => (el.textContent = String(to)), d + 150);
    };
    rvIO.current ??= new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add("in");
          rvIO.current!.unobserve(e.target);
          e.target.querySelectorAll<HTMLElement>("[data-count]").forEach(count);
        }),
      { rootMargin: "0px 0px -10% 0px", threshold: 0.12 },
    );
    rootRef.current!.querySelectorAll(".rv:not(.in)").forEach((el) => (document.hidden ? el.classList.add("in") : rvIO.current!.observe(el)));
  }, [trips, services, js]);
  useEffect(() => () => rvIO.current?.disconnect(), []);

  /* ---------- Where to next? ---------- */
  const picks = useMemo(() => ["Coron, Palawan", ...trips.slice(0, 4).map((t) => t.destination)].filter((d, i, a) => a.indexOf(d) === i), [trips]);
  const dests = useMemo(() => [...new Set(["Coron, Palawan", ...trips.map((t) => t.destination), "Day tour near Manila", "Not sure yet"])], [trips]);
  const stepPax = (d: number) => setPax((v) => String(Math.max(1, Math.min(999, (parseInt(v, 10) || 0) + d))));
  const submitBar = (e: React.FormEvent) => {
    e.preventDefault();
    const n = parseInt(pax, 10) || 1;
    setTarget({ kind: "general", destination: where.trim(), month: when, pax: Math.min(100, Math.max(1, n)), service });
  };

  const domestic = trips.filter((t) => t.region !== "International"),
    abroad = trips.filter((t) => t.region === "International");
  const featured = [...trips.filter((t) => t.featured), ...trips.filter((t) => !t.featured)].slice(0, 3);
  const byKey = new Map(services.map((s) => [s.key, s]));
  const mobiles = contact.mobile.split(/·|,|\//).map((x) => x.trim()).filter(Boolean);
  /* Boarding-pass footer: the first part of the address is the "gate" (unit and building), the rest is the street. */
  const [first, ...streetParts] = contact.address.split(",").map((x) => x.trim());
  const gate = streetParts.length ? first : "";
  const street = streetParts.join(", ");
  const years = new Date().getFullYear() - 2014 - (new Date() < new Date(new Date().getFullYear(), 6, 21) ? 1 : 0);

  const tripList = (arr: PublicPackage[]) =>
    arr.map((t) => (
      <li key={t.id}>
        <a href="#trips" onClick={(e) => openTrip(t, e)}>
          {t.destination.split(",")[0]} {t.startingPriceCentavos !== undefined && <small>from {peso(t.startingPriceCentavos)}</small>}
        </a>
      </li>
    ));

  const serviceTile = (k: ServiceKey, i: number, v: SiteService) => {
    const big = k === "tours";
    const own = OWN[k] && (!v.imageId || v.imageId === OWN[k]!.stock) ? OWN[k] : undefined;
    const src = own?.src ?? img(v.imageId);
    return (
      <a
        key={k}
        className={`tile rv${big ? " big" : ""}`}
        href="#where"
        onClick={(e) => goQuote(e, k)}
        style={{ gridArea: k === "helicopter" ? "heli" : k, "--i": i % 4 } as React.CSSProperties}
      >
        {src && <img src={src} alt="" loading="lazy" style={{ objectPosition: own?.pos ?? "50% 50%" }} />}
        <span className="glyph glass" aria-hidden="true">
          <Icon name={k} />
        </span>
        <span className="tx">
          <b>{v.title}</b>
          <span className="s">{v.summary}</span>
          {big && (
            <span className="go">
              Plan a group trip <Icon name="arrow" />
            </span>
          )}
        </span>
      </a>
    );
  };

  return (
    <div className={`mep${js ? " js" : ""}`} ref={rootRef}>
      <header className="nav" data-bar="" id="nav" ref={navRef}>
        <div className={`pill${menuOpen ? " open" : ""}`}>
          <div className="row">
            <a className="logo" href="#top">
              <img src="/brand/mep-logo-horizontal.png" alt="M.E.P. Sabio Travel, home" />
            </a>
            <nav className="links" aria-label="Main">
              {[
                ["where", "Plan a trip"],
                ["reels", "Group trips"],
                ["services", "What we do"],
                ["trips", "Tours & packages"],
                ["about", "About us"],
                ["faq", "FAQs"],
              ].map(([id, label]) => (
                <a key={id} href={`#${id}`} aria-current={current === id ? "true" : undefined}>
                  {label}
                </a>
              ))}
            </nav>
            <div className="act">
              <a className="call" href={tel(contact.phone)} aria-label={`Call MEP, ${contact.phone}`}>
                <span className="round">
                  <Icon name="phone" />
                </span>
                <span>
                  <small>Call us</small>
                  <b>{contact.phone}</b>
                </span>
              </a>
              <a className="cta" href="#where" onClick={(e) => goQuote(e)}>
                Get a quote
              </a>
              <button className="menu-btn" type="button" ref={menuBtnRef} aria-expanded={menuOpen} aria-controls="panel" onClick={() => setMenu(!menuOpen)}>
                <svg className="h" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
                <svg className="x" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
                <span>Menu</span>
              </button>
            </div>
          </div>
          <div className="panel" id="panel" role="region" aria-label="Menu" inert={!menuOpen} ref={panelRef}>
            <div className="pin-in">
              <div className="mega">
                <details className="fold">
                  <summary>
                    Philippines <Icon name="chev" />
                  </summary>
                  <h3>Philippines</h3>
                  <ul>{tripList(domestic)}</ul>
                  <a className="all" href="#trips" onClick={() => setMenu(false, false)}>
                    All Philippine trips <Icon name="arrow" />
                  </a>
                </details>
                <div>
                  <details className="fold">
                    <summary>
                      Abroad <Icon name="chev" />
                    </summary>
                    <h3>Abroad</h3>
                    <ul>{tripList(abroad)}</ul>
                    <a className="all" href="#trips" onClick={() => setMenu(false, false)}>
                      All trips abroad <Icon name="arrow" />
                    </a>
                  </details>
                  <nav className="more" aria-label="More">
                    {[
                      ["reels", "Group trips"],
                      ["services", "Services & visas"],
                      ["about", "About us"],
                      ["faq", "FAQ"],
                    ].map(([id, label]) => (
                      <a key={id} href={`#${id}`} onClick={() => setMenu(false, false)}>
                        {label} <Icon name="arrow" />
                      </a>
                    ))}
                  </nav>
                </div>
                <a className="feature" href="#reels" onClick={() => setMenu(false, false)}>
                  <img src="/site-media/hero/fort-santiago-wide.jpg" alt="" loading="lazy" />
                  <div>
                    <small>Group day tours</small>
                    <b>Intramuros &amp; old Manila</b>
                  </div>
                </a>
              </div>
              <div className="reach">
                <a href={tel(contact.phone)}>
                  <Icon name="phone" />
                  <span>
                    Call<small>{contact.phone}</small>
                  </span>
                </a>
                <a href={mobiles[0] ? tel(mobiles[0]) : "#"}>
                  <Icon name="chat" />
                  <span>
                    Text us<small>{mobiles[0]}</small>
                  </span>
                </a>
                <a href={`mailto:${contact.email}`}>
                  <Icon name="mail" />
                  <span>
                    Email<small>{contact.email}</small>
                  </span>
                </a>
                <a className="cta" href="#where" onClick={(e) => goQuote(e)}>
                  Get a group quote <Icon name="arrow" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </header>
      <div className={`scrim${menuOpen ? " on" : ""}`} onClick={() => setMenu(false)} />

      <main>
        <section className="stage" id="top" ref={stageRef}>
          <div className="pin">
            <div className="intro" ref={introRef}>
              <div className="wrap">
                <h1 className="display rise">
                  <span className="l">We plan it.</span>{" "}
                  <span className="l">
                    You just <em>show up.</em>
                  </span>
                </h1>
                <p className="rise d1">{home?.subheadline || "Group trips for companies, schools and families, around the Philippines and abroad, since 2014."}</p>
                <div className="btns rise d2">
                  <a className="btn btn-dark press" href="#where" onClick={(e) => goQuote(e)}>
                    Get a group quote <Icon name="arrow" />
                  </a>
                  <a className="btn btn-line press" href="#trips">
                    See our trips
                  </a>
                </div>
              </div>
            </div>
            <div className="frame" ref={frameRef}>
              {[
                ["atrium", "A tour group sitting on the white stairs of the National Museum atrium while a guide talks", "55% 55%"],
                ["fort-santiago", "The group with umbrellas in front of the old stone gate of Fort Santiago, under a bright blue sky", "50% 62%"],
                ["luneta", "The group posing in front of the Rizal Monument in Manila on a clear day", "50% 55%"],
              ].map(([f, alt, pos], i) => (
                <div className="slide" key={f}>
                  <picture>
                    <source media="(orientation: portrait)" srcSet={`/site-media/hero/${f}-tall.jpg`} />
                    <img className="fill" src={`/site-media/hero/${f}-wide.jpg`} alt={alt} loading={i ? "lazy" : undefined} style={{ objectPosition: pos }} />
                  </picture>
                </div>
              ))}
              <ul className="places" aria-hidden="true">
                <li className="on">
                  <span>National Museum</span>
                </li>
                <li>
                  <span>Fort Santiago</span>
                </li>
                <li>
                  <span>Rizal Park</span>
                </li>
              </ul>
            </div>
            <div className="over" data-show="0.2" data-hide="0.44">
              <div className="wrap">
                <p className="eyebrow">First stop · National Museum of Natural History</p>
                <h2 className="display">We plan it. You enjoy it.</h2>
                <p>A company outing we ran last week. It started with a guide who knows the stories and time to look around.</p>
              </div>
            </div>
            <div className="over" data-show="0.55" data-hide="0.7">
              <div className="wrap">
                <p className="eyebrow">Next · Fort Santiago, Intramuros</p>
                <h2 className="display">Bring the whole office.</h2>
                <p>Then a walk through old Manila. The coach, the guide and every entrance fee were in one quote.</p>
              </div>
            </div>
            <div className="over" data-show="0.81" data-hide="1.01">
              <div className="wrap">
                <p className="eyebrow">Last stop · Rizal Park, Manila</p>
                <h2 className="display">Everyone in the picture.</h2>
                <p>One day, one plan, one price for the whole group. Where should yours go?</p>
              </div>
            </div>
          </div>
        </section>

        <div className="bridge" id="where">
          <div className="wrap">
            <form className={`wbar rise-in${barIn ? " in" : ""}`} ref={barRef} noValidate aria-labelledby="wt" onSubmit={submitBar}>
              <div className="wt">
                <small>Plan a trip</small>
                <b id="wt">Where to next?</b>
              </div>
              <div className="f">
                <label htmlFor="w-where">Where to</label>
                <input id="w-where" ref={whereRef} list="dests" placeholder="Coron, Japan, or not sure yet" autoComplete="off" value={where} onChange={(e) => setWhere(e.target.value)} />
              </div>
              <div className="f">
                <label htmlFor="w-when">When</label>
                <input id="w-when" type="month" min={minMonth} value={when} onChange={(e) => setWhen(e.target.value)} />
              </div>
              <div className="f">
                <span className="lb" id="pax-l">
                  How many (pax)
                </span>
                <div className="step">
                  <button type="button" aria-label="One fewer person" onClick={() => stepPax(-1)}>
                    −
                  </button>
                  <input id="w-pax" inputMode="numeric" aria-labelledby="pax-l" value={pax} onChange={(e) => setPax(e.target.value.replace(/\D/g, "").slice(0, 3))} />
                  <button type="button" aria-label="One more person" onClick={() => stepPax(1)}>
                    +
                  </button>
                </div>
              </div>
              <button className="btn btn-lime press" type="submit">
                Get my quote <Icon name="arrow" />
              </button>
            </form>
            <datalist id="dests">
              {dests.map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
          </div>
        </div>

        <section className="reelsec" id="reels">
          <div className="wrap">
            <div className="after">
              <div className="picks">
                <span>Popular:</span>
                {picks.map((d) => (
                  <button key={d} type="button" className="chip press" aria-pressed={where === d} onClick={() => setWhere(d)}>
                    {d.split(",")[0]}
                  </button>
                ))}
              </div>
              <p className="next" aria-live="polite">
                <b>Next:</b> your name and how to reach you.
              </p>
            </div>
            <GoTogether onQuote={(e) => goQuote(e)} />
          </div>
        </section>

        <section className="sec svcsec" id="services">
          <div className="wrap">
            <div className="sec-hd">
              <div className="rv">
                <p className="eyebrow dk">
                  <span className="n">01</span>What we do
                </p>
                <h2 className="display">One team for the whole trip.</h2>
              </div>
              <p className="rv" style={{ "--i": 1 } as React.CSSProperties}>
                Flights, rooms, tours, visas and the coach to get there. Ask for one thing or all of it, and we quote it together.
              </p>
            </div>
            <div className="bento">{ORDER.filter((k) => byKey.has(k)).map((k, i) => serviceTile(k, i, byKey.get(k)!))}</div>
          </div>
        </section>

        <section className="sec tripsec" id="trips">
          <div className="wrap">
            <div className="sec-hd">
              <div className="rv">
                <p className="eyebrow dk">
                  <span className="n">02</span>Popular right now
                </p>
                <h2 className="display">Trips groups keep booking.</h2>
              </div>
              <p className="rv" style={{ "--i": 1 } as React.CSSProperties}>
                Ready-made itineraries with hotels, transfers and tours sorted. We adjust the dates and size to your group.
              </p>
            </div>
            {featured.length > 0 ? (
              <div className="picks-grid">
                {featured.map((t, i) => (
                  <a key={t.id} className={`card ${i === 0 ? "feat" : "side"} rv`} href="#trips" onClick={(e) => openTrip(t, e)} style={{ "--i": i } as React.CSSProperties}>
                    <div className="ph">
                      <TripImg src={img(t.imageIds[0])} imageId={t.imageIds[0]} />
                      <span className="pills">
                        <span className={i === 0 ? "dk" : undefined}>{t.region === "International" ? "Abroad" : "Philippines"}</span>
                        {t.durationLabel && <span>{t.durationLabel}</span>}
                      </span>
                    </div>
                    <div className="body">
                      <h3>{t.title}</h3>
                      <span className="where">{t.destination}</span>
                      {i === 0 && <p className="hl">{t.summary}</p>}
                      <div className="row">
                        <span className="price">
                          {t.startingPriceCentavos !== undefined ? (
                            <>
                              from<b>{peso(t.startingPriceCentavos)}</b>
                            </>
                          ) : (
                            <b>Ask for a quote</b>
                          )}
                        </span>
                        <span className="arrow-c">
                          <Icon name="arrow" />
                        </span>
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            ) : (
              <p className="empty-trips">New trips are on the way. Tell us where you want to go and we&apos;ll plan it.</p>
            )}
            {trips.length > 0 && (
              <div className="all-trips rv">
                <button type="button" className="btn btn-dark press" onClick={() => setMenu(true)}>
                  See all {trips.length} trips <Icon name="arrow" />
                </button>
              </div>
            )}
          </div>
        </section>

        <section className="sec about" id="about">
          <div className="wrap">
            <div className="collage rv">
              <div className="ph">
                <img src="/site-media/intramuros/mep-team.jpg" alt="Three MEP staff in red company shirts smiling at the camera" loading="lazy" />
              </div>
              <div className="ph">
                <img src="/site-media/mep/zoo-guide-tagaytay.jpg" alt="A guide showing a tour group the aviary" loading="lazy" />
              </div>
              <div className="ph">
                <img src="/site-media/mep/island-arrival.jpg" alt="Guests stepping off a boat and getting a welcome lei on the beach" loading="lazy" style={{ objectPosition: "40% 40%" }} />
              </div>
              <div className="badge">
                Since<b>21 July 2014</b>
              </div>
            </div>
            <div>
              <p className="eyebrow rv">
                <span className="n">03</span>About us
              </p>
              <h2 className="display rv" style={{ "--i": 1 } as React.CSSProperties}>
                The red shirts <em>are us.</em>
              </h2>
              <p className="lede rv" style={{ "--i": 2 } as React.CSSProperties}>
                {about?.body ||
                  "M.E.P. Sabio Travel plans trips from Las Piñas. We tailor tours in the Philippines and abroad, and organise team building, group outings and company events."}
              </p>
              <ul className="facts rv" style={{ "--i": 3 } as React.CSSProperties}>
                <li>
                  <b data-count={years} suppressHydrationWarning>
                    {years}
                  </b>
                  <span>years planning trips</span>
                </li>
                <li>
                  <b data-count="8">8</b>
                  <span>tourism bodies accredit us</span>
                </li>
                <li>
                  <b data-count={services.length || 9}>{services.length || 9}</b>
                  <span>services under one roof</span>
                </li>
              </ul>
              <div className="accr rv" style={{ "--i": 4 } as React.CSSProperties}>
                <p>Accredited regular member of</p>
                <ul className="logos">
                  {ACCR.map(([f, alt]) => (
                    <li key={f}>
                      <img src={`/site-media/accreditation/${f}.png`} alt={alt} loading="lazy" />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section className="sec faqsec" id="faq">
          <div className="wrap">
            <div className="faq-side">
              <p className="eyebrow dk rv">
                <span className="n">04</span>FAQs
              </p>
              <h2 className="display rv" style={{ "--i": 1 } as React.CSSProperties}>
                Questions we get a lot.
              </h2>
              <p className="lead rv" style={{ "--i": 2 } as React.CSSProperties}>
                The quick answers. Anything else, a real person picks up.
              </p>
              <div className="help rv" style={{ "--i": 3 } as React.CSSProperties}>
                <b>Still unsure?</b>
                <p>Call the office or send us your group&apos;s details and we&apos;ll walk you through it.</p>
                <div className="acts">
                  <a className="btn btn-lime press" href={tel(contact.phone)}>
                    <Icon name="phone" /> {contact.phone}
                  </a>
                  <a className="btn btn-line press" href={`mailto:${contact.email}`}>
                    Email us
                  </a>
                </div>
              </div>
            </div>
            <div className="qa-list">
              {FAQ.map(({ q, a }, i) => {
                const open = faqOpen.has(i);
                return (
                  <div key={q} className={`qa rv${open ? " open" : ""}`} style={{ "--i": i } as React.CSSProperties}>
                    <h3>
                      <button
                        type="button"
                        id={`q${i}`}
                        aria-expanded={open}
                        aria-controls={`a${i}`}
                        onClick={() =>
                          setFaqOpen((s) => {
                            const n = new Set(s);
                            if (open) n.delete(i);
                            else n.add(i);
                            return n;
                          })
                        }
                      >
                        {q}
                        <span className="pm">
                          <Icon name="plus" strokeWidth={2} />
                        </span>
                      </button>
                    </h3>
                    <div className="ans" id={`a${i}`} role="region" aria-labelledby={`q${i}`} inert={!open}>
                      <div>
                        <div className="in">
                          {a ?? (
                            <p>
                              Refunds follow the rules of the airline, hotel or supplier. If they approve a refund, we pass it on, less any service fees or costs they don&apos;t return. Email{" "}
                              <a href={`mailto:${contact.email}`}>{contact.email}</a> and the team will review your request and reply within 24 hours.
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="foot" id="contact">
        <div className="wrap">
          <div className="cta-row">
            <h2 className="display rv">
              Where should the group <em>go next?</em>
            </h2>
            <a className="btn btn-lime press rv" style={{ "--i": 1 } as React.CSSProperties} href="#where" onClick={(e) => goQuote(e)}>
              Get a free quote <Icon name="arrow" />
            </a>
          </div>
          <div className="pass rv" aria-label="Visit MEP's office" role="group">
            <div className="pass-main">
              <div className="pass-route">
                <div>
                  <span className="pass-code">YOU</span>
                  <small>Wherever you are</small>
                </div>
                <span className="pass-line" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" />
                  </svg>
                </span>
                <div className="to">
                  <span className="pass-code">MEP</span>
                  <small>Las Piñas office</small>
                </div>
              </div>
              <dl className="pass-fields">
                {gate && (
                  <div>
                    <dt>Gate</dt>
                    <dd>{gate}</dd>
                  </div>
                )}
                <div className="wide">
                  <dt>Address</dt>
                  <dd>
                    <address>{street || contact.address}</address>
                  </dd>
                </div>
                <div>
                  <dt>Call</dt>
                  <dd>
                    <a href={tel(contact.phone)}>{contact.phone}</a>
                  </dd>
                </div>
                {mobiles.length > 0 && (
                  <div>
                    <dt>Text</dt>
                    <dd>
                      {mobiles.map((m, i) => (
                        <span key={m}>
                          {i > 0 && <br />}
                          <a href={tel(m)}>{m}</a>
                        </span>
                      ))}
                    </dd>
                  </div>
                )}
                <div>
                  <dt>Email</dt>
                  <dd>
                    <a href={`mailto:${contact.email}`}>{contact.email}</a>
                  </dd>
                </div>
              </dl>
              <div className="pass-actions">
                <a className="btn btn-char press" href="https://www.google.com/maps/dir/?api=1&destination=14.461188,120.993982" target="_blank" rel="noopener noreferrer">
                  Get directions <Icon name="arrow" />
                </a>
                <a className="btn btn-line press" href={tel(contact.phone)}>
                  Call the office
                </a>
                <div className="social">
                    <a href={contact.facebookUrl || MEP_FACEBOOK} target="_blank" rel="noopener noreferrer" aria-label="MEP on Facebook">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                      </svg>
                    </a>
                    <a href="https://www.instagram.com/mepsabiotravel_/" target="_blank" rel="noopener noreferrer" aria-label="MEP on Instagram">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="2" y="2" width="20" height="20" rx="5" />
                        <path d="M16 11.4A4 4 0 1 1 12.6 8 4 4 0 0 1 16 11.4zM17.5 6.5h.01" />
                      </svg>
                    </a>
                    <a href="https://www.youtube.com/channel/UCfj2L9G02CAO88DvlRDwqeg" target="_blank" rel="noopener noreferrer" aria-label="MEP on YouTube">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M2.5 17a24 24 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.6 49.6 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24 24 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.6 49.6 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
                        <path d="m10 15 5-3-5-3z" />
                      </svg>
                    </a>
                  </div>
              </div>
            </div>
            <div className="pass-stub">
              <div className="pass-map">
                <iframe
                  title="Map showing MEP Sabio Travel's office in Pulang Lupa Dos, Las Piñas City"
                  src="https://www.openstreetmap.org/export/embed.html?bbox=120.990482%2C14.458688%2C120.997482%2C14.463688&layer=mapnik"
                  loading="lazy"
                  tabIndex={-1}
                />
                <span className="pass-pin" aria-hidden="true">
                  <span className="pass-pin-dot" />
                  <span className="pass-pin-tag">MEP</span>
                </span>
              </div>
              <a className="osm-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
                © OpenStreetMap
              </a>
            </div>
          </div>
          <nav className="explore" aria-label="Explore">
            <a href="#services">What we do</a>
            <a href="#trips">Tour packages</a>
            <a href="#about">About us</a>
            <a href="#faq">FAQs</a>
            <a href="#where" onClick={(e) => goQuote(e, "visa")}>
              Visa assistance
            </a>
            <a href="#reels">Gallery</a>
          </nav>
          <div className="legal">
            <a className="logo" href="#top">
              <img src="/brand/mep-logo-horizontal.png" alt="M.E.P. Sabio Travel, back to top" />
            </a>
            <span suppressHydrationWarning>
              © {new Date().getFullYear()} MEP Sabio Travel Services · <a href="/team/">TravelOS for MEP staff</a>
            </span>
          </div>
        </div>
      </footer>

      <QuoteSheet key={sheetKey} target={target} services={services} inclusionsFallback={stdInclusions} onClosed={() => setTarget(null)} />
    </div>
  );
}
