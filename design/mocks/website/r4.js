/* Round 4 helpers shared by I, J, K: trip photo crops, contact list, services, and the
   sheet image crop. Load after data.js and before kit.js. */
(() => {
  const { trips, services, contact } = window.MEP;
  const peso = (n) => "₱" + n.toLocaleString("en-PH");
  // MEP's destination photos have a caption printed across the middle. Show a clean 4:3 region
  // (x, y, width, height as fractions of the square photo) until MEP sends originals.
  const crop = { sp1: [.30, .62, .40, .30], sp2: [.45, .60, .40, .30], sp4: [.05, .13, .333, .25], sp6: [.30, .62, .40, .30] };
  const tripImg = (t, lazy = true) => {
    const r = crop[t.id];
    return `<img src="media/${t.img}.jpg" alt="" ${lazy ? 'loading="lazy"' : ""} ${r ? `class="region" style="--x:${r[0]};--y:${r[1]};--w:${r[2]};--h:${r[3]}"` : ""}>`;
  };
  const contactHTML = () => [["phone", "Call", contact.phone], ["chat", "Text or Viber", contact.mobile], ["mail", "Email", contact.email], ["pin", "Visit", contact.address]]
    .map(([i, k, v]) => `<div><span class="ic" data-icon="${i}"></span><span><small>${k}</small><b>${v}</b></span></div>`).join("");
  window.R4 = { trips, services, peso, crop, tripImg, contactHTML };

  document.addEventListener("DOMContentLoaded", () => {
    // The trip sheet opens with the same caption-free crop, widened for its frame.
    const dlg = document.querySelector("dialog[data-sheet]"); if (!dlg) return;
    new MutationObserver(() => {
      const img = dlg.querySelector(".sheet-media img"); if (!img) return;
      const t = trips.find((x) => img.src.includes(x.img + ".jpg")); const r = t && crop[t.id];
      img.classList.toggle("region", !!r);
      img.style.cssText = r ? `--x:${Math.max(0, r[0] - .1)};--y:${r[1]};--w:${Math.min(.88, r[2] + .2)};--h:${r[3]};object-fit:cover` : "";
    }).observe(dlg, { subtree: true, attributes: true, attributeFilter: ["src"], childList: true });
  });
})();
