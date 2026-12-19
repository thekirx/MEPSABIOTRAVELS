"use client";
import { useEffect, useRef, useState } from "react";
import type { PublicPackage } from "@/domain/website";
import type { ServiceKey, SiteService } from "@/domain/types";
import { useTravelStore } from "@/store";
import { Icon } from "./icons";
import { TripImg, peso } from "./trip-img";

/** What the sheet is about: one published trip, or a general request from the "Where to next?" bar. */
export type QuoteTarget =
  | { kind: "trip"; pkg: PublicPackage; src: string; imageId?: string }
  | { kind: "general"; destination: string; month: string; pax: number; service?: ServiceKey };

const thisMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
const nextMonths = (n: number) => {
  const d = new Date();
  d.setMonth(d.getMonth() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `web-${Date.now()}-${Math.random()}`);

type Errs = Partial<Record<"name" | "contact" | "dest" | "pax" | "month" | "form", string>>;

/**
 * Trip details plus the quote form, in one sheet. Desktop: centred modal. Phone: bottom sheet you can drag down.
 * Sending creates a website inquiry in TravelOS through the store's submitWebsiteInquiry bridge.
 */
export function QuoteSheet({
  target,
  services,
  inclusionsFallback,
  onClosed,
}: {
  target: QuoteTarget | null;
  services: SiteService[];
  inclusionsFallback: string[];
  onClosed: () => void;
}) {
  const dlg = useRef<HTMLDialogElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const submit = useTravelStore((s) => s.submitWebsiteInquiry);
  const [closing, setClosing] = useState(false);
  const [errs, setErrs] = useState<Errs>({});
  const [done, setDone] = useState<{ ref: string; who: string } | null>(null);
  // The parent gives every request a new key, so the form starts fresh from its target.
  const [f, setF] = useState(() => ({
    name: "",
    email: "",
    mobile: "",
    dates: "",
    message: "",
    pax: target?.kind === "general" ? String(target.pax || 2) : "2",
    dest: target?.kind === "general" ? target.destination : (target?.pkg.destination ?? ""),
    service: target?.kind === "general" ? (target.service ?? "tours") : "tours",
    month: target?.kind === "general" && target.month ? target.month : nextMonths(2),
  }));
  const [sid] = useState(newId);
  const reduce = useRef(false);
  const successRef = useRef<HTMLDivElement>(null);

  // Open as soon as there is something to show.
  useEffect(() => {
    reduce.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const d = dlg.current;
    if (d && target && !d.open) d.showModal();
  }, [target]);

  useEffect(() => {
    if (done) successRef.current?.focus();
  }, [done]);

  const close = () => {
    const d = dlg.current;
    if (!d?.open || closing) return;
    const finish = () => {
      d.close();
      setClosing(false);
      d.style.removeProperty("--drag");
      onClosed();
    };
    if (reduce.current) return finish();
    setClosing(true);
    setTimeout(finish, 300);
  };

  /* Drag the grabber down to dismiss (phones): 1:1 tracking, rubber-band upward, a quick flick is enough. */
  const drag = useRef({ y0: 0, dy: 0, on: false, hist: [] as [number, number][] });
  const onDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { y0: e.clientY, dy: 0, on: true, hist: [[performance.now(), 0]] };
    dlg.current?.setAttribute("data-dragging", "1");
  };
  const onMove = (e: React.PointerEvent) => {
    const g = drag.current;
    if (!g.on) return;
    const raw = e.clientY - g.y0;
    g.dy = raw >= 0 ? raw : -((-raw * 60) / (60 + -raw));
    dlg.current?.style.setProperty("--drag", g.dy + "px");
    g.hist.push([performance.now(), raw]);
    if (g.hist.length > 5) g.hist.shift();
  };
  const onUp = () => {
    const g = drag.current;
    if (!g.on) return;
    g.on = false;
    dlg.current?.removeAttribute("data-dragging");
    const [ta, ya] = g.hist[0], [tb, yb] = g.hist[g.hist.length - 1];
    const v = (yb - ya) / Math.max(1, tb - ta);
    const h = dlg.current?.getBoundingClientRect().height ?? 1;
    if (g.dy > h * 0.3 || v > 0.11) close();
    else dlg.current?.style.setProperty("--drag", "0px");
  };

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }));
  const general = target?.kind === "general";

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    const v: Errs = {};
    const email = f.email.trim(), mobile = f.mobile.trim();
    if (f.name.trim().length < 2) v.name = "Please enter your name.";
    if (!email && !mobile) v.contact = "Please enter an email or mobile number so we can reply.";
    else if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) v.contact = "Please check your email address.";
    if (general && !f.dest.trim()) v.dest = "Tell us where you'd like to go.";
    const pax = Number(f.pax);
    if (!Number.isInteger(pax) || pax < 1 || pax > 100) v.pax = "Number of travelers must be between 1 and 100.";
    if (!f.month || f.month < thisMonth()) v.month = "Choose the month you'd like to travel.";
    setErrs(v);
    const first = Object.keys(v)[0];
    if (first) {
      const name = first === "contact" ? "email" : first;
      (e.currentTarget as HTMLFormElement).querySelector<HTMLElement>(`[name="${name}"]`)?.focus();
      return;
    }
    try {
      const r = submit({
        submissionId: sid,
        name: f.name,
        email,
        phone: mobile,
        travelers: pax,
        travelMonth: f.month,
        travelDates: f.dates,
        message: f.message,
        ...(target.kind === "trip" ? { sitePackageId: target.pkg.id } : { destination: f.dest, service: f.service as ServiceKey }),
      });
      setDone({ ref: r.ref, who: f.name.trim().split(/\s+/)[0] });
    } catch (err) {
      setErrs({ form: err instanceof Error ? err.message : "Something went wrong. Please try again." });
    }
  };

  const pkg = target?.kind === "trip" ? target.pkg : undefined;
  const inv = (k: keyof Errs) => (errs[k] ? true : undefined);

  return (
    <dialog
      ref={dlg}
      data-sheet=""
      data-closing={closing ? "1" : ""}
      aria-label={pkg ? pkg.title : "Get a group quote"}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="grabber" aria-hidden="true" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />
      <div className="sheet-scroll" ref={scroller}>
        <button className="sheet-x btn" type="button" aria-label="Close" onClick={close}>
          <Icon name="close" />
        </button>
        {pkg && target?.kind === "trip" ? (
          <div className="sheet-grid">
            <div className="sheet-media ph">
              <TripImg src={target.src} imageId={target.imageId} alt={pkg.title} wide />
            </div>
            <div className="sheet-body">
              <p className="sheet-kicker">
                {pkg.destination} · {pkg.durationLabel}
              </p>
              <h2 className="sheet-title">{pkg.title}</h2>
              <p className="sheet-summary">{pkg.summary}</p>
              {pkg.startingPriceCentavos !== undefined && (
                <p className="sheet-price">
                  From <b className="num">{peso(pkg.startingPriceCentavos)}</b> per person
                </p>
              )}
              {pkg.highlights.length > 0 && (
                <>
                  <h3>Highlights</h3>
                  <ul className="ticks">{pkg.highlights.map((x) => <li key={x}>{x}</li>)}</ul>
                </>
              )}
              {pkg.itinerary.length > 0 && (
                <>
                  <h3>Day by day</h3>
                  <ol className="days">{pkg.itinerary.map((x, i) => <li key={i}>{x}</li>)}</ol>
                </>
              )}
              <h3>Included</h3>
              <ul className="ticks">{(pkg.inclusions.length ? pkg.inclusions : inclusionsFallback).map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
          </div>
        ) : (
          <div className="sheet-body sheet-intro">
            <p className="sheet-kicker">Plan a trip</p>
            <h2 className="sheet-title">Get a group quote</h2>
            <p className="sheet-summary">Free, with no commitment. Our team sends a full plan with flights, hotel, tours and insurance. Nothing is booked until you approve it.</p>
          </div>
        )}
        <section className="sheet-form">
          {!done ? (
            <>
              <h3>{pkg ? "Request a quote for this trip" : "Where should we send your quote?"}</h3>
              <form className="qform" noValidate onSubmit={send}>
                {errs.form && (
                  <p className="err form-err" role="alert">
                    {errs.form}
                  </p>
                )}
                <div className="row2">
                  <div className="field">
                    <label htmlFor="q-name">Your name</label>
                    <input id="q-name" name="name" autoComplete="name" placeholder="Juan dela Cruz" value={f.name} onChange={set("name")} aria-invalid={inv("name")} />
                    {errs.name && <span className="err">{errs.name}</span>}
                  </div>
                  <div className="field">
                    <label htmlFor="q-pax">Travelers</label>
                    <input id="q-pax" name="pax" type="number" inputMode="numeric" min={1} max={100} value={f.pax} onChange={set("pax")} aria-invalid={inv("pax")} />
                    {errs.pax && <span className="err">{errs.pax}</span>}
                  </div>
                </div>
                <div className="row2">
                  <div className="field">
                    <label htmlFor="q-email">Email</label>
                    <input id="q-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={f.email} onChange={set("email")} aria-invalid={inv("contact")} />
                  </div>
                  <div className="field">
                    <label htmlFor="q-mobile">Mobile</label>
                    <input id="q-mobile" name="mobile" type="tel" autoComplete="tel" placeholder="0917 000 0000" value={f.mobile} onChange={set("mobile")} aria-invalid={inv("contact")} />
                  </div>
                </div>
                {errs.contact && <span className="err">{errs.contact}</span>}
                {general && (
                  <div className="row2">
                    <div className="field">
                      <label htmlFor="q-dest">Where to?</label>
                      <input id="q-dest" name="dest" placeholder="Cebu, Japan, a company outing…" value={f.dest} onChange={set("dest")} aria-invalid={inv("dest")} />
                      {errs.dest && <span className="err">{errs.dest}</span>}
                    </div>
                    <div className="field">
                      <label htmlFor="q-service">Service</label>
                      <select id="q-service" name="service" value={f.service} onChange={set("service")}>
                        {services.map((s) => (
                          <option key={s.key} value={s.key}>
                            {s.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
                <div className="row2">
                  <div className="field">
                    <label htmlFor="q-month">Month of travel</label>
                    <input id="q-month" name="month" type="month" min={thisMonth()} value={f.month} onChange={set("month")} aria-invalid={inv("month")} />
                    {errs.month && <span className="err">{errs.month}</span>}
                  </div>
                  <div className="field">
                    <label htmlFor="q-dates">
                      Exact dates <span className="note">(optional)</span>
                    </label>
                    <input id="q-dates" name="dates" placeholder="Long weekend, flexible" value={f.dates} onChange={set("dates")} />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="q-msg">
                    Anything we should know? <span className="note">(optional)</span>
                  </label>
                  <textarea id="q-msg" name="message" placeholder="Budget, hotel preferences, seniors or kids in the group…" value={f.message} onChange={set("message")} />
                </div>
                <button className="btn btn-primary press" type="submit">
                  Send request <Icon name="arrow" />
                </button>
                <p className="note">We reply during office hours with a full quote. Nothing is booked or charged until you approve it.</p>
              </form>
            </>
          ) : (
            <div className="success" tabIndex={-1} ref={successRef} aria-live="polite">
              <span className="success-mark">
                <Icon name="check" />
              </span>
              <h3>Thanks, {done.who}. Your request is in.</h3>
              <p>
                Reference <b className="num">{done.ref}</b>. A member of our team will send your quote during office hours.
              </p>
              <p className="demo-note">
                Demo: this request is now a new inquiry in TravelOS. <a href="/team/inquiries/?stage=New%20Inquiry">Open TravelOS inquiries</a>
              </p>
              <button className="btn btn-line press" type="button" onClick={close}>
                Done
              </button>
            </div>
          )}
        </section>
      </div>
    </dialog>
  );
}
