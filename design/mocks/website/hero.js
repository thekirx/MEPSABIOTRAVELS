/* Round 5 · hero studies: moving media, pause control, slideshow, scroll-expand, promise strip. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
  const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.6v12.8a1 1 0 0 0 1.5.9l10-6.4a1 1 0 0 0 0-1.8l-10-6.4A1 1 0 0 0 8 5.6Z"/></svg>';

  /* Videos: muted, inline, looped; only play while on screen and not paused. */
  const vids = [...document.querySelectorAll("video[data-loop]")];
  vids.forEach((v) => {
    v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute("aria-hidden", "true");
    if (reduce) { v.removeAttribute("autoplay"); v.preload = "none"; return; }
    new IntersectionObserver(([e]) => {
      v.dataset.seen = e.isIntersecting ? "1" : "";
      if (v.dataset.paused) return;
      e.isIntersecting ? v.play().catch(() => {}) : v.pause();
    }, { threshold: 0.1 }).observe(v);
  });

  /* One pause button per media group: stops its videos and its slideshow. */
  document.querySelectorAll("[data-pause]").forEach((b) => {
    const g = b.closest("[data-media]") || document;
    const gv = [...g.querySelectorAll("video[data-loop]")];
    const slides = g.querySelector("[data-slides]");
    const set = (paused) => {
      b.setAttribute("aria-pressed", String(paused));
      const what = gv.length ? "video" : "slideshow";
      b.setAttribute("aria-label", paused ? `Play the ${what}` : `Pause the ${what}`);
      b.innerHTML = paused ? PLAY : PAUSE;
      gv.forEach((v) => { v.dataset.paused = paused ? "1" : ""; paused ? v.pause() : (v.dataset.seen && v.play().catch(() => {})); });
      if (slides) slides.dataset.paused = paused ? "1" : "";
    };
    set(reduce);
    b.addEventListener("click", () => set(b.getAttribute("aria-pressed") !== "true"));
  });

  /* Slideshow: crossfade every 6 s, caption follows the slide. */
  document.querySelectorAll("[data-slides]").forEach((s) => {
    const items = [...s.children]; let i = 0;
    const cap = s.closest("[data-media]")?.querySelector("[data-caption]");
    const show = (n) => { items[i].classList.remove("on"); i = n; items[i].classList.add("on"); if (cap) cap.textContent = items[i].dataset.cap || ""; };
    show(0);
    if (reduce || items.length < 2) return;
    setInterval(() => { if (!s.dataset.paused && !document.hidden) show((i + 1) % items.length); }, 6000);
  });

  /* Scroll-expand: --p goes 0 → 1 while the stage is pinned. */
  /* data-static-when="<media query>" turns the pinned effect off where it can't work well
     (short landscape phones, dual-screen spanning). Re-checked live on rotate, fold and resize. */
  document.querySelectorAll("[data-expand]").forEach((stage) => {
    const mq = matchMedia(stage.dataset.staticWhen || "not all");
    let raf = 0;
    const isStatic = () => reduce || mq.matches;
    const apply = () => {
      stage.classList.toggle("static", isStatic());
      if (isStatic()) { stage.style.setProperty("--p", "1"); stage.classList.add("done"); } else upd();
    };
    mq.addEventListener("change", apply);
    const upd = () => {
      raf = 0;
      if (isStatic()) return;
      const pin = stage.firstElementChild;
      const top = parseFloat(getComputedStyle(pin).top) || 0;
      const range = stage.offsetHeight - pin.offsetHeight;
      const p = Math.min(1, Math.max(0, (top - stage.getBoundingClientRect().top) / Math.max(1, range)));
      stage.style.setProperty("--p", p.toFixed(4));
      stage.classList.toggle("done", p > 0.72);
    };
    addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
    addEventListener("resize", upd); apply();
  });

  /* Sticky header shadow once the page scrolls. */
  const bar = document.querySelector("header[data-bar]");
  if (bar) { const t = () => bar.toggleAttribute("data-scrolled", scrollY > 4); addEventListener("scroll", t, { passive: true }); t(); }

  /* Promise strip: the same four real promises under every hero. */
  const peek = document.querySelector("[data-peek]");
  if (peek) {
    const ic = {
      users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
      shield: '<path d="M20 13c0 5-3.5 7.5-7.7 9a1 1 0 0 1-.7 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1Z"/>',
      check: '<path d="M20 6 9 17l-5-5"/>',
      pin: '<path d="M20 10c0 4.9-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 14.9 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    };
    const svg = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic[k]}</svg>`;
    const items = [
      ["users", "Coach, guide, meals and entry fees in one quote"],
      ["shield", "Travel insurance on every package"],
      ["check", "Nothing is booked until you approve the plan"],
      ["pin", "Our team comes along on the day"],
    ];
    peek.innerHTML = `<div class="wrap"><ul>${items.map(([k, t]) => `<li><span class="ic">${svg(k)}</span><span>${t}</span></li>`).join("")}</ul></div>`;
  }
})();
