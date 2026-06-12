const progressBar = document.getElementById("progressBar");
const toast = document.getElementById("toast");

function showToast(message = "已复制") {
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 1600);
}

window.addEventListener("scroll", () => {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  progressBar.style.width = `${scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0}%`;
});

document.querySelectorAll(".copy-btn").forEach((button) => {
  button.addEventListener("click", async () => {
    await navigator.clipboard.writeText(button.dataset.copy);
    showToast();
  });
});

const search = document.getElementById("lessonSearch");
const lessons = [...document.querySelectorAll(".lesson")];
const emptyState = document.getElementById("emptyState");

search.addEventListener("input", () => {
  const query = search.value.trim().toLowerCase();
  let visible = 0;
  lessons.forEach((lesson) => {
    const matches = lesson.textContent.toLowerCase().includes(query) || lesson.dataset.search.toLowerCase().includes(query);
    lesson.classList.toggle("hidden", !matches);
    if (matches) visible += 1;
  });
  emptyState.classList.toggle("visible", visible === 0);
});

const promptForm = document.getElementById("promptForm");
const promptResult = document.getElementById("promptResult");

function valueOr(id, fallback) {
  return document.getElementById(id).value.trim() || fallback;
}

promptForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const goal = valueOr("goalInput", "请描述希望达成的具体结果");
  const scope = valueOr("scopeInput", "请先确认相关模块，避免无关修改");
  const constraint = valueOr("constraintInput", "遵循项目现有规范并保持兼容");
  const verify = valueOr("verifyInput", "运行相关测试和静态检查");

  promptResult.textContent = `请先阅读相关代码、项目规则和现有测试。

目标：${goal}。
范围：${scope}。
约束：${constraint}。
验收：${verify}。

实施前简要说明根因和计划；完成后总结修改、验证结果和剩余风险。`;
});

document.getElementById("copyPrompt").addEventListener("click", async () => {
  await navigator.clipboard.writeText(promptResult.textContent);
  showToast("提示词已复制");
});

document.querySelectorAll(".faq-list details").forEach((detail) => {
  detail.addEventListener("toggle", () => {
    detail.querySelector("summary span").textContent = detail.open ? "−" : "+";
  });
});

function initializeAds() {
  const config = window.SITE_CONFIG;
  if (!config?.adsenseClient || !config.adsenseClient.startsWith("ca-pub-")) return;

  const script = document.createElement("script");
  script.async = true;
  script.crossOrigin = "anonymous";
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${config.adsenseClient}`;
  document.head.appendChild(script);

  document.querySelectorAll("[data-ad-slot]").forEach((container) => {
    const slotId = config.adSlots[container.dataset.adSlot];
    if (!slotId) return;
    container.replaceChildren();
    const ad = document.createElement("ins");
    ad.className = "adsbygoogle";
    ad.style.display = "block";
    ad.dataset.adClient = config.adsenseClient;
    ad.dataset.adSlot = slotId;
    ad.dataset.adFormat = "auto";
    ad.dataset.fullWidthResponsive = "true";
    container.appendChild(ad);
    (window.adsbygoogle = window.adsbygoogle || []).push({});
  });
}

initializeAds();
