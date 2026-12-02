/**
 * 净网 AdBlock · Background Service Worker
 *
 * 职责：
 *  1. 启动时 & 设置变化时，同步 declarativeNetRequest 动态规则
 *  2. 监听被浏览器拦截的请求（net::ERR_BLOCKED_BY_CLIENT）累计网络统计
 *  3. 接收 content script 上报的元素隐藏计数
 *  4. 响应 popup / options 的查询与设置消息
 */

importScripts("../lib/constants.js", "../lib/storage.js", "../rules/builtin.js");

// ---------- 规则同步 ----------

async function syncRules() {
  const settings = await NetBlockStorage.get();

  // 1) 清掉所有旧动态规则
  const oldRules = await chrome.declarativeNetRequest.getDynamicRules();
  const removeIds = oldRules.map((r) => r.id);

  // 2) 构建新规则
  let newRules = [];
  if (settings.enabled) {
    // 2a) block 规则（内置 + 自定义）
    const blockRules = NetBlockBuiltin.buildDNRRules(
      settings.intensity,
      settings.customBlockRules
    );
    // 2b) 白名单 allow 规则（高优先级，覆盖 block）
    const wl = (settings.whitelist || [])
      .map((d) => d.toLowerCase().trim()).filter(Boolean);
    const allowRules = wl.map((domain, i) => ({
      id: 900000 + i,
      priority: 1000,
      action: { type: "allow" },
      condition: {
        initiatorDomains: [domain]
      }
    }));
    newRules = [...blockRules, ...allowRules];
  }

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: removeIds,
    addRules: newRules
  });

  // 3) 更新扩展图标徽标（当前是否启用）
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) await updateBadge(tab.id, settings);
  } catch (_) { /* 忽略 */ }
}

function formatBadgeNum(n) {
  n = Number(n) || 0;
  if (n <= 0) return "";
  if (n < 100) return String(n);
  if (n < 1000) return String(n);
  if (n < 10000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "k";
  return (n / 10000).toFixed(1).replace(/\.0$/, "") + "w";
}

async function updateBadge(tabId, settings) {
  if (!tabId || tabId < 0) return;
  let text = "";
  let color = "#134e4a";
  try {
    if (!settings.enabled) {
      text = "off";
      color = "#64748b";
    } else {
      const tab = await chrome.tabs.get(tabId);
      if (tab && tab.url) {
        const host = safeHost(tab.url);
        if (host && settings.whitelist.some((d) => host === d || host.endsWith("." + d))) {
          text = "白";
          color = "#b45309";
        } else if (host && settings.stats && settings.stats.byDomain) {
          const s = settings.stats.byDomain[host];
          const total = s ? (s.requests || 0) + (s.elements || 0) : 0;
          text = formatBadgeNum(total);
          color = "#134e4a";
        }
      }
    }
    await chrome.action.setBadgeBackgroundColor({ color });
    await chrome.action.setBadgeText({ tabId, text });
  } catch (_) { /* 忽略 */ }
}

function safeHost(url) {
  try { return new URL(url).hostname; } catch (_) { return null; }
}

// ---------- 统计：被拦截的网络请求 ----------

chrome.webRequest.onErrorOccurred.addListener(
  (details) => {
    if (details.error !== "net::ERR_BLOCKED_BY_CLIENT") return;
    if (details.type === "main_frame") return; // 用户主动导航不算
    let domain = null;
    try { domain = new URL(details.url).hostname; } catch (_) { return; }
    if (!domain) return;
    // 用 initiator 域名作为站点归属（用户在哪个页面被拦的）
    const siteDomain = details.initiator ? safeHost(details.initiator) : domain;
    NetBlockStorage.bumpStat(siteDomain || domain, { requests: 1 });
  },
  { urls: ["<all_urls>"] }
);

// ---------- 消息中转 ----------

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    try {
      if (!msg || !msg.type) return sendResponse({ ok: false, error: "bad message" });

      switch (msg.type) {
        case "GET_STATE": {
          const settings = await NetBlockStorage.get();
          let tabInfo = null;
          if (sender.tab && sender.tab.url) {
            const host = safeHost(sender.tab.url);
            tabInfo = {
              host,
              whitelisted: settings.whitelist.some(
                (d) => host === d || host.endsWith("." + d)
              )
            };
          }
          sendResponse({ ok: true, settings, tabInfo });
          break;
        }

        case "UPDATE_SETTINGS": {
          const next = await NetBlockStorage.set(msg.patch || {});
          await syncRules();
          sendResponse({ ok: true, settings: next });
          break;
        }

        case "RESET_SETTINGS": {
          const next = await NetBlockStorage.reset();
          await syncRules();
          sendResponse({ ok: true, settings: next });
          break;
        }

        case "REPORT_ELEMENTS_HIDDEN": {
          // content script 上报：在当前页面隐藏了多少元素
          const count = Number(msg.count) || 0;
          if (count > 0 && sender.tab && sender.tab.url) {
            const host = safeHost(sender.tab.url);
            await NetBlockStorage.bumpStat(host, { elements: count });
          }
          sendResponse({ ok: true });
          break;
        }

        case "ADD_CUSTOM_HIDE_SELECTOR": {
          const sel = (msg.selector || "").trim();
          if (!sel) { sendResponse({ ok: false }); break; }
          const settings = await NetBlockStorage.get();
          if (settings.customHideSelectors.includes(sel)) {
            sendResponse({ ok: true, existed: true });
            break;
          }
          const next = await NetBlockStorage.set({
            customHideSelectors: [...settings.customHideSelectors, sel]
          });
          sendResponse({ ok: true, settings: next });
          break;
        }

        case "TOGGLE_SITE": {
          // 当前站点加入/移出白名单
          const { host, whitelisted, tabId } = msg;
          const settings = await NetBlockStorage.get();
          let wl = [...settings.whitelist];
          if (whitelisted) {
            wl = wl.filter((d) => d !== host);
          } else {
            if (!wl.includes(host)) wl.push(host);
          }
          const next = await NetBlockStorage.set({ whitelist: wl });
          await syncRules();
          // 刷新指定 tab 让规则立即生效
          if (tabId) {
            try { await chrome.tabs.reload(Number(tabId)); } catch (_) {}
          }
          sendResponse({ ok: true, settings: next });
          break;
        }

        default:
          sendResponse({ ok: false, error: "unknown type" });
      }
    } catch (e) {
      sendResponse({ ok: false, error: String(e && e.message || e) });
    }
  })();
  return true; // 异步响应
});

// ---------- 生命周期 ----------

// 缓存 settings，避免每次切 tab 都读 storage + deepMerge
let _cachedSettings = null;

async function getCachedSettings() {
  if (_cachedSettings) return _cachedSettings;
  _cachedSettings = await NetBlockStorage.get();
  return _cachedSettings;
}

// 只在设置（非统计）变化时重建规则，避免 stats 写入触发完整重建
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || !changes["netblock.settings.v1"]) return;
  const { oldValue, newValue } = changes["netblock.settings.v1"];
  // 更新缓存（不管是 stats 还是设置变化都更新）
  _cachedSettings = newValue;
  if (!oldValue || !newValue) { syncRules(); return; }
  const settingsChanged =
    oldValue.enabled !== newValue.enabled ||
    oldValue.intensity !== newValue.intensity ||
    JSON.stringify(oldValue.whitelist) !== JSON.stringify(newValue.whitelist) ||
    JSON.stringify(oldValue.customBlockRules) !== JSON.stringify(newValue.customBlockRules);
  if (settingsChanged) syncRules();
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status === "complete") {
    const settings = await getCachedSettings();
    updateBadge(tabId, settings);
  }
});

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  const settings = await getCachedSettings();
  updateBadge(tabId, settings);
});

// 启动
syncRules();
