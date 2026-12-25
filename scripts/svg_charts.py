#!/usr/bin/env python3
"""Zero-dependency SVG chart generator for NaatiDB verification scorecards."""

import csv
import html
import math
import os
from typing import List, Optional, Tuple


# NaatiDB Obsidian + Teal palette
BG = "#111113"
PANEL = "#18181B"
GRID = "#27272A"
TEXT = "#FAFAFA"
MUTED = "#A1A1AA"
GREEN = "#10B981"
RED = "#EF4444"
AMBER = "#F59E0B"
SLATE = "#71717A"
BLUE = "#38BDF8"
PURPLE = "#A78BFA"
TEAL = "#2DD4BF"


def _esc(val: object) -> str:
    return html.escape(str(val), quote=True)


def _safe_float(val: object, default: float = 0.0) -> float:
    try:
        f = float(val)  # type: ignore[arg-type]
    except (TypeError, ValueError):
        return default
    return f if math.isfinite(f) else default


def _fmt_dur(seconds: float) -> str:
    s = max(0.0, _safe_float(seconds, 0.0))
    if s <= 0.0:
        return "0s"
    if s < 60.0:
        return f"{s:.1f}s"
    total = int(round(s))
    if total < 3600:
        m, rem = divmod(total, 60)
        return f"{m}m {rem:02d}s"
    h, rem = divmod(total, 3600)
    return f"{h}h {(rem // 60):02d}m"


def _status_color(st: str) -> str:
    return {"PASS": GREEN, "FAIL": RED, "WARN": AMBER, "SKIP": SLATE}.get(st.upper(), TEAL)


def _fmt_bytes(b: float) -> str:
    b = max(0.0, _safe_float(b))
    if b >= 1e9:
        return f"{b / 1e9:.2f} GB"
    if b >= 1e6:
        return f"{b / 1e6:.1f} MB"
    if b >= 1e3:
        return f"{b / 1e3:.1f} KB"
    return f"{b:.0f} B"


def _polyline(points: List[Tuple[float, float]]) -> str:
    return " ".join(f"{x:.1f},{y:.1f}" for x, y in points)


def render_suite_durations(summary: dict, out_path: str) -> Optional[str]:
    suites = summary.get("suites") or []
    if not suites:
        return None
    row_h = 28
    pad_top = 54
    pad_bottom = 26
    pad_left = 210
    pad_right = 130
    width = 820
    height = pad_top + pad_bottom + row_h * len(suites)
    bar_max_w = width - pad_left - pad_right
    max_dur = max((_safe_float(s.get("duration_sec"), 0.0) for s in suites), default=1.0)
    max_dur = max(max_dur, 0.1)

    track = summary.get("track") or summary.get("profile") or "run"
    title = f"Suite Durations & Status — {track} ({summary.get('table_am', 'heap')})"
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}" font-family="Inter,ui-sans-serif,system-ui,-apple-system,sans-serif">',
        f'<rect width="{width}" height="{height}" rx="10" fill="{BG}" stroke="{GRID}"/>',
        f'<text x="20" y="30" fill="{TEXT}" font-size="14" font-weight="700">{_esc(title)}</text>',
    ]
    for i, s in enumerate(suites):
        y = pad_top + i * row_h
        sid = str(s.get("suite_id", "unknown"))
        st = str(s.get("status", "FAIL") or "FAIL").upper()
        dur = max(0.0, _safe_float(s.get("duration_sec"), 0.0))
        bw = max(3.0, (dur / max_dur) * bar_max_w) if dur > 0 else 2.0
        col = _status_color(st)
        parts.append(f'<text x="{pad_left - 10}" y="{y + 15}" fill="{TEXT}" font-size="12" text-anchor="end">{_esc(sid)}</text>')
        parts.append(f'<rect x="{pad_left}" y="{y + 4}" width="{bar_max_w}" height="14" rx="4" fill="{PANEL}"/>')
        parts.append(f'<rect x="{pad_left}" y="{y + 4}" width="{bw:.1f}" height="14" rx="4" fill="{col}"/>')
        parts.append(f'<text x="{pad_left + bar_max_w + 10}" y="{y + 15}" fill="{col}" font-size="11" font-weight="600">{_esc(st)} {_esc(_fmt_dur(dur))}</text>')
    parts.append("</svg>")
    with open(out_path, "w", encoding="utf-8") as f:
        f.write("\n".join(parts))
    return out_path


def render_soak_telemetry(csv_path: str, out_path: str) -> Optional[str]:
    if not os.path.isfile(csv_path):
        return None
    xs: List[float] = []
    mems: List[float] = []
    disks_mb: List[float] = []
    ops: List[float] = []
    with open(csv_path, "r", encoding="utf-8", errors="replace") as f:
        for r in csv.DictReader(f):
            try:
                x = float(r.get("elapsed_sec") or 0)
                mem = float(r.get("rss_mb") or 0)
                d_mb = float(r.get("disk_bytes") or 0) / (1024.0 * 1024.0)
                op = float(r.get("ops_cumulative") or 0)
            except (TypeError, ValueError):
                continue
            if not all(math.isfinite(v) for v in (x, mem, d_mb, op)):
                continue
            xs.append(x)
            mems.append(mem)
            disks_mb.append(d_mb)
            ops.append(op)
    if len(xs) < 2:
        return None

    x_min, x_max = min(xs), max(xs)
    x_span = max(1.0, x_max - x_min)

    panels = [
        ("Memory / RSS (MiB)", mems, PURPLE),
        ("Table Storage Footprint (MiB)", disks_mb, TEAL),
        ("Cumulative Transactions", ops, GREEN),
    ]
    width = 820
    panel_h = 115
    gap = 28
    pad_l, pad_r, pad_t = 76, 30, 52
    height = pad_t + len(panels) * (panel_h + gap) + 14
    plot_w = width - pad_l - pad_r

    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}" font-family="Inter,ui-sans-serif,system-ui,-apple-system,sans-serif">',
        f'<rect width="{width}" height="{height}" rx="10" fill="{BG}" stroke="{GRID}"/>',
        f'<text x="20" y="30" fill="{TEXT}" font-size="14" font-weight="700">Soak Endurance Telemetry ({_esc(_fmt_dur(x_max))}, {len(xs)} samples)</text>',
    ]
    for idx, (label, vals, col) in enumerate(panels):
        top = pad_t + idx * (panel_h + gap)
        vmin, vmax = min(vals), max(vals)
        if vmax <= vmin:
            vmax = vmin + 1.0
        pts = []
        for x, v in zip(xs, vals):
            px = pad_l + ((x - x_min) / x_span) * plot_w
            py = top + panel_h - 14 - ((v - vmin) / (vmax - vmin)) * (panel_h - 36)
            pts.append((px, py))
        parts.append(f'<rect x="{pad_l}" y="{top}" width="{plot_w}" height="{panel_h}" rx="6" fill="{PANEL}" stroke="{GRID}"/>')
        parts.append(f'<text x="{pad_l + 10}" y="{top + 16}" fill="{TEXT}" font-size="12" font-weight="600">{_esc(label)}</text>')
        parts.append(f'<text x="{pad_l + plot_w - 10}" y="{top + 16}" fill="{MUTED}" font-size="11" text-anchor="end">start={vals[0]:,.1f}  peak={max(vals):,.1f}  end={vals[-1]:,.1f}</text>')
        parts.append(f'<polyline fill="none" stroke="{col}" stroke-width="2.5" points="{_polyline(pts)}"/>')
    parts.append(f'<text x="{pad_l}" y="{height - 10}" fill="{MUTED}" font-size="11">0s</text>')
    parts.append(f'<text x="{pad_l + plot_w}" y="{height - 10}" fill="{MUTED}" font-size="11" text-anchor="end">{_esc(_fmt_dur(x_max))}</text>')
    parts.append("</svg>")
    with open(out_path, "w", encoding="utf-8") as f:
        f.write("\n".join(parts))
    return out_path


def render_clickbench_ratio(summary: dict, out_path: str) -> Optional[str]:
    cb = next((s for s in (summary.get("suites") or []) if s.get("suite_id") == "15_clickbench"), None)
    if not cb:
        return None
    m = cb.get("metrics", {}) or {}
    t_bytes = _safe_float(m.get("target_disk_bytes"), 0.0)
    r_bytes = _safe_float(m.get("ref_disk_bytes"), 0.0)
    if t_bytes <= 0 or r_bytes <= 0:
        return None
    ratio = r_bytes / t_bytes
    max_b = max(t_bytes, r_bytes)
    width, height = 760, 165
    pad_l, bar_w = 180, 440
    t_am = str(summary.get("table_am", "target"))
    r_am = str(summary.get("reference_am", "heap"))
    tw = max(4.0, (t_bytes / max_b) * bar_w)
    rw = max(4.0, (r_bytes / max_b) * bar_w)
    footer = f"Rows={_esc(m.get('rows', '?'))} | Queries={_esc(m.get('queries_passed', '?'))}/{_esc(m.get('queries_run', '?'))} | Total query time={_esc(m.get('total_query_ms', '?'))}ms"
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}" font-family="Inter,ui-sans-serif,system-ui,-apple-system,sans-serif">',
        f'<rect width="{width}" height="{height}" rx="10" fill="{BG}" stroke="{GRID}"/>',
        f'<text x="20" y="32" fill="{TEXT}" font-size="14" font-weight="700">ClickBench 105-Column Storage Footprint — {ratio:.2f}× smaller vs {_esc(r_am)}</text>',
        f'<text x="{pad_l - 12}" y="76" fill="{TEXT}" font-size="13" text-anchor="end">{_esc(t_am)}</text>',
        f'<rect x="{pad_l}" y="58" width="{bar_w}" height="26" rx="5" fill="{PANEL}"/>',
        f'<rect x="{pad_l}" y="58" width="{tw:.1f}" height="26" rx="5" fill="{TEAL}"/>',
        f'<text x="{pad_l + bar_w + 12}" y="76" fill="{TEAL}" font-size="12" font-weight="600">{_esc(_fmt_bytes(t_bytes))}</text>',
        f'<text x="{pad_l - 12}" y="118" fill="{TEXT}" font-size="13" text-anchor="end">{_esc(r_am)} (ref)</text>',
        f'<rect x="{pad_l}" y="100" width="{bar_w}" height="26" rx="5" fill="{PANEL}"/>',
        f'<rect x="{pad_l}" y="100" width="{rw:.1f}" height="26" rx="5" fill="{SLATE}"/>',
        f'<text x="{pad_l + bar_w + 12}" y="118" fill="{MUTED}" font-size="12">{_esc(_fmt_bytes(r_bytes))}</text>',
        f'<text x="20" y="150" fill="{MUTED}" font-size="11">{footer}</text>',
        "</svg>",
    ]
    with open(out_path, "w", encoding="utf-8") as f:
        f.write("\n".join(parts))
    return out_path


def render_oltp_throughput(summary: dict, out_path: str) -> Optional[str]:
    bars: List[Tuple[str, float, str, str]] = []
    for s in (summary.get("suites") or []):
        sid = s.get("suite_id")
        m = s.get("metrics", {}) or {}
        if sid == "09_tpcc_oltp" and _safe_float(m.get("tps")) > 0:
            bars.append(("TPC-C (py)", _safe_float(m["tps"]), "TPS", TEAL))
        elif sid == "10_pgbench_postgresbench":
            if _safe_float(m.get("rw_tps")) > 0:
                bars.append(("pgbench RW", _safe_float(m["rw_tps"]), "TPS", TEAL))
            if _safe_float(m.get("ro_prepared_tps")) > 0:
                bars.append(("pgbench RO (prep)", _safe_float(m["ro_prepared_tps"]), "TPS", GREEN))
        elif sid == "11_ycsb_sysbench":
            if _safe_float(m.get("ycsb_A_ops_s")) > 0:
                bars.append(("YCSB A", _safe_float(m["ycsb_A_ops_s"]), "ops/s", PURPLE))
            if _safe_float(m.get("ycsb_C_ops_s")) > 0:
                bars.append(("YCSB C", _safe_float(m["ycsb_C_ops_s"]), "ops/s", PURPLE))
        elif sid == "19_benchbase" and _safe_float(m.get("goodput_rps")) > 0:
            bars.append((f"BenchBase {str(m.get('benchmark', '')).upper()}", _safe_float(m["goodput_rps"]), "req/s", TEAL))
        elif sid == "20_hammerdb" and _safe_float(m.get("nopm")) > 0:
            bars.append(("HammerDB TPROC-C", _safe_float(m["nopm"]), "NOPM", AMBER))
    if not bars:
        return None
    row_h = 30
    pad_t, pad_b, pad_l, pad_r = 52, 22, 180, 140
    width = 780
    height = pad_t + pad_b + len(bars) * row_h
    bar_max_w = width - pad_l - pad_r
    max_v = max(v for _, v, _, _ in bars) or 1.0
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}" font-family="Inter,ui-sans-serif,system-ui,-apple-system,sans-serif">',
        f'<rect width="{width}" height="{height}" rx="10" fill="{BG}" stroke="{GRID}"/>',
        f'<text x="20" y="30" fill="{TEXT}" font-size="14" font-weight="700">OLTP Throughput Summary ({_esc(summary.get("table_am", "heap"))})</text>',
    ]
    for i, (lbl, val, unit, col) in enumerate(bars):
        y = pad_t + i * row_h
        bw = max(4.0, (val / max_v) * bar_max_w)
        parts.append(f'<text x="{pad_l - 10}" y="{y + 16}" fill="{TEXT}" font-size="12" text-anchor="end">{_esc(lbl)}</text>')
        parts.append(f'<rect x="{pad_l}" y="{y + 4}" width="{bar_max_w}" height="16" rx="4" fill="{PANEL}"/>')
        parts.append(f'<rect x="{pad_l}" y="{y + 4}" width="{bw:.1f}" height="16" rx="4" fill="{col}"/>')
        parts.append(f'<text x="{pad_l + bar_max_w + 10}" y="{y + 16}" fill="{TEXT}" font-size="11" font-weight="600">{val:,.1f} {_esc(unit)}</text>')
    parts.append("</svg>")
    with open(out_path, "w", encoding="utf-8") as f:
        f.write("\n".join(parts))
    return out_path


def generate_all_charts(run_dir: str, summary: dict, charts_out_dir: Optional[str] = None) -> List[str]:
    """Generate SVG charts into charts_out_dir (without mutating run_dir when specified)."""
    charts_dir = charts_out_dir or os.path.join(run_dir, "artifacts", "charts")
    os.makedirs(charts_dir, exist_ok=True)
    emitted: List[str] = []
    for name, res in [
        ("suite_durations.svg", render_suite_durations(summary, os.path.join(charts_dir, "suite_durations.svg"))),
        ("soak_telemetry.svg", render_soak_telemetry(os.path.join(run_dir, "artifacts", "soak_telemetry.csv"), os.path.join(charts_dir, "soak_telemetry.svg"))),
        ("clickbench_ratio.svg", render_clickbench_ratio(summary, os.path.join(charts_dir, "clickbench_ratio.svg"))),
        ("oltp_throughput.svg", render_oltp_throughput(summary, os.path.join(charts_dir, "oltp_throughput.svg"))),
    ]:
        if res:
            emitted.append(name)
    return emitted
