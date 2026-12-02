/**
 * 净网 AdBlock · storage 封装
 * 统一读写 chrome.storage.local，提供默认值合并与变更监听。
 */
const NetBlockStorage = (() => {
  const KEY = (typeof NetBlock !== "undefined" && NetBlock.STORAGE_KEY)
    ? NetBlock.STORAGE_KEY
    : "netblock.settings.v1";

  const DEFAULTS = (typeof NetBlock !== "undefined")
    ? NetBlock.DEFAULT_SETTINGS
    : {
        enabled: true,
        intensity: "balanced",
        theme: "light",
        accent: "teal",
        whitelist: [],
        customBlockRules: [],
        customHideSelectors: [],
        stats: { requests: 0, elements: 0, byDomain: {} }
      };

  function deepMerge(base, override) {
    if (Array.isArray(base)) return (override === undefined ? base : [...override]);
    if (typeof base === "object" && base !== null) {
      const out = { ...base };
      for (const k of Object.keys(base)) {
        out[k] = deepMerge(base[k], override ? override[k] : undefined);
      }
      if (override) {
        for (const k of Object.keys(override)) {
          if (!(k in out)) out[k] = override[k];
        }
      }
      return out;
    }
    return override === undefined ? base : override;
  }

  async function get() {
    const data = await chrome.storage.local.get(KEY);
    return deepMerge(DEFAULTS, data[KEY]);
  }

  async function set(patch) {
    const current = await get();
    const next = deepMerge(current, patch);
    await chrome.storage.local.set({ [KEY]: next });
    return next;
  }

  async function reset() {
    await chrome.storage.local.set({ [KEY]: DEFAULTS });
    return { ...DEFAULTS };
  }

  /**
   * 累加统计：requests / elements（内存缓冲 + 2s 批量写入，避免频繁 IO）
   */
  const _statBuffer = { requests: 0, elements: 0, byDomain: {} };
  let _statTimer = null;

  async function _flushStats() {
    _statTimer = null;
    const buf = _statBuffer;
    // 清零缓冲
    _statBuffer.requests = 0;
    _statBuffer.elements = 0;
    _statBuffer.byDomain = {};
    if (!buf.requests && !buf.elements) return;
    const s = await get();
    s.stats.requests += buf.requests;
    s.stats.elements += buf.elements;
    for (const [domain, delta] of Object.entries(buf.byDomain)) {
      if (!s.stats.byDomain[domain]) {
        s.stats.byDomain[domain] = { requests: 0, elements: 0 };
      }
      s.stats.byDomain[domain].requests += delta.requests || 0;
      s.stats.byDomain[domain].elements += delta.elements || 0;
    }
    // 直接写 storage，不触发 onChanged 里的 syncRules
    await chrome.storage.local.set({ [KEY]: s });
  }

  function bumpStat(domain, { requests = 0, elements = 0 } = {}) {
    if (!domain) return;
    _statBuffer.requests += requests;
    _statBuffer.elements += elements;
    if (!_statBuffer.byDomain[domain]) {
      _statBuffer.byDomain[domain] = { requests: 0, elements: 0 };
    }
    _statBuffer.byDomain[domain].requests += requests;
    _statBuffer.byDomain[domain].elements += elements;
    if (!_statTimer) {
      _statTimer = setTimeout(_flushStats, 2000);
    }
  }

  function onChanged(cb) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local" || !changes[KEY]) return;
      cb(changes[KEY].newValue, changes[KEY].oldValue);
    });
  }

  return { get, set, reset, bumpStat, onChanged, KEY };
})();

if (typeof self !== "undefined") {
  self.NetBlockStorage = NetBlockStorage;
}
if (typeof window !== "undefined") {
  window.NetBlockStorage = NetBlockStorage;
}
