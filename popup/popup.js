/**
 * 净网 AdBlock · popup 逻辑
 */
(function () {
  const $ = (id) => document.getElementById(id);

  let state = null;
  let currentTab = null;
  let currentHost = null;
  let siteWhitelisted = false;

  async function refresh() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    currentTab = tab;
    try {
      currentHost = tab && tab.url ? new URL(tab.url).hostname : null;
    } catch (_) { currentHost = null; }

    state = await NetBlockStorage.get();
    const locale = state.locale || "zh-CN";

    // 应用 i18n
    I18N.apply(document, locale);

    // 主题
    document.body.dataset.theme = state.theme;
    const accent = (NetBlock.ACCENT_COLORS.find((c) => c.id === state.accent)
      || NetBlock.ACCENT_COLORS[0]).value;
    document.documentElement.style.setProperty("--accent", accent);

    // 主开关
    $("masterToggle").setAttribute("aria-checked", String(!!state.enabled));

    // 当前站点
    $("hostLabel").textContent = currentHost || I18N.t("currentSite", locale);
    siteWhitelisted = !!(currentHost && state.whitelist.some(
      (d) => currentHost === d || currentHost.endsWith("." + d)
    ));
    if (siteWhitelisted) {
      $("siteStatus").textContent = I18N.t("siteWhitelisted", locale);
    } else {
      $("siteStatus").textContent = state.enabled
        ? I18N.t("siteOn", locale) : I18N.t("siteOff", locale);
    }
    $("siteToggle").textContent = siteWhitelisted
      ? I18N.t("restoreSite", locale) : I18N.t("allowSite", locale);
    $("siteToggle").classList.toggle("on", siteWhitelisted);
    $("siteToggle").disabled = !currentHost;

    // 强度
    document.querySelectorAll("#intensitySeg button").forEach((b) => {
      b.classList.toggle("active", b.dataset.v === state.intensity);
    });
    $("intensityDesc").textContent =
      I18N.t("intensityDesc", locale)[state.intensity] || "";

    // 统计
    $("statReq").textContent = formatNum(state.stats.requests);
    $("statEl").textContent = formatNum(state.stats.elements);
    $("statDomains").textContent = formatNum(Object.keys(state.stats.byDomain || {}).length);
  }

  function formatNum(n) {
    n = Number(n) || 0;
    if (n >= 10000) return (n / 10000).toFixed(1) + "w";
    if (n >= 1000) return (n / 1000).toFixed(1) + "k";
    return String(n);
  }

  // 主开关
  $("masterToggle").addEventListener("click", async () => {
    await NetBlockStorage.set({ enabled: !state.enabled });
    refresh();
  });

  // 站点白名单
  $("siteToggle").addEventListener("click", async () => {
    if (!currentHost) return;
    try {
      const resp = await chrome.runtime.sendMessage({
        type: "TOGGLE_SITE",
        host: currentHost,
        whitelisted: siteWhitelisted,
        tabId: currentTab ? currentTab.id : null
      });
      if (resp && resp.ok) window.close();
      else refresh();
    } catch (e) {
      refresh();
    }
  });

  // 强度
  document.querySelectorAll("#intensitySeg button").forEach((b) => {
    b.addEventListener("click", async () => {
      await NetBlockStorage.set({ intensity: b.dataset.v });
      refresh();
    });
  });

  // 打开设置
  $("openOptions").addEventListener("click", () => {
    chrome.runtime.openOptionsPage();
  });

  // 点选屏蔽
  $("pickerBtn").addEventListener("click", async () => {
    if (!currentTab || !currentTab.id) return;
    try {
      await chrome.tabs.sendMessage(currentTab.id, { type: "START_PICKER" });
    } catch (_) {}
    window.close();
  });

  refresh();
})();
