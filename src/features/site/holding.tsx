import Link from "next/link";
/** Temporary client-facing front page at "/". The full website replaces it. */
export function SiteHolding() {
  return (
    <main className="site-holding">
      <div className="site-holding-bar">
        {/* The logo file has a charcoal background baked in, so it only sits on charcoal. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/mep-logo-horizontal.png" alt="MEP Sabio Travel" width={210} height={48} />
      </div>
      <section className="site-holding-body">
        <p className="site-holding-eyebrow">Preview</p>
        <h1>Our new website is on its way.</h1>
        <p>
          Trips, group tours and quotes will live here. Until then, reach us at{" "}
          <a href="tel:+63288870943">(02) 8887-0943</a> or{" "}
          <a href="mailto:reservations@meptravel.com">reservations@meptravel.com</a>.
        </p>
        <Link className="site-holding-team" href="/team/">
          MEP team? Open TravelOS
        </Link>
      </section>
    </main>
  );
}
