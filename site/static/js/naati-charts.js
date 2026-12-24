/* Render clean dark/light Apache ECharts visualizations from JSON script blocks. */
(function () {
  var instances = [];

  function isDark() {
    return document.documentElement.classList.contains("dark");
  }

  function palette() {
    if (isDark()) {
      return {
        text: "#e2e8f0",
        muted: "#94a3b8",
        grid: "#1f2937",
        panel: "#111827",
        pass: "#22c55e",
        fail: "#ef4444",
        warn: "#f59e0b",
        skip: "#94a3b8",
        blue: "#38bdf8",
        purple: "#a78bfa",
        teal: "#2dd4bf",
      };
    }
    return {
      text: "#0f172a",
      muted: "#475569",
      grid: "#e2e8f0",
      panel: "#ffffff",
      pass: "#16a34a",
      fail: "#dc2626",
      warn: "#d97706",
      skip: "#64748b",
      blue: "#0284c7",
      purple: "#7c3aed",
      teal: "#0d9488",
    };
  }

  function statusColor(st, p) {
    var s = String(st || "").toUpperCase();
    if (s === "PASS") return p.pass;
    if (s === "FAIL") return p.fail;
    if (s === "WARN") return p.warn;
    return p.skip;
  }

  function buildOption(cfg, p) {
    var kind = cfg.kind;
    if (kind === "suite_bars") {
      var names = cfg.labels || [];
      var vals = cfg.values || [];
      var sts = cfg.statuses || [];
      return {
        tooltip: {
          trigger: "axis",
          axisPointer: { type: "shadow" },
          formatter: function (params) {
            var item = params[0];
            var st = sts[item.dataIndex] || "";
            return item.name + "<br/>" + st + " — " + Number(item.value).toFixed(2) + "s";
          },
        },
        grid: { left: 16, right: 24, top: 16, bottom: 16, containLabel: true },
        xAxis: {
          type: "value",
          name: "s",
          nameTextStyle: { color: p.muted },
          axisLabel: { color: p.muted },
          splitLine: { lineStyle: { color: p.grid } },
        },
        yAxis: {
          type: "category",
          data: names,
          inverse: true,
          axisLabel: { color: p.text, fontSize: 12 },
          axisLine: { lineStyle: { color: p.grid } },
        },
        series: [{
          type: "bar",
          barMaxWidth: 22,
          data: vals.map(function (v, idx) {
            return {
              value: v,
              itemStyle: { color: statusColor(sts[idx], p), borderRadius: [0, 5, 5, 0] },
            };
          }),
        }],
      };
    }

    if (kind === "trend_line") {
      return {
        tooltip: {
          trigger: "axis",
          formatter: function (params) {
            var item = params[0];
            var st = (cfg.statuses || [])[item.dataIndex] || "";
            return "Commit " + item.name + "<br/>" + st + " — " + Number(item.value).toFixed(2) + "s";
          },
        },
        grid: { left: 16, right: 20, top: 20, bottom: 20, containLabel: true },
        xAxis: {
          type: "category",
          data: cfg.labels || [],
          axisLabel: { color: p.muted },
          axisLine: { lineStyle: { color: p.grid } },
        },
        yAxis: {
          type: "value",
          name: "s",
          nameTextStyle: { color: p.muted },
          axisLabel: { color: p.muted },
          splitLine: { lineStyle: { color: p.grid } },
        },
        series: [{
          type: "line",
          smooth: true,
          symbolSize: 8,
          lineStyle: { color: p.blue, width: 2.5 },
          itemStyle: {
            color: function (params) {
              return statusColor((cfg.statuses || [])[params.dataIndex], p);
            },
          },
          areaStyle: { color: isDark() ? "rgba(56,189,248,0.12)" : "rgba(2,132,199,0.10)" },
          data: cfg.values || [],
        }],
      };
    }

    if (kind === "clickbench_bar") {
      return {
        tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
        grid: { left: 16, right: 28, top: 18, bottom: 16, containLabel: true },
        xAxis: {
          type: "value",
          name: "MiB",
          nameTextStyle: { color: p.muted },
          axisLabel: { color: p.muted },
          splitLine: { lineStyle: { color: p.grid } },
        },
        yAxis: {
          type: "category",
          data: [cfg.target_am || "naati", (cfg.reference_am || "heap") + " (ref)"],
          axisLabel: { color: p.text },
          axisLine: { lineStyle: { color: p.grid } },
        },
        series: [{
          type: "bar",
          barMaxWidth: 28,
          data: [
            { value: cfg.target_mb, itemStyle: { color: p.pass, borderRadius: [0, 6, 6, 0] } },
            { value: cfg.ref_mb, itemStyle: { color: p.skip, borderRadius: [0, 6, 6, 0] } },
          ],
        }],
      };
    }

    if (kind === "oltp_bars") {
      var units = cfg.units || [];
      return {
        tooltip: {
          trigger: "axis",
          axisPointer: { type: "shadow" },
          formatter: function (params) {
            var item = params[0];
            return item.name + ": " + Number(item.value).toLocaleString() + " " + (units[item.dataIndex] || "");
          },
        },
        grid: { left: 16, right: 28, top: 18, bottom: 16, containLabel: true },
        xAxis: {
          type: "value",
          axisLabel: { color: p.muted },
          splitLine: { lineStyle: { color: p.grid } },
        },
        yAxis: {
          type: "category",
          data: cfg.labels || [],
          inverse: true,
          axisLabel: { color: p.text },
          axisLine: { lineStyle: { color: p.grid } },
        },
        series: [{
          type: "bar",
          barMaxWidth: 24,
          data: (cfg.values || []).map(function (v) {
            return { value: v, itemStyle: { color: p.teal, borderRadius: [0, 5, 5, 0] } };
          }),
        }],
      };
    }

    if (kind === "soak_curve") {
      return {
        tooltip: { trigger: "axis" },
        legend: { textStyle: { color: p.muted }, top: 0 },
        grid: { left: 16, right: 20, top: 34, bottom: 20, containLabel: true },
        xAxis: {
          type: "category",
          data: (cfg.elapsed_sec || []).map(function (s) { return s + "s"; }),
          axisLabel: { color: p.muted },
          axisLine: { lineStyle: { color: p.grid } },
        },
        yAxis: [
          { type: "value", name: "MiB", nameTextStyle: { color: p.muted }, axisLabel: { color: p.muted }, splitLine: { lineStyle: { color: p.grid } } },
          { type: "value", name: "ops", nameTextStyle: { color: p.muted }, axisLabel: { color: p.muted }, splitLine: { show: false } },
        ],
        series: [
          { name: "Memory (MiB)", type: "line", smooth: true, showSymbol: false, lineStyle: { color: p.purple, width: 2 }, itemStyle: { color: p.purple }, data: cfg.rss_mb || [] },
          { name: "Disk (MiB)", type: "line", smooth: true, showSymbol: false, lineStyle: { color: p.teal, width: 2 }, itemStyle: { color: p.teal }, data: cfg.disk_mb || [] },
          { name: "Cumulative Ops", type: "line", smooth: true, showSymbol: false, yAxisIndex: 1, lineStyle: { color: p.blue, width: 2 }, itemStyle: { color: p.blue }, data: cfg.ops || [] },
        ],
      };
    }

    return null;
  }

  function renderAll() {
    if (!window.echarts) return;
    var p = palette();
    var nodes = document.querySelectorAll("[data-naati-chart]");
    nodes.forEach(function (el) {
      var dataId = el.getAttribute("data-naati-chart");
      var scriptEl = dataId ? document.getElementById(dataId) : null;
      if (!scriptEl) return;
      var cfg;
      try {
        cfg = JSON.parse(scriptEl.textContent);
      } catch (_e) {
        return;
      }
      var opt = buildOption(cfg, p);
      if (!opt) return;
      var inst = window.echarts.getInstanceByDom(el) || window.echarts.init(el);
      inst.setOption(opt, true);
      if (instances.indexOf(inst) === -1) instances.push(inst);
    });
  }

  window.addEventListener("load", renderAll);
  window.addEventListener("resize", function () {
    instances.forEach(function (inst) { inst.resize(); });
  });

  if (window.MutationObserver) {
    var obs = new MutationObserver(function () {
      renderAll();
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  }
})();
