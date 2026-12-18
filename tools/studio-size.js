// The processing frame has an opaque origin. Only its display height crosses the boundary.
(() => {
  "use strict";
  const frame = document.getElementById("studio");
  if (frame) {
    window.addEventListener("message", event => {
      if (event.source !== frame.contentWindow || event.origin !== "null") return;
      if (event.data?.type !== "studio-height" || !Number.isFinite(event.data.height)) return;
      frame.style.height = Math.max(180, Math.min(4800, Math.ceil(event.data.height))) + "px";
    });
    // A cached frame can finish before a deferred parent script.
    const measure = () => frame.contentWindow.postMessage("measure-studio", "*");
    frame.addEventListener("load", measure);
    measure();
    for (const name of ["dragover", "drop"]) {
      document.addEventListener(name, event => event.preventDefault());
    }
    return;
  }
  if (window.parent === window) return;
  const send = () => {
    window.parent.postMessage({
      type: "studio-height",
      height: Math.ceil(document.body.getBoundingClientRect().height) + 1
    }, "*");
  };
  new ResizeObserver(send).observe(document.body);
  window.addEventListener("message", event => {
    if (event.source === window.parent && event.data === "measure-studio") send();
  });
  send();
})();
