"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AgencyLogo } from "@/components/agency-logo";
import { useTravelStore } from "@/store";
import { useTour } from "@/features/tour/tour";

/**
 * The client demo's front door. A greeting that asks "walkthrough or explore?".
 * The walkthrough is three short slides, then the guided tour inside the app.
 */
const slides = [
  {
    tag: "How it works",
    title: "From first message to trip home, in one place",
    body: "Today a trip lives in Messenger, email, a Google Sheet and someone's memory. TravelOS keeps every step together, so nothing gets lost when someone is away.",
    flow: [
      ["Inquiry", "Email, Messenger, Viber, walk-in"],
      ["Quote", "Flights, insurance, your markup"],
      ["Client says yes", "Approves and pays a deposit"],
      ["Trip", "Tickets, hotels, next step"],
      ["Payments & visas", "Who owes, which papers are missing"],
    ],
  },
  {
    tag: "Two accounts",
    title: "The owner sees the business. Staff see their work.",
    body: "Everyone signs in with their own account. You can switch between them in this demo.",
    accounts: [
      [
        "Owner",
        [
          "Monthly sales, compared with any month",
          "Sets the markup for each customer",
          "Approves low prices and cash advances",
          "Runs payroll and commission",
        ],
      ],
      [
        "Staff",
        [
          "Today's jobs, with one next step each",
          "Builds quotes and sends them for approval",
          "Sees costs only on their own quotes",
          "Sees their own pay and commission",
        ],
      ],
    ],
  },
  {
    tag: "Next",
    title: "Now let's walk through it",
    body: "We'll open the real screens and point at what matters, one step at a time. Use Next or your arrow keys. You can close the tour any time and look around on your own.",
  },
] as const;

export function Welcome() {
  const router = useRouter(),
    start = useTour((t) => t.start),
    s = useTravelStore();
  // -1 = greeting with the choice; 0.. = presentation slides.
  const [at, setAt] = useState(-1);
  const headRef = useRef<HTMLHeadingElement>(null);

  const enterApp = (tour: boolean) => {
    // The demo opens as the owner, so every screen in the tour is visible.
    const owner = s.agents.find((a) => a.role === "Owner");
    if (owner && s.currentAgentId !== owner.id) s.setCurrentAgent(owner.id);
    router.push("/team/dashboard");
    // Step 1 of the tour is a welcome card; the slides already did that.
    if (tour) start(1);
  };

  useEffect(() => {
    headRef.current?.focus({ preventScroll: true });
  }, [at]);

  useEffect(() => {
    if (at < 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight")
        at === slides.length - 1 ? enterApp(true) : setAt(at + 1);
      else if (e.key === "ArrowLeft") setAt(at - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const slide = at >= 0 ? slides[at] : null;
  return (
    <div className="welcome">
      <header className="welcome-bar">
        <AgencyLogo compact />
        <span className="demo">
          CLIENT DEMO <span>— sample data, nothing is real</span>
        </span>
      </header>

      {!slide ? (
        <main className="welcome-main greet" aria-labelledby="welcome-title">
          <p className="welcome-eyebrow">Optrizo TravelOS · prepared for</p>
          <h1 id="welcome-title" ref={headRef} tabIndex={-1}>
            Welcome, {s.hydrated ? s.settings.agencyName : "MEP Sabio Travel"}
          </h1>
          <p className="welcome-lead">
            This is your team portal: every inquiry, quote, trip, payment and
            visa in one place, built around how your agency already works.
          </p>
          <div className="welcome-photos" aria-hidden>
            <img
              src="/demo/photo-group-korea.jpg"
              alt=""
              width={140}
              height={140}
            />
            <img src="/demo/photo-namsan.jpg" alt="" width={140} height={140} />
            <img src="/demo/photo-hanbok.jpg" alt="" width={140} height={140} />
          </div>
          <p className="welcome-ask">How would you like to start?</p>
          <div className="welcome-choices">
            <button
              type="button"
              className="welcome-choice primary"
              onClick={() => setAt(0)}
            >
              <b>Show me around</b>
              <span>
                A short intro, then a guided walkthrough · about 5 min
              </span>
            </button>
            <button
              type="button"
              className="welcome-choice"
              onClick={() => enterApp(false)}
            >
              <b>Let me explore on my own</b>
              <span>Go straight in. The tour button stays at the top.</span>
            </button>
          </div>
        </main>
      ) : (
        <main
          className="welcome-main slide"
          aria-labelledby="slide-title"
          aria-live="polite"
        >
          <p className="welcome-eyebrow">
            {slide.tag} · {at + 1} of {slides.length}
          </p>
          <h1 id="slide-title" ref={headRef} tabIndex={-1}>
            {slide.title}
          </h1>
          <p className="welcome-lead">{slide.body}</p>
          {"flow" in slide && (
            <ol className="welcome-flow">
              {slide.flow.map(([t, d], i) => (
                <li key={t}>
                  <span className="n">{i + 1}</span>
                  <b>{t}</b>
                  <span>{d}</span>
                </li>
              ))}
            </ol>
          )}
          {"accounts" in slide && (
            <div className="welcome-accounts">
              {slide.accounts.map(([who, list]) => (
                <section key={who} className={who === "Owner" ? "own" : ""}>
                  <h2>{who}</h2>
                  <ul>
                    {list.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
          <div className="welcome-nav">
            <button
              type="button"
              className="welcome-back"
              onClick={() => setAt(at - 1)}
            >
              Back
            </button>
            <div className="welcome-dots" aria-hidden>
              {slides.map((_, i) => (
                <i key={i} className={i <= at ? "on" : ""} />
              ))}
            </div>
            {at === slides.length - 1 ? (
              <button
                type="button"
                className="btn lime"
                onClick={() => enterApp(true)}
              >
                Start the walkthrough
              </button>
            ) : (
              <button
                type="button"
                className="btn lime"
                onClick={() => setAt(at + 1)}
              >
                Next
              </button>
            )}
          </div>
          <button
            type="button"
            className="linkish welcome-skip"
            onClick={() => enterApp(false)}
          >
            Skip and explore on my own
          </button>
        </main>
      )}
    </div>
  );
}
