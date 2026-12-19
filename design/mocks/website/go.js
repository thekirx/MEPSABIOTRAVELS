/* "Go together." section: Stories / Gallery switch. Renders into #go before the page's own script runs,
   so the [data-quote] buttons it creates get the page's quote handler. */
(() => {
  const root = document.getElementById("go"); if (!root) return;
  const V = "media/intramuros/video/", P = "media/mep/";
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pin = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';
  const play = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>';
  const pause = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>';
  const icStories = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="6" y="3" width="12" height="18" rx="3"/><path d="M9 7h6"/></svg>';
  const icGallery = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="8" height="7" rx="2"/><rect x="13" y="4" width="8" height="7" rx="2"/><rect x="3" y="13" width="8" height="7" rx="2"/><rect x="13" y="13" width="8" height="7" rx="2"/></svg>';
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
  const find = (id) => items.find((it) => it.v === id || it.p === id);
  const thumb = (it) => (it.v ? `${V}${it.v}.jpg` : `${P}${it.p}.jpg`);
  const sets = [
    { name: "Intramuros", blurb: "A company day out in old Manila: the museum, Fort Santiago and Rizal Park, with a guide and one coach.", ids: ["luneta", "steps-cheer", "atrium-crowd", "museum-steps", "kalesa-ride"] },
    { name: "Morocco", blurb: "Film sets at Atlas Studios and a camel trek over the dunes, with flights and visas sorted.", ids: ["atlas-studios-group", "desert-camels"] },
    { name: "Events", blurb: "Year-end parties, seminars and themed nights. We book the venue, the show and the ride home.", ids: ["year-end-party", "mariachi-night", "company-seminar", "cinema-group"] },
    { name: "Team building", blurb: "Games and hosting by the MEP team in red, with the venue and food arranged.", ids: ["team-building-hosts", "zoo-guide-tagaytay"] },
    { name: "Islands", blurb: "Boat transfers, a welcome on the beach and dinner by the water.", ids: ["island-arrival", "romblon-group", "beach-dinner"] },
    { name: "Macau", blurb: "Old streets and new towers, a short flight from Manila.", ids: ["macau-street"] },
  ].map((s) => ({ ...s, items: s.ids.map(find) }));

  const tile = (it, i, dup) => `<button type="button" class="media" data-i="${i}" style="--ar:${it.v ? "9 / 16" : it.ar}" ${dup ? 'tabindex="-1" aria-hidden="true"' : `aria-label="${it.v ? "Play clip" : "Open photo"}: ${it.cap}"`}>
    ${it.v ? `<video muted playsinline loop preload="none" poster="${V}${it.v}.jpg" src="${V}${it.v}.mp4"></video><span class="vid glass" aria-hidden="true">${play}</span>`
           : `<img src="${P}${it.p}.jpg" alt="" loading="lazy" style="object-position:${it.pos || "50% 50%"}">`}<span class="tag glass" aria-hidden="true">${pin}${it.cap}</span></button>`;
  const rowA = items.filter((_, i) => i % 2 === 0), rowB = items.filter((_, i) => i % 2 === 1);
  const row = (arr, rev, dur) => `<div class="row${rev ? " rev" : ""}" style="--dur:${dur}s">${[...arr, ...arr].map((it, j) => tile(it, items.indexOf(it), j >= arr.length)).join("")}</div>`;

  root.innerHTML = `
    <div class="go-hd">
      <div><p class="eyebrow">Filmed and shot on MEP trips</p><h2 class="display">Go <em>together.</em></h2></div>
      <div class="seg" role="tablist" aria-label="How to view" data-on="stories">
        <button type="button" role="tab" id="go-t-stories" aria-controls="go-stories" aria-selected="true">${icStories}Stories</button>
        <button type="button" role="tab" id="go-t-gallery" aria-controls="go-gallery" aria-selected="false" tabindex="-1">${icGallery}Gallery</button>
      </div>
    </div>
    <div class="pane" id="go-stories" role="tabpanel" aria-labelledby="go-t-stories">
      <div class="stories">
        <div class="story-copy">
          <ul class="bubbles" aria-label="Trips">${sets.map((s, i) => `<li><button type="button" data-s="${i}" aria-current="${i === 0}"><span class="ring"><img src="${thumb(s.items[0])}" alt=""></span>${s.name}</button></li>`).join("")}</ul>
          <h3 id="go-name"></h3><p id="go-blurb"></p>
        </div>
        <div class="player" id="go-player" aria-roledescription="story" aria-label="Trip story">
          <div class="bars" id="go-bars"></div>
          <div class="who"><img src="mep-logo-horizontal.png" alt=""><span id="go-who"></span></div>
          <button class="pp glass" id="go-pp" type="button" aria-label="Pause">${pause}</button>
          <div id="go-frames"></div>
          <button class="tap l" type="button" aria-label="Previous"></button><button class="tap r" type="button" aria-label="Next"></button>
          <div class="cap"><span class="tag glass" id="go-cap"></span><a class="btn btn-lime press" href="#where" data-quote>Ask about this</a></div>
        </div>
      </div>
    </div>
    <div class="pane" id="go-gallery" role="tabpanel" aria-labelledby="go-t-gallery" hidden>
      <div class="drift full" id="go-drift">${row(rowA, false, 90)}${row(rowB, true, 110)}</div>
      <div class="drift-ctl"><button type="button" id="go-dp" aria-label="Pause the moving gallery">${pause}</button><span id="go-dpl">Moving slowly. Hover to hold, tap any one to see it big.</span></div>
    </div>
    <div class="go-cta"><a class="btn btn-lime press" href="#where" data-quote>Plan our group trip ${arrow}</a><a class="btn btn-line press" href="#trips">See all trips</a></div>`;

  /* ---------- Switch ---------- */
  const seg = root.querySelector(".seg"), tabs = [...seg.querySelectorAll("[role=tab]")];
  const panes = { stories: root.querySelector("#go-stories"), gallery: root.querySelector("#go-gallery") };
  const vio = new IntersectionObserver((es) => es.forEach((e) => { const v = e.target; e.isIntersecting && !still ? v.play().catch(() => {}) : v.pause(); }), { threshold: 0.35 });
  let galleryReady = false;
  const show = (key, focus) => {
    seg.dataset.on = key;
    tabs.forEach((t) => { const on = t.id === "go-t-" + key; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
    Object.entries(panes).forEach(([k, p]) => (p.hidden = k !== key));
    if (key === "gallery" && !galleryReady) { galleryReady = true; panes.gallery.querySelectorAll("video").forEach((v) => { v.preload = "metadata"; vio.observe(v); }); }
    storyActive = key === "stories"; setPaused(!storyActive || userPaused || still || !onScreen);
  };
  tabs.forEach((t) => t.addEventListener("click", () => show(t.id.slice(5))));
  seg.addEventListener("keydown", (e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); show(seg.dataset.on === "stories" ? "gallery" : "stories", true); } });

  /* ---------- Stories ---------- */
  const frames = root.querySelector("#go-frames"), bars = root.querySelector("#go-bars"), pp = root.querySelector("#go-pp");
  let s = 0, k = 0, paused = false, userPaused = false, storyActive = true, onScreen = false, t0 = 0, elapsed = 0;
  const dur = (it) => (it.v ? 6000 : 4500);
  const vidAt = (i) => frames.children[i]?.querySelector("video");
  const load = (si) => {
    s = si; const set = sets[s];
    root.querySelectorAll(".bubbles button").forEach((b) => b.setAttribute("aria-current", +b.dataset.s === s));
    root.querySelector("#go-name").textContent = set.name; root.querySelector("#go-blurb").textContent = set.blurb; root.querySelector("#go-who").textContent = set.name;
    bars.innerHTML = set.items.map(() => "<span><i></i></span>").join("");
    frames.innerHTML = set.items.map((it) => `<div class="fr">${it.v ? `<video muted playsinline preload="metadata" poster="${V}${it.v}.jpg" src="${V}${it.v}.mp4"></video>` : `<img src="${P}${it.p}.jpg" alt="${it.cap}" style="object-position:${it.pos || "50% 50%"}">`}</div>`).join("");
    go(0);
  };
  const go = (i) => {
    const set = sets[s]; k = i; elapsed = 0; t0 = performance.now();
    [...frames.children].forEach((f, j) => { f.classList.toggle("on", j === k); const v = f.querySelector("video"); if (v) { if (j === k) { v.currentTime = 0; if (!paused) v.play().catch(() => {}); } else v.pause(); } });
    [...bars.children].forEach((b, j) => (b.firstChild.style.scale = j < k ? "1 1" : "0 1"));
    root.querySelector("#go-cap").innerHTML = pin + set.items[k].cap;
  };
  const next = () => (k < sets[s].items.length - 1 ? go(k + 1) : load((s + 1) % sets.length));
  const prev = () => (k > 0 ? go(k - 1) : load((s - 1 + sets.length) % sets.length));
  const tick = (now) => {
    if (!paused) { const p = Math.min(1, (elapsed + now - t0) / dur(sets[s].items[k])); bars.children[k].firstChild.style.scale = `${p} 1`; if (p >= 1) next(); }
    requestAnimationFrame(tick);
  };
  function setPaused(on) {
    if (on === paused) return; const now = performance.now();
    if (on) elapsed += now - t0; else t0 = now; paused = on;
    const v = vidAt(k); if (v) on ? v.pause() : v.play().catch(() => {});
  }
  const paintPP = () => { pp.innerHTML = userPaused ? play : pause; pp.setAttribute("aria-label", userPaused ? "Play" : "Pause"); };
  pp.addEventListener("click", () => { userPaused = !userPaused; paintPP(); setPaused(userPaused || !onScreen); });
  root.querySelector(".tap.r").addEventListener("click", next);
  root.querySelector(".tap.l").addEventListener("click", prev);
  root.querySelectorAll(".bubbles button").forEach((b) => b.addEventListener("click", () => load(+b.dataset.s)));
  if (still) { userPaused = true; paintPP(); }
  paused = true; load(0);
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; setPaused(!storyActive || userPaused || !onScreen); }, { threshold: 0.4 }).observe(root.querySelector("#go-player"));
  requestAnimationFrame(tick);

  /* ---------- Gallery ---------- */
  const dp = root.querySelector("#go-dp"), drift = root.querySelector("#go-drift");
  const setDrift = (on) => { drift.classList.toggle("paused", on); dp.innerHTML = on ? play : pause; dp.setAttribute("aria-label", on ? "Play the moving gallery" : "Pause the moving gallery");
    root.querySelector("#go-dpl").textContent = on ? "Paused. Tap any one to see it big." : "Moving slowly. Hover to hold, tap any one to see it big."; };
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

  if (location.hash === "#gallery") show("gallery");
})();
