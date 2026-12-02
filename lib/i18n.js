/**
 * 净网 AdBlock · i18n 字典
 * 用法：I18N.t("key") 取当前语言文案；applyI18n() 统一渲染 HTML 中 [data-i18n] 元素。
 */
const I18N = (() => {
  const DICT = {
    "zh-CN": {
      appName: "净网 AdBlock",
      tagline: "个性化广告拦截",

      // popup
      currentSite: "当前站点",
      siteOn: "已开启拦截",
      siteOff: "全局已暂停",
      siteWhitelisted: "已临时放行此站点",
      allowSite: "临时放行",
      restoreSite: "恢复拦截",
      thisSite: "此站点",
      pickerTitle: "点选屏蔽",
      pickerDesc: "在页面上点击要隐藏的元素",
      pickerStart: "开始选择",
      intensity: "拦截强度",
      lenient: "宽松",
      balanced: "均衡",
      aggressive: "激进",
      intensityDesc: {
        aggressive: "激进：拦截广告 + 追踪统计，宽选择器隐藏（可能误伤）",
        balanced: "均衡：拦截明确广告域名，隐藏常见广告位",
        lenient: "宽松：只拦最知名广告域名，几乎不隐藏元素"
      },
      totalBlocked: "累计拦截",
      networkReq: "网络请求",
      hiddenEl: "页面元素",
      protectedSites: "已守护站点",
      openFullSettings: "打开完整设置",

      // options 通用
      general: "常规",
      customRules: "自定义规则",
      whitelist: "站点白名单",
      stats: "拦截统计",
      appearance: "外观",
      resetDefaults: "恢复默认设置",
      add: "添加",
      del: "删除",
      remove: "移除",
      emptyList: "暂无数据",

      // 常规
      generalDesc: "总开关与默认拦截强度。",
      enableExt: "启用净网",
      enableExtDesc: "关闭后所有拦截暂停，不影响规则配置。",
      defaultIntensity: "默认拦截强度",

      // 自定义规则
      customRulesDesc: "追加你自己的拦截规则。URL 规则按子串匹配；CSS 选择器用于隐藏页面元素。",
      urlBlock: "URL 拦截子串",
      urlBlockDesc: "例：doubleclick、tracker.example.com/px",
      urlBlockPlaceholder: "输入要拦截的 URL 子串…",
      hideSel: "已隐藏元素",
      hideSelDesc: "手动添加的 CSS 选择器，以及通过「点选屏蔽」在页面上选中的元素。点击删除即可恢复显示。",
      hideSelPlaceholder: "输入 CSS 选择器…",

      // 白名单
      whitelistDesc: "白名单站点完全不拦截。支持主域名（例：example.com），自动覆盖其子域名。",
      whitelistPlaceholder: "输入域名，例：example.com",

      // 统计
      statsDesc: "累计数据来自扩展启动后的运行记录。",
      topSites: "按站点排行 Top 20",
      colSite: "站点",
      colReq: "网络请求",
      colEl: "元素",
      colTotal: "合计",
      noData: "暂无数据，浏览几个网页后回来看看",

      // 外观
      appearanceDesc: "切换语言、深浅主题与强调色。",
      themeMode: "主题模式",
      light: "浅色",
      dark: "深色",
      accent: "强调色",
      language: "语言"
    },

    "en": {
      appName: "PureNet AdBlock",
      tagline: "Personalized ad blocker",

      // popup
      currentSite: "Current site",
      siteOn: "Blocking on",
      siteOff: "Paused globally",
      siteWhitelisted: "Temporarily allowed on this site",
      allowSite: "Allow this site",
      restoreSite: "Restore blocking",
      thisSite: "This site",
      pickerTitle: "Element Picker",
      pickerDesc: "Click an element on the page to hide it",
      pickerStart: "Start",
      intensity: "Blocking intensity",
      lenient: "Lenient",
      balanced: "Balanced",
      aggressive: "Aggressive",
      intensityDesc: {
        aggressive: "Aggressive: blocks ads + trackers, wide selectors (may break sites)",
        balanced: "Balanced: blocks known ad domains, hides common ad slots",
        lenient: "Lenient: blocks only top ad domains, minimal element hiding"
      },
      totalBlocked: "Total blocked",
      networkReq: "Requests",
      hiddenEl: "Elements",
      protectedSites: "Sites guarded",
      openFullSettings: "Open full settings",

      // options common
      general: "General",
      customRules: "Custom rules",
      whitelist: "Site whitelist",
      stats: "Statistics",
      appearance: "Appearance",
      resetDefaults: "Reset to defaults",
      add: "Add",
      del: "Delete",
      remove: "Remove",
      emptyList: "No data yet",

      // general
      generalDesc: "Master switch and default blocking intensity.",
      enableExt: "Enable PureNet",
      enableExtDesc: "Pauses all blocking without touching your rules.",
      defaultIntensity: "Default intensity",

      // custom rules
      customRulesDesc: "Add your own rules. URL rules match by substring; CSS selectors hide page elements.",
      urlBlock: "URL block substrings",
      urlBlockDesc: "e.g. doubleclick, tracker.example.com/px",
      urlBlockPlaceholder: "Type a URL substring to block…",
      hideSel: "Hidden elements",
      hideSelDesc: "CSS selectors you added manually, plus elements picked with the element picker. Click delete to restore.",
      hideSelPlaceholder: "Type a CSS selector…",

      // whitelist
      whitelistDesc: "Whitelisted sites are never blocked. Enter a root domain (e.g. example.com); subdomains are covered automatically.",
      whitelistPlaceholder: "Enter a domain, e.g. example.com",

      // stats
      statsDesc: "Lifetime counts since the extension was installed.",
      topSites: "Top 20 sites",
      colSite: "Site",
      colReq: "Requests",
      colEl: "Elements",
      colTotal: "Total",
      noData: "No data yet. Browse a few pages and come back.",

      // appearance
      appearanceDesc: "Switch language, theme and accent color.",
      themeMode: "Theme",
      light: "Light",
      dark: "Dark",
      accent: "Accent",
      language: "Language"
    }
  };

  function t(key, locale) {
    const dict = DICT[locale] || DICT["zh-CN"];
    return dict[key] !== undefined ? dict[key] : key;
  }

  // 把当前 locale 应用到所有带 data-i18n 的元素
  function apply(root, locale) {
    root.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      el.textContent = t(k, locale);
    });
    root.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const k = el.getAttribute("data-i18n-placeholder");
      el.placeholder = t(k, locale);
    });
    root.querySelectorAll("[data-i18n-title]").forEach((el) => {
      const k = el.getAttribute("data-i18n-title");
      el.title = t(k, locale);
    });
  }

  return { t, apply, DICT };
})();

if (typeof self !== "undefined") self.I18N = I18N;
if (typeof window !== "undefined") window.I18N = I18N;
