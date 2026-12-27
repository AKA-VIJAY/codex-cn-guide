/* Each top-level page queues a single manual unit. Google controls serving. */
(() => {
  "use strict";
  const config = window.SITE_CONFIG;
  const placements = [...document.querySelectorAll("[data-ad-placement]")];
  const clientValid = /^ca-pub-\d{16}$/.test(config?.adsenseClient || "");
  // Keep forks, previews and pages without a manual slot free of ad requests.
  const production = location.origin === "https://aka-vijay.github.io" && window.top === window;
  if (!clientValid || config.adsEnabled !== true || !production) return;
  // Navigation and informational pages are intentionally ad-free. Keep account
  // verification intact; these destinations help users find substantive content.
  const route = location.pathname.replace(/\/index\.html$/, "/");
  const noAds = new Set([
    "/codex-cn-guide/about.html",
    "/codex-cn-guide/privacy.html",
    "/codex-cn-guide/articles/",
    "/codex-cn-guide/resources/templates.html",
    "/codex-cn-guide/tools/"
  ]);
  if (noAds.has(route)) return;
  const slotFor = container => config.adSlots?.[container.dataset.adPlacement];
  const units = placements.filter(container => /^\d{10}$/.test(slotFor(container) || "")).slice(0, 1);
  if (units.length === 0) return;
  if (units[0].dataset.adInitialized) return;

  // The published Google consent message handles the visitor's region and choices.
  const fc = window.googlefc = window.googlefc || {};
  fc.callbackQueue = fc.callbackQueue || [];
  const choices = document.querySelector(".privacy-choices");
  if (choices) {
    const sync = () => {
      const status = fc.getConsentStatus?.();
      choices.hidden = typeof fc.showRevocationMessage !== "function" ||
        status == null || status === fc.ConsentStatusEnum?.CONSENT_NOT_REQUIRED;
    };
    fc.callbackQueue.push({ CONSENT_API_READY: sync });
    fc.callbackQueue.push({ CONSENT_DATA_READY: sync });
    choices.addEventListener("click", () => fc.showRevocationMessage?.());
  }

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
    // CSS defines the responsive width and height, including on narrow screens.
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
