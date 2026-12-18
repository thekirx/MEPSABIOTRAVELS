/* Shared behaviour for every direction: icons, trip sheet, quote form, filters.
   Each direction supplies its own markup and CSS; this file only wires it up. */
(() => {
  const M = window.MEP;
  const peso = (n) => "₱" + n.toLocaleString("en-PH");
  const media = (id) => `media/${id}.jpg`;

  /* Outline icons, one library, stroke follows currentColor (better-ui). */
  const P = {
    chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    tours: '<path d="M14.1 6.1 9.9 3.9a2 2 0 0 0-1.8 0L3.6 6.2A1 1 0 0 0 3 7.1v12.3a1 1 0 0 0 1.4.9l3.7-1.9a2 2 0 0 1 1.8 0l4.2 2.2a2 2 0 0 0 1.8 0l4.5-2.3a1 1 0 0 0 .6-.9V5.1a1 1 0 0 0-1.4-.9l-3.7 1.9a2 2 0 0 1-1.8 0Z"/><path d="M15 6v14M9 3.8v14"/>',
    air: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2Z"/>',
    hotel: '<path d="M2 20V8M2 17h20M22 20v-8a2 2 0 0 0-2-2h-9v7"/><circle cx="6.5" cy="12.5" r="2"/>',
    visa: '<path d="M14 3v4a1 1 0 0 0 1 1h4"/><path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2Z"/><path d="m9 15 2 2 4-4"/>',
    passport: '<rect x="4" y="2.5" width="16" height="19" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M8.5 17h7"/>',
    land: '<path d="M8 6v6M15 6v6M2 12h19.6M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>',
    mice: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    yacht: '<path d="M22 18H2a4 4 0 0 0 4 4h12a4 4 0 0 0 4-4Z"/><path d="M21 14 10 2 3 14h18ZM10 2v16"/>',
    helicopter: '<path d="M3 4h18M12 4v4"/><path d="M5 12a4 4 0 0 1 4-4h6l4 4v3a2 2 0 0 1-2 2H9a4 4 0 0 1-4-4Z"/><path d="M8 20h10M10 17v3M15 17v3M19 12H5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    chev: '<path d="m6 9 6 6 6-6"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    pin: '<path d="M20 10c0 4.9-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 14.9 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.9 1.9 0 0 1-2.06 0L2 7"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.7 9a1 1 0 0 1-.7 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1Z"/><path d="m9 12 2 2 4-4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    sparkle: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  };
  const icon = (n, cls = "i") =>
    `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] ?? ""}</svg>`;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Fill [data-icon] placeholders. */
  const paintIcons = (root = document) =>
    $$("[data-icon]", root).forEach((el) => (el.innerHTML = icon(el.dataset.icon)));

  /* ---------- Trip sheet (dialog) ---------- */
  let refNo = 1; // WEB-2026-0001 is the seeded inquiry
  function fill(dlg, t) {
    const set = (k, v) => $$(`[data-f="${k}"]`, dlg).forEach((el) => (el.textContent = v));
    set("title", t.title); set("dest", t.dest); set("len", t.len); set("price", peso(t.price));
    set("summary", t.summary); set("region", t.region);
    $$('[data-f="img"]', dlg).forEach((im) => { im.src = media(t.img); im.alt = t.title; });
    const list = (k, items, tag = "li") =>
      $$(`[data-f="${k}"]`, dlg).forEach((ul) => (ul.innerHTML = items.map((x) => `<${tag}>${x}</${tag}>`).join("")));
    list("highlights", t.highlights);
    list("days", t.days);
    list("incl", M.inclusions);
    const form = $("form[data-inquiry]", dlg);
    if (form) {
      form.hidden = false; form.reset(); form.dataset.trip = t.id;
      $$("[data-err]", form).forEach((e) => (e.textContent = ""));
      $$("[aria-invalid]", form).forEach((e) => e.removeAttribute("aria-invalid"));
      const s = $("[data-success]", dlg); if (s) s.hidden = true;
      const m = form.elements.month; if (m && !m.value) m.value = nextMonth();
    }
  }
  const nextMonth = () => { const d = new Date(); d.setMonth(d.getMonth() + 2); return d.toISOString().slice(0, 7); };

  function openTrip(id, from) {
    const dlg = $("dialog[data-sheet]"); const t = M.trips.find((x) => x.id === id);
    if (!dlg || !t) return;
    fill(dlg, t);
    dlg.dataset.closing = "";
    dlg.showModal();
    dlg.scrollTop = 0; $(".sheet-scroll", dlg)?.scrollTo(0, 0);
    dlg._from = from;
  }
  /* Exit is faster than enter and leaves the same way it came (emil / apple). */
  function closeSheet(dlg) {
    if (!dlg.open || dlg.dataset.closing === "1") return;
    if (reduce) return dlg.close();
    dlg.dataset.closing = "1";
    const done = () => { dlg.close(); dlg.dataset.closing = ""; dlg.style.removeProperty("--drag"); };
    dlg.addEventListener("transitionend", done, { once: true });
    setTimeout(done, 320);
  }

  /* Drag the sheet's grabber down to dismiss (phones). 1:1 tracking, rubber-band upward,
     flick velocity counts (apple-design §2, §6, §9; emil momentum dismissal). */
  function draggable(dlg) {
    const grab = $(".grabber", dlg); if (!grab) return;
    let y0 = 0, t0 = 0, dy = 0, hist = [];
    grab.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      grab.setPointerCapture(e.pointerId);
      y0 = e.clientY; t0 = performance.now(); dy = 0; hist = [[t0, 0]];
      dlg.dataset.dragging = "1";
    });
    grab.addEventListener("pointermove", (e) => {
      if (dlg.dataset.dragging !== "1") return;
      const raw = e.clientY - y0;
      dy = raw >= 0 ? raw : -((-raw * 60) / (60 + -raw)); // rubber-band past the top
      dlg.style.setProperty("--drag", dy + "px");
      hist.push([performance.now(), raw]); if (hist.length > 5) hist.shift();
    });
    const end = () => {
      if (dlg.dataset.dragging !== "1") return;
      dlg.dataset.dragging = "";
      const [ta, ya] = hist[0], [tb, yb] = hist[hist.length - 1];
      const v = (yb - ya) / Math.max(1, tb - ta); // px per ms
      const h = dlg.getBoundingClientRect().height;
      if (dy > h * 0.3 || v > 0.11) closeSheet(dlg);
      else dlg.style.setProperty("--drag", "0px");
    };
    grab.addEventListener("pointerup", end);
    grab.addEventListener("pointercancel", end);
  }

  /* ---------- Quote form ---------- */
  function validate(form) {
    const f = form.elements, errs = {};
    const v = (n) => (f[n]?.value ?? "").trim();
    if (v("name").length < 2) errs.name = "Please enter your name.";
    if (!v("email") && !v("mobile")) errs.contact = "Please enter an email or mobile number so we can reply.";
    else if (v("email") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email"))) errs.contact = "Please check your email address.";
    if (f.dest && !v("dest")) errs.dest = "Tell us where you'd like to go.";
    const pax = Number(v("pax"));
    if (!Number.isInteger(pax) || pax < 1 || pax > 100) errs.pax = "Number of travelers must be between 1 and 100.";
    if (!v("month")) errs.month = "Choose the month you'd like to travel.";
    return errs;
  }
  function wireForms() {
    $$("form[data-inquiry]").forEach((form) => {
      form.noValidate = true;
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const errs = validate(form);
        $$("[data-err]", form).forEach((el) => (el.textContent = errs[el.dataset.err] ?? ""));
        $$("input,select,textarea", form).forEach((el) => {
          const key = ["email", "mobile"].includes(el.name) ? "contact" : el.name;
          errs[key] ? el.setAttribute("aria-invalid", "true") : el.removeAttribute("aria-invalid");
        });
        const first = Object.keys(errs)[0];
        if (first) return form.querySelector(`[name="${first === "contact" ? "email" : first}"]`)?.focus();
        const btn = form.querySelector("[type=submit]");
        btn.dataset.busy = "1"; btn.disabled = true; // one click = one inquiry
        setTimeout(() => {
          refNo += 1;
          const ref = `WEB-2026-${String(refNo).padStart(4, "0")}`;
          const box = form.parentElement.querySelector("[data-success]");
          form.hidden = true; btn.dataset.busy = ""; btn.disabled = false;
          if (box) {
            box.hidden = false;
            $$("[data-f=ref]", box).forEach((el) => (el.textContent = ref));
            $$("[data-f=who]", box).forEach((el) => (el.textContent = form.elements.name.value.trim().split(" ")[0]));
            box.focus?.();
          }
        }, 650);
      });
    });
    $$("[data-again]").forEach((b) => b.addEventListener("click", () => {
      const box = b.closest("[data-success]"); const form = box.parentElement.querySelector("form[data-inquiry]");
      box.hidden = true; form.hidden = false; form.reset(); form.elements.name.focus();
    }));
  }

  /* ---------- Catalog filter with an empty state ---------- */
  function wireFilter() {
    const wrap = $("[data-catalog]"); if (!wrap) return;
    const q = $("[data-q]", wrap), chips = $$("[data-region]", wrap), empty = $("[data-empty]", wrap);
    let region = "All";
    const run = () => {
      const term = (q?.value ?? "").trim().toLowerCase(); let n = 0;
      $$("[data-trip]", wrap).forEach((card) => {
        const t = M.trips.find((x) => x.id === card.dataset.trip);
        const ok = (region === "All" || t.region === region) &&
          (!term || (t.title + " " + t.dest).toLowerCase().includes(term));
        card.hidden = !ok; if (ok) n++;
      });
      if (empty) { empty.hidden = n > 0; $$("[data-f=term]", empty).forEach((e) => (e.textContent = term || region)); }
    };
    q?.addEventListener("input", run);
    chips.forEach((c) => c.addEventListener("click", () => {
      region = c.dataset.region; chips.forEach((x) => x.setAttribute("aria-pressed", String(x === c))); run();
    }));
    $$("[data-clear]", wrap).forEach((b) => b.addEventListener("click", () => {
      if (q) q.value = ""; region = "All"; chips.forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.region === "All"))); run(); q?.focus();
    }));
  }


  /* ---------- Shared markup (each direction styles it) ---------- */
  const formHTML = (general) => `
    <form data-inquiry class="qform">
      <div class="row2">
        <div class="field"><label for="n-${general}">Your name</label><input id="n-${general}" name="name" autocomplete="name" placeholder="Juan dela Cruz"><span class="err" data-err="name"></span></div>
        <div class="field"><label for="p-${general}">Travelers</label><input id="p-${general}" name="pax" type="number" inputmode="numeric" min="1" max="100" value="2"><span class="err" data-err="pax"></span></div>
      </div>
      <div class="row2">
        <div class="field"><label for="e-${general}">Email</label><input id="e-${general}" name="email" type="email" autocomplete="email" placeholder="you@example.com"></div>
        <div class="field"><label for="m-${general}">Mobile</label><input id="m-${general}" name="mobile" type="tel" autocomplete="tel" placeholder="0917 000 0000"></div>
      </div>
      <span class="err" data-err="contact"></span>
      ${general ? `<div class="row2">
        <div class="field"><label for="d-${general}">Where to?</label><input id="d-${general}" name="dest" placeholder="Cebu, Japan, a company outing…"><span class="err" data-err="dest"></span></div>
        <div class="field"><label for="s-${general}">Service</label><select id="s-${general}" name="service">${M.services.map((x) => `<option>${x.title}</option>`).join("")}</select></div>
      </div>` : ""}
      <div class="row2">
        <div class="field"><label for="mo-${general}">Month of travel</label><input id="mo-${general}" name="month" type="month"><span class="err" data-err="month"></span></div>
        <div class="field"><label for="dt-${general}">Exact dates <span class="note">(optional)</span></label><input id="dt-${general}" name="dates" placeholder="Long weekend, flexible"></div>
      </div>
      <div class="field"><label for="msg-${general}">Anything we should know? <span class="note">(optional)</span></label><textarea id="msg-${general}" name="message" placeholder="Budget, hotel preferences, a private boat…"></textarea></div>
      <button class="btn btn-primary" type="submit">Send request ${icon("arrow")}</button>
      <p class="note">We reply during office hours with a full quote. Nothing is booked or charged until you approve it.</p>
    </form>
    <div data-success hidden tabindex="-1" class="success">
      <span class="success-mark">${icon("check")}</span>
      <h3>Thanks, <span data-f="who"></span>. Your request is in.</h3>
      <p>Reference <b class="num" data-f="ref"></b>. A member of our team will send your quote during office hours.</p>
      <button class="btn btn-ghost" type="button" data-again>Send another request</button>
    </div>`;
  const sheetHTML = () => `
    <div class="grabber" aria-hidden="true"></div>
    <div class="sheet-scroll">
      <button class="sheet-x btn" type="button" data-close aria-label="Close">${icon("close")}</button>
      <div class="sheet-grid">
        <div class="sheet-media ph"><img data-f="img" alt=""></div>
        <div class="sheet-body">
          <p class="sheet-kicker"><span data-f="dest"></span> · <span data-f="len"></span></p>
          <h2 class="sheet-title" data-f="title"></h2>
          <p class="sheet-summary" data-f="summary"></p>
          <p class="sheet-price">From <b class="num" data-f="price"></b> per person</p>
          <h3>Highlights</h3><ul class="ticks" data-f="highlights"></ul>
          <h3>Day by day</h3><ol class="days" data-f="days"></ol>
          <h3>Included</h3><ul class="ticks" data-f="incl"></ul>
        </div>
      </div>
      <section class="sheet-form"><h3>Request a quote for this trip</h3>${formHTML(0)}</section>
    </div>`;

  /* ---------- Boot ---------- */
  window.MEPKit = { peso, media, icon, paintIcons, openTrip };
  document.addEventListener("DOMContentLoaded", () => {
    $$("dialog[data-sheet]").forEach((d) => { if (!d.children.length) d.innerHTML = sheetHTML(); });
    $$("[data-form-slot]").forEach((d) => (d.innerHTML = formHTML(1)));
    paintIcons();
    // Never leave the hero invisible: skip the entrance if the page opens in a background tab.
    if (document.hidden) $$(".rise").forEach((el) => el.classList.remove("rise"));
    wireForms();
    wireFilter();
    document.addEventListener("click", (e) => {
      const card = e.target.closest("[data-trip]");
      if (card && !e.target.closest("dialog")) { e.preventDefault(); openTrip(card.dataset.trip, card); }
      const x = e.target.closest("[data-close]"); if (x) closeSheet(x.closest("dialog"));
    });
    $$("dialog[data-sheet]").forEach((dlg) => {
      draggable(dlg);
      dlg.addEventListener("cancel", (e) => { e.preventDefault(); closeSheet(dlg); });
      dlg.addEventListener("click", (e) => { if (e.target === dlg) closeSheet(dlg); }); // backdrop
    });
    // Translucent header gets its edge only once content scrolls under it.
    const bar = $("[data-bar]");
    if (bar) { const on = () => bar.toggleAttribute("data-scrolled", scrollY > 8); on(); addEventListener("scroll", on, { passive: true }); }
    // Optional ?trip=sp3 opens a trip directly (used by the overview page).
    const t = new URLSearchParams(location.search).get("trip"); if (t) openTrip(t);
  });
})();
