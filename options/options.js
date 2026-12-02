/**
 * 净网 AdBlock · options 逻辑
 */
(function () {
  const $ = (id) => document.getElementById(id);

  let state = null;
  const locale = () => state.locale || "zh-CN";

  // ---------- 主题与语言 ----------
  function applyTheme() {
    document.body.dataset.theme = state.theme;
    const accent = (NetBlock.ACCENT_COLORS.find((c) => c.id === state.accent)
      || NetBlock.ACCENT_COLORS[0]).value;
    document.documentElement.style.setProperty("--accent", accent);
  }

  function applyLocale() {
    I18N.apply(document, locale());
    document.documentElement.lang = locale() === "en" ? "en" : "zh-CN";
  }

  // ---------- 常规 ----------
  function renderGeneral() {
    $("enabledToggle").setAttribute("aria-checked", String(!!state.enabled));
    document.querySelectorAll("#intensitySeg button").forEach((b) => {
      b.classList.toggle("active", b.dataset.v === state.intensity);
    });
    $("intensityDesc").textContent =
      I18N.t("intensityDesc", locale())[state.intensity] || "";
  }

  $("enabledToggle").addEventListener("click", async () => {
    state = await NetBlockStorage.set({ enabled: !state.enabled });
    renderGeneral();
  });

  document.querySelectorAll("#intensitySeg button").forEach((b) => {
    b.addEventListener("click", async () => {
      state = await NetBlockStorage.set({ intensity: b.dataset.v });
      renderGeneral();
    });
  });

  // ---------- 自定义规则 ----------
  function renderBlockRules() {
    const list = $("blockRulesList");
    list.innerHTML = "";
    if (!state.customBlockRules.length) {
      list.innerHTML = `<div class="empty">${I18N.t("emptyList", locale())}</div>`;
      return;
    }
    state.customBlockRules.forEach((rule, idx) => {
      const item = document.createElement("div");
      item.className = "rule-item";
      item.innerHTML = `<code></code>`;
      item.querySelector("code").textContent = rule;
      const del = document.createElement("button");
      del.className = "rule-del";
      del.textContent = I18N.t("del", locale());
      del.addEventListener("click", async () => {
        const next = [...state.customBlockRules];
        next.splice(idx, 1);
        state = await NetBlockStorage.set({ customBlockRules: next });
        renderBlockRules();
      });
      item.appendChild(del);
      list.appendChild(item);
    });
  }

  $("blockRuleAdd").addEventListener("click", async () => {
    const v = $("blockRuleInput").value.trim();
    if (!v) return;
    if (state.customBlockRules.includes(v)) return;
    state = await NetBlockStorage.set({
      customBlockRules: [...state.customBlockRules, v]
    });
    $("blockRuleInput").value = "";
    renderBlockRules();
  });
  $("blockRuleInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") $("blockRuleAdd").click();
  });

  function renderHideRules() {
    const list = $("hideRulesList");
    list.innerHTML = "";
    if (!state.customHideSelectors.length) {
      list.innerHTML = `<div class="empty">${I18N.t("emptyList", locale())}</div>`;
      return;
    }
    state.customHideSelectors.forEach((sel, idx) => {
      const item = document.createElement("div");
      item.className = "rule-item";
      item.innerHTML = `<code></code>`;
      item.querySelector("code").textContent = sel;
      const del = document.createElement("button");
      del.className = "rule-del";
      del.textContent = I18N.t("del", locale());
      del.addEventListener("click", async () => {
        const next = [...state.customHideSelectors];
        next.splice(idx, 1);
        state = await NetBlockStorage.set({ customHideSelectors: next });
        renderHideRules();
      });
      item.appendChild(del);
      list.appendChild(item);
    });
  }

  $("hideRuleAdd").addEventListener("click", async () => {
    const v = $("hideRuleInput").value.trim();
    if (!v) return;
    if (state.customHideSelectors.includes(v)) return;
    state = await NetBlockStorage.set({
      customHideSelectors: [...state.customHideSelectors, v]
    });
    $("hideRuleInput").value = "";
    renderHideRules();
  });
  $("hideRuleInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") $("hideRuleAdd").click();
  });

  // ---------- 白名单 ----------
  function renderWhitelist() {
    const list = $("whitelistList");
    list.innerHTML = "";
    if (!state.whitelist.length) {
      list.innerHTML = `<div class="empty">${I18N.t("emptyList", locale())}</div>`;
      return;
    }
    state.whitelist.forEach((host, idx) => {
      const item = document.createElement("div");
      item.className = "rule-item";
      item.innerHTML = `<code></code>`;
      item.querySelector("code").textContent = host;
      const del = document.createElement("button");
      del.className = "rule-del";
      del.textContent = I18N.t("remove", locale());
      del.addEventListener("click", async () => {
        const next = [...state.whitelist];
        next.splice(idx, 1);
        state = await NetBlockStorage.set({ whitelist: next });
        renderWhitelist();
      });
      item.appendChild(del);
      list.appendChild(item);
    });
  }

  $("whitelistAdd").addEventListener("click", async () => {
    let v = $("whitelistInput").value.trim().toLowerCase();
    if (!v) return;
    v = v.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    if (state.whitelist.includes(v)) return;
    state = await NetBlockStorage.set({ whitelist: [...state.whitelist, v] });
    $("whitelistInput").value = "";
    renderWhitelist();
  });
  $("whitelistInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") $("whitelistAdd").click();
  });

  // ---------- 统计 ----------
  function fmt(n) {
    n = Number(n) || 0;
    if (n >= 10000) return (n / 10000).toFixed(1) + "w";
    if (n >= 1000) return (n / 1000).toFixed(1) + "k";
    return String(n);
  }

  function renderStats() {
    $("statReq").textContent = fmt(state.stats.requests);
    $("statEl").textContent = fmt(state.stats.elements);
    $("statDomains").textContent = fmt(Object.keys(state.stats.byDomain || {}).length);

    const rows = Object.entries(state.stats.byDomain || {})
      .map(([domain, s]) => ({
        domain,
        requests: s.requests || 0,
        elements: s.elements || 0,
        total: (s.requests || 0) + (s.elements || 0)
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 20);

    const tbody = $("statsTbody");
    tbody.innerHTML = "";
    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="4" class="empty">${I18N.t("noData", locale())}</td></tr>`;
      return;
    }
    for (const r of rows) {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td></td><td class="num"></td><td class="num"></td><td class="num"></td>`;
      tr.children[0].textContent = r.domain;
      tr.children[1].textContent = r.requests;
      tr.children[2].textContent = r.elements;
      tr.children[3].textContent = r.total;
      tbody.appendChild(tr);
    }
  }

  // ---------- 外观 ----------
  function renderAppearance() {
    // 语言
    document.querySelectorAll("#localeSeg button").forEach((b) => {
      b.classList.toggle("active", b.dataset.v === locale());
    });
    // 主题
    document.querySelectorAll("#themeSeg button").forEach((b) => {
      b.classList.toggle("active", b.dataset.v === state.theme);
    });
    // 强调色
    const swatches = $("accentSwatches");
    swatches.innerHTML = "";
    NetBlock.ACCENT_COLORS.forEach((c) => {
      const el = document.createElement("div");
      el.className = "swatch" + (c.id === state.accent ? " active" : "");
      el.style.background = c.value;
      el.title = c.label;
      el.addEventListener("click", async () => {
        state = await NetBlockStorage.set({ accent: c.id });
        applyTheme();
        renderAppearance();
      });
      swatches.appendChild(el);
    });
  }

  document.querySelectorAll("#localeSeg button").forEach((b) => {
    b.addEventListener("click", async () => {
      state = await NetBlockStorage.set({ locale: b.dataset.v });
      rerenderAll();
    });
  });

  document.querySelectorAll("#themeSeg button").forEach((b) => {
    b.addEventListener("click", async () => {
      state = await NetBlockStorage.set({ theme: b.dataset.v });
      applyTheme();
      renderAppearance();
    });
  });

  // ---------- 重置 ----------
  $("resetBtn").addEventListener("click", async () => {
    const msg = locale() === "en"
      ? "Reset all settings? Custom rules, whitelist and statistics will be cleared."
      : "确定要恢复默认设置吗？自定义规则、白名单和统计都会被清空。";
    if (!confirm(msg)) return;
    state = await NetBlockStorage.reset();
    rerenderAll();
  });

  function rerenderAll() {
    applyTheme();
    applyLocale();
    renderGeneral();
    renderBlockRules();
    renderHideRules();
    renderWhitelist();
    renderStats();
    renderAppearance();
  }

  // 实时同步
  NetBlockStorage.onChanged((newVal) => {
    if (newVal) {
      state = newVal;
      rerenderAll();
    }
  });

  (async function init() {
    state = await NetBlockStorage.get();
    rerenderAll();
  })();
})();
