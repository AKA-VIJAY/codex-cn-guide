/* Shared by all editorial pages. No ad requests until explicitly enabled. */
(() => {
  "use strict";
  const config = window.SITE_CONFIG;
  const placements = [...document.querySelectorAll("[data-ad-placement]")];
  const clientValid = /^ca-pub-\d{16}$/.test(config?.adsenseClient || "");
  // Keep forks, previews and pages without a manual slot free of ad requests.
  const production = location.protocol === "https:" && location.hostname === "aka-vijay.github.io";
  if (!clientValid || config.adsEnabled !== true || !production) return;
  const slotFor = container => config.adSlots?.[container.dataset.adPlacement];
  const units = placements.filter(container => /^\d{10}$/.test(slotFor(container) || ""));
  if (units.length === 0) return;

  let script = document.getElementById("adsense-script");
  if (!script) {
    script = document.createElement("script");
    script.id = "adsense-script";
    script.async = true;
    script.crossOrigin = "anonymous";
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${config.adsenseClient}`;
    script.addEventListener("error", () => placements.forEach(p => { p.hidden = true; }));
    document.head.appendChild(script);
  }

  units.forEach(container => {
    if (container.dataset.adInitialized) return;
    container.dataset.adInitialized = "true";
    const ad = document.createElement("ins");
    ad.className = "adsbygoogle";
    ad.style.display = "block";
    ad.dataset.adClient = config.adsenseClient;
    ad.dataset.adSlot = slotFor(container);
    ad.dataset.adFormat = "auto";
    ad.dataset.fullWidthResponsive = "true";
    container.appendChild(ad);
    container.hidden = false;
    // Hide an unfilled unit instead of showing an empty advertising panel.
    new MutationObserver(() => {
      if (ad.dataset.adStatus === "unfilled") container.hidden = true;
    }).observe(ad, { attributes: true, attributeFilter: ["data-ad-status"] });
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (error) {
      container.hidden = true;
      console.warn("Advertising placement unavailable", error);
    }
  });
})();
