/**
 * 净网 AdBlock · 全局常量与默认配置
 * 同时被 service worker（importScripts）与 popup/options（<script>）加载。
 */
const NetBlock = (() => {
  const INTENSITY = {
    AGGRESSIVE: "aggressive",
    BALANCED: "balanced",
    LENIENT: "lenient"
  };

  const INTENSITY_LABEL = {
    aggressive: "激进",
    balanced: "均衡",
    lenient: "宽松"
  };

  const THEME = {
    LIGHT: "light",
    DARK: "dark"
  };

  const ACCENT_COLORS = [
    { id: "teal",   label: "青碧", value: "#0d9488" },
    { id: "blue",   label: "靛蓝", value: "#2563eb" },
    { id: "violet", label: "紫晶", value: "#7c3aed" },
    { id: "rose",   label: "蔷薇", value: "#e11d48" },
    { id: "amber",  label: "琥珀", value: "#d97706" },
    { id: "green",  label: "松绿", value: "#16a34a" }
  ];

  const DEFAULT_SETTINGS = {
    enabled: true,
    intensity: INTENSITY.BALANCED,
    locale: "zh-CN",
    theme: THEME.LIGHT,
    accent: "teal",
    // 域名白名单：这些站点完全不拦截
    whitelist: [],
    // 用户自定义 URL 拦截规则（substring 匹配）
    customBlockRules: [],
    // 用户自定义元素隐藏选择器
    customHideSelectors: [],
    // 统计：全局累计 { requests: n, elements: n, byDomain: { [domain]: {requests, elements} } }
    stats: {
      requests: 0,
      elements: 0,
      byDomain: {}
    }
  };

  const STORAGE_KEY = "netblock.settings.v1";

  return {
    INTENSITY,
    INTENSITY_LABEL,
    THEME,
    ACCENT_COLORS,
    DEFAULT_SETTINGS,
    STORAGE_KEY
  };
})();

// 在非 module 环境下挂到全局
if (typeof self !== "undefined") {
  self.NetBlock = NetBlock;
}
if (typeof window !== "undefined") {
  window.NetBlock = NetBlock;
}
