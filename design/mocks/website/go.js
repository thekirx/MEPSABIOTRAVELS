/* "Go together." section: drifting gallery of clips and photos. Renders into #go before the page's own script runs,
   so the [data-quote] buttons it creates get the page's quote handler. */
(() => {
  const root = document.getElementById("go"); if (!root) return;
  const V = "media/intramuros/video/", P = "media/mep/";
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pin = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';
  const play = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>';
  const pause = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>';
  const arrow = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  const items = [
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
  const tile = (it, i, dup) => `<button type="button" class="media" data-i="${i}" style="--ar:${it.v ? "9 / 16" : it.ar}" ${dup ? 'tabindex="-1" aria-hidden="true"' : `aria-label="${it.v ? "Play clip" : "Open photo"}: ${it.cap}"`}>
    ${it.v ? `<video muted playsinline loop preload="none" poster="${V}${it.v}.jpg" src="${V}${it.v}.mp4"></video><span class="vid glass" aria-hidden="true">${play}</span>`
           : `<img src="${P}${it.p}.jpg" alt="" loading="lazy" style="object-position:${it.pos || "50% 50%"}">`}<span class="tag glass" aria-hidden="true">${pin}${it.cap}</span></button>`;
  const rowA = items.filter((_, i) => i % 2 === 0), rowB = items.filter((_, i) => i % 2 === 1);
  const row = (arr, rev, dur) => `<div class="row${rev ? " rev" : ""}" style="--dur:${dur}s">${[...arr, ...arr].map((it, j) => tile(it, items.indexOf(it), j >= arr.length)).join("")}</div>`;

  root.innerHTML = `
    <div class="go-hd">
      <div><p class="eyebrow">Filmed and shot on MEP trips</p><h2 class="display">Go <em>together.</em></h2></div>
      <p class="go-lede">Clips and photos from groups we've taken places. Hover to hold the rows still, tap any one to see it big.</p>
    </div>
    <div class="pane" id="go-gallery" role="region" aria-label="Photos and clips from MEP trips">
      <div class="drift full" id="go-drift">${row(rowA, false, 90)}${row(rowB, true, 110)}</div>
      <div class="drift-ctl"><button type="button" id="go-dp" aria-label="Pause the moving gallery">${pause}</button><span id="go-dpl">Moving slowly. Pause any time.</span></div>
    </div>
    <div class="go-cta"><a class="btn btn-lime press" href="#where" data-quote>Plan our group trip ${arrow}</a><a class="btn btn-line press" href="#trips">See all trips</a></div>`;

  /* Clips in the rows play only while on screen, never with Reduce motion */
  const vio = new IntersectionObserver((es) => es.forEach((e) => { const v = e.target; e.isIntersecting && !still ? v.play().catch(() => {}) : v.pause(); }), { threshold: 0.35 });
  root.querySelectorAll("#go-gallery video").forEach((v) => { v.preload = "metadata"; vio.observe(v); });

  /* ---------- Gallery ---------- */
  const dp = root.querySelector("#go-dp"), drift = root.querySelector("#go-drift");
  const setDrift = (on) => { drift.classList.toggle("paused", on); dp.innerHTML = on ? play : pause; dp.setAttribute("aria-label", on ? "Play the moving gallery" : "Pause the moving gallery");
    root.querySelector("#go-dpl").textContent = on ? "Paused." : "Moving slowly. Pause any time."; };
  dp.addEventListener("click", () => setDrift(!drift.classList.contains("paused")));
  if (still) setDrift(true);

  /* ---------- Viewer (gallery tiles) ---------- */
  const lb = document.createElement("dialog"); lb.className = "go-lb"; lb.setAttribute("aria-label", "Photo and video viewer");
  lb.innerHTML = `<div class="st"></div>
    <button class="x glass" type="button" data-lb="close" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
    <button class="nv p glass" type="button" data-lb="-1" aria-label="Previous"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg></button>
    <button class="nv n glass" type="button" data-lb="1" aria-label="Next"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg></button>
    <div class="meta"><span class="tag glass"></span><span class="count"></span></div>`;
  document.body.appendChild(lb);
  const st = lb.querySelector(".st"); let cur = 0;
  const render = () => { const it = items[cur]; st.innerHTML = it.v ? `<video src="${V}${it.v}.mp4" poster="${V}${it.v}.jpg" controls playsinline autoplay muted loop></video>` : `<img src="${P}${it.p}.jpg" alt="${it.cap}">`;
    lb.querySelector(".tag").innerHTML = pin + it.cap; lb.querySelector(".count").textContent = `${cur + 1} / ${items.length}`; };
  const close = () => { lb.classList.add("closing"); setTimeout(() => { lb.close(); lb.classList.remove("closing"); st.innerHTML = ""; }, still ? 0 : 150); };
  const step = (d) => { cur = (cur + d + items.length) % items.length; render(); };
  root.addEventListener("click", (e) => { const t = e.target.closest("button.media"); if (!t) return; cur = +t.dataset.i; render(); lb.showModal(); });
  lb.addEventListener("click", (e) => { const b = e.target.closest("[data-lb]"); if (b) b.dataset.lb === "close" ? close() : step(+b.dataset.lb); else if (e.target === lb || e.target === st) close(); });
  lb.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
  lb.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); });
  let sx = null; lb.addEventListener("pointerdown", (e) => (sx = e.clientX)); lb.addEventListener("pointerup", (e) => { if (sx !== null && Math.abs(e.clientX - sx) > 50) step(e.clientX < sx ? 1 : -1); sx = null; });

})();
