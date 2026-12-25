/* Render Obsidian/Teal dark & light Apache ECharts visualizations from JSON script blocks. */
(function () {
  var instances = [];

  function isDark() {
    return document.documentElement.classList.contains("dark");
  }

  function fmtDur(val) {
    var s = Math.max(0, Number(val) || 0);
    if (s <= 0) return "0s";
    if (s < 60) return s.toFixed(1) + "s";
    var total = Math.round(s);
    if (total < 3600) {
      var m = Math.floor(total / 60);
      var rem = total % 60;
      return m + "m " + (rem < 10 ? "0" : "") + rem + "s";
    }
    var h = Math.floor(total / 3600);
    var hm = Math.floor((total % 3600) / 60);
    return h + "h " + (hm < 10 ? "0" : "") + hm + "m";
  }

  function palette() {
    if (isDark()) {
      return {
        text: "#FAFAFA",
        muted: "#A1A1AA",
        grid: "#27272A",
        panel: "#111113",
        tooltipBg: "#18181B",
        pass: "#10B981",
        fail: "#EF4444",
        warn: "#F59E0B",
        skip: "#71717A",
        blue: "#38BDF8",
        purple: "#A78BFA",
        teal: "#2DD4BF",
      };
    }
    return {
      text: "#09090B",
      muted: "#52525B",
      grid: "#E4E4E7",
      panel: "#FFFFFF",
      tooltipBg: "#FFFFFF",
      pass: "#059669",
      fail: "#DC2626",
      warn: "#D97706",
      skip: "#71717A",
      blue: "#0284C7",
      purple: "#7C3AED",
      teal: "#0F766E",
    };
  }

  function statusColor(st, p) {
    var s = String(st || "").toUpperCase();
    if (s === "PASS") return p.pass;
    if (s === "FAIL") return p.fail;
    if (s === "WARN") return p.warn;
    return p.skip;
  }

  function baseTooltip(p) {
    return {
      backgroundColor: p.tooltipBg,
      borderColor: p.grid,
      textStyle: { color: p.text, fontSize: 12 },
    };
  }

  function buildOption(cfg, p) {
    var kind = cfg.kind;
    if (kind === "suite_bars") {
      var names = cfg.labels || [];
      var vals = (cfg.values || []).map(function (v) { return Number(v) || 0; });
      var sts = cfg.statuses || [];
      var posVals = vals.filter(function (v) { return v > 0; });
      var minPos = posVals.length ? Math.min.apply(null, posVals) : 1;
      var maxPos = posVals.length ? Math.max.apply(null, posVals) : 1;
      var useLog = Boolean(cfg.log_scale) || (posVals.length > 1 && maxPos / Math.max(minPos, 0.5) > 25);

      return {
        tooltip: Object.assign(baseTooltip(p), {
          trigger: "axis",
          axisPointer: { type: "shadow" },
          formatter: function (params) {
            var item = params[0];
            var raw = vals[item.dataIndex] || 0;
            var st = sts[item.dataIndex] || "";
            return "<strong>" + item.name + "</strong><br/>" + st + " — " + fmtDur(raw) + " (" + raw.toFixed(1) + "s)";
          },
        }),
        grid: { left: 16, right: 68, top: 16, bottom: 18, containLabel: true },
        xAxis: useLog
          ? {
              type: "log",
              logBase: 10,
              min: 1,
              axisLabel: {
                color: p.muted,
                formatter: function (v) { return fmtDur(v); },
              },
              splitLine: { lineStyle: { color: p.grid, type: "dashed" } },
            }
          : {
              type: "value",
              axisLabel: {
                color: p.muted,
                formatter: function (v) { return fmtDur(v); },
              },
              splitLine: { lineStyle: { color: p.grid, type: "dashed" } },
            },
        yAxis: {
          type: "category",
          data: names,
          inverse: true,
          axisLabel: {
            color: p.text,
            fontSize: 12,
            fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, monospace",
          },
          axisLine: { lineStyle: { color: p.grid } },
          axisTick: { show: false },
        },
        series: [{
          type: "bar",
          barMaxWidth: 22,
          label: {
            show: true,
            position: "right",
            color: p.muted,
            fontSize: 11,
            fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, monospace",
            formatter: function (item) {
              return fmtDur(vals[item.dataIndex] || 0);
            },
          },
          data: vals.map(function (v, idx) {
            var plotVal = useLog ? Math.max(1, v) : v;
            return {
              value: plotVal,
              itemStyle: { color: statusColor(sts[idx], p), borderRadius: [0, 5, 5, 0] },
            };
          }),
        }],
      };
    }

    if (kind === "trend_line") {
      return {
        tooltip: Object.assign(baseTooltip(p), {
          trigger: "axis",
          formatter: function (params) {
            var item = params[0];
            var st = (cfg.statuses || [])[item.dataIndex] || "";
            return "Commit <code>" + item.name + "</code><br/>" + st + " — " + fmtDur(item.value);
          },
        }),
        grid: { left: 16, right: 24, top: 20, bottom: 20, containLabel: true },
        xAxis: {
          type: "category",
          data: cfg.labels || [],
          axisLabel: {
            color: p.muted,
            fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, monospace",
          },
          axisLine: { lineStyle: { color: p.grid } },
        },
        yAxis: {
          type: "value",
          axisLabel: {
            color: p.muted,
            formatter: function (v) { return fmtDur(v); },
          },
          splitLine: { lineStyle: { color: p.grid, type: "dashed" } },
        },
        series: [{
          type: "line",
          smooth: true,
          symbolSize: 8,
          lineStyle: { color: p.teal, width: 2.5 },
          itemStyle: {
            color: function (params) {
              return statusColor((cfg.statuses || [])[params.dataIndex], p);
            },
          },
          areaStyle: { color: isDark() ? "rgba(45,212,191,0.12)" : "rgba(15,118,110,0.08)" },
          data: cfg.values || [],
        }],
      };
    }

    if (kind === "clickbench_bar") {
      return {
        tooltip: Object.assign(baseTooltip(p), { trigger: "axis", axisPointer: { type: "shadow" } }),
        grid: { left: 16, right: 64, top: 18, bottom: 16, containLabel: true },
        xAxis: {
          type: "value",
          name: "MiB",
          nameTextStyle: { color: p.muted },
          axisLabel: { color: p.muted },
          splitLine: { lineStyle: { color: p.grid, type: "dashed" } },
        },
        yAxis: {
          type: "category",
          data: [cfg.target_am || "naati", (cfg.reference_am || "heap") + " (ref)"],
          axisLabel: {
            color: p.text,
            fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, monospace",
          },
          axisLine: { lineStyle: { color: p.grid } },
        },
        series: [{
          type: "bar",
          barMaxWidth: 26,
          label: {
            show: true,
            position: "right",
            color: p.muted,
            fontSize: 11,
            formatter: "{c} MiB",
          },
          data: [
            { value: cfg.target_mb, itemStyle: { color: p.teal, borderRadius: [0, 6, 6, 0] } },
            { value: cfg.ref_mb, itemStyle: { color: p.skip, borderRadius: [0, 6, 6, 0] } },
          ],
        }],
      };
    }

    if (kind === "oltp_bars") {
      var units = cfg.units || [];
      return {
        tooltip: Object.assign(baseTooltip(p), {
          trigger: "axis",
          axisPointer: { type: "shadow" },
          formatter: function (params) {
            var item = params[0];
            return item.name + ": <strong>" + Number(item.value).toLocaleString() + " " + (units[item.dataIndex] || "") + "</strong>";
          },
        }),
        grid: { left: 16, right: 32, top: 18, bottom: 16, containLabel: true },
        xAxis: {
          type: "value",
          axisLabel: { color: p.muted },
          splitLine: { lineStyle: { color: p.grid, type: "dashed" } },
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
        tooltip: Object.assign(baseTooltip(p), { trigger: "axis" }),
        legend: { textStyle: { color: p.muted }, top: 0 },
        grid: { left: 16, right: 20, top: 36, bottom: 20, containLabel: true },
        xAxis: {
          type: "category",
          data: (cfg.elapsed_sec || []).map(function (s) { return fmtDur(s); }),
          axisLabel: { color: p.muted },
          axisLine: { lineStyle: { color: p.grid } },
        },
        yAxis: [
          { type: "value", name: "MiB", nameTextStyle: { color: p.muted }, axisLabel: { color: p.muted }, splitLine: { lineStyle: { color: p.grid, type: "dashed" } } },
          { type: "value", name: "Ops", nameTextStyle: { color: p.muted }, axisLabel: { color: p.muted }, splitLine: { show: false } },
        ],
        series: [
          { name: "Memory (MiB)", type: "line", smooth: true, showSymbol: false, lineStyle: { color: p.purple, width: 2 }, itemStyle: { color: p.purple }, data: cfg.rss_mb || [] },
          { name: "Disk (MiB)", type: "line", smooth: true, showSymbol: false, lineStyle: { color: p.teal, width: 2 }, itemStyle: { color: p.teal }, data: cfg.disk_mb || [] },
          { name: "Cumulative Ops", type: "line", smooth: true, showSymbol: false, yAxisIndex: 1, lineStyle: { color: p.pass, width: 2 }, itemStyle: { color: p.pass }, data: cfg.ops || [] },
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
