// Export reports to CSV / XLSX / HTML.

import Papa from "papaparse";
import * as XLSX from "xlsx";
import { formatMoney, formatPercent, formatDate } from "./utils";
import type { CoreMetrics, HealthScore } from "./finance-metrics";

export interface ReportData {
  title: string;
  generatedAt: Date;
  profile?: { name?: string; currency?: string };
  metrics?: CoreMetrics;
  health?: HealthScore;
  sections: ReportSection[];
  narrative?: string;
}

export interface ReportSection {
  title: string;
  description?: string;
  type: "table" | "kv" | "text";
  columns?: string[];
  rows?: (string | number)[][];
  kv?: { label: string; value: string }[];
  text?: string;
}

export function buildCSV(section: ReportSection): string {
  if (section.type === "table" && section.columns && section.rows) {
    return Papa.unparse({ fields: section.columns, data: section.rows });
  }
  if (section.type === "kv" && section.kv) {
    return Papa.unparse({ fields: ["Label", "Value"], data: section.kv.map((k) => [k.label, k.value]) });
  }
  return section.text || "";
}

export function buildMultiSheetXLSX(report: ReportData): ArrayBuffer {
  const wb = XLSX.utils.book_new();
  for (const s of report.sections) {
    let ws: XLSX.WorkSheet;
    if (s.type === "table" && s.columns && s.rows) {
      const aoa = [s.columns, ...s.rows];
      ws = XLSX.utils.aoa_to_sheet(aoa);
    } else if (s.type === "kv" && s.kv) {
      ws = XLSX.utils.aoa_to_sheet([["Label", "Value"], ...s.kv.map((k) => [k.label, k.value])]);
    } else {
      ws = XLSX.utils.aoa_to_sheet([[s.text || ""]]);
    }
    const sheetName = s.title.slice(0, 31).replace(/[\\/?*[\]:]/g, "_");
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
  }
  return XLSX.write(wb, { type: "array", bookType: "xlsx" });
}

export function buildHTMLReport(report: ReportData): string {
  const c = report.profile?.currency || "INR";
  const m = report.metrics;
  const css = `
    :root {
      --bg: #0a0a0f;
      --panel: #11121a;
      --panel-2: #1a1c26;
      --text: #e8e9ee;
      --muted: #8b8fa3;
      --border: rgba(255,255,255,0.06);
      --accent: #6366f1;
      --green: #10b981;
      --red: #ef4444;
      --amber: #f59e0b;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.55;
    }
    .container { max-width: 960px; margin: 0 auto; padding: 48px 32px; }
    .header { border-bottom: 1px solid var(--border); padding-bottom: 24px; margin-bottom: 32px; }
    .logo { display: inline-flex; align-items: center; gap: 8px; font-weight: 700; letter-spacing: -0.02em; }
    .logo .dot { width: 12px; height: 12px; border-radius: 4px; background: linear-gradient(135deg, #6366f1, #ec4899); }
    h1 { font-size: 32px; letter-spacing: -0.03em; margin: 16px 0 4px; }
    .meta { color: var(--muted); font-size: 13px; }
    .grid { display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); margin: 24px 0; }
    .stat { background: var(--panel); border: 1px solid var(--border); border-radius: 16px; padding: 18px 20px; }
    .stat .label { font-size: 12px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.08em; }
    .stat .value { font-size: 26px; font-weight: 600; margin-top: 8px; letter-spacing: -0.02em; }
    .stat.pos .value { color: var(--green); }
    .stat.neg .value { color: var(--red); }
    section { background: var(--panel); border: 1px solid var(--border); border-radius: 16px; padding: 24px; margin-bottom: 16px; }
    section h2 { font-size: 18px; margin: 0 0 4px; letter-spacing: -0.02em; }
    section p.desc { color: var(--muted); margin: 0 0 16px; font-size: 14px; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    th { text-align: left; color: var(--muted); font-weight: 500; padding: 12px 12px; border-bottom: 1px solid var(--border); font-size: 12px; text-transform: uppercase; letter-spacing: 0.04em; }
    td { padding: 12px 12px; border-bottom: 1px solid var(--border); }
    tr:last-child td { border-bottom: none; }
    .kv-row { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid var(--border); }
    .kv-row:last-child { border-bottom: none; }
    .kv-row .label { color: var(--muted); }
    .narrative { background: linear-gradient(135deg, rgba(99,102,241,0.08), rgba(236,72,153,0.06)); border: 1px solid var(--border); border-radius: 16px; padding: 24px; margin-bottom: 24px; white-space: pre-wrap; }
    .health-bar { display: flex; align-items: center; gap: 12px; margin: 12px 0; }
    .health-bar .bar { flex: 1; height: 8px; background: var(--panel-2); border-radius: 999px; overflow: hidden; }
    .health-bar .fill { height: 100%; background: linear-gradient(90deg, #ef4444, #f59e0b, #10b981); border-radius: 999px; }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; background: var(--panel-2); color: var(--muted); border: 1px solid var(--border); }
    .footer { margin-top: 40px; color: var(--muted); font-size: 12px; text-align: center; border-top: 1px solid var(--border); padding-top: 24px; }
    @media print {
      body { background: white; color: #111; }
      section, .stat, .narrative { background: white !important; border-color: #e5e5e5 !important; color: #111; }
      .stat .label, .meta, .footer, section p.desc { color: #666; }
      .narrative { background: #f5f5fa !important; }
      th { color: #666; border-color: #e5e5e5; }
      td { border-color: #e5e5e5; }
    }
  `;

  const statCards = m
    ? `
    <div class="grid">
      <div class="stat"><div class="label">Net worth</div><div class="value">${formatMoney(m.netWorth, c)}</div></div>
      <div class="stat pos"><div class="label">Monthly income</div><div class="value">${formatMoney(m.monthlyIncome, c)}</div></div>
      <div class="stat neg"><div class="label">Monthly expense</div><div class="value">${formatMoney(m.monthlyExpense, c)}</div></div>
      <div class="stat"><div class="label">Savings rate</div><div class="value">${formatPercent(m.savingsRate)}</div></div>
      <div class="stat"><div class="label">Debt-to-income</div><div class="value">${formatPercent(m.debtToIncome)}</div></div>
      <div class="stat"><div class="label">Emergency runway</div><div class="value">${m.emergencyFundMonths.toFixed(1)} mo</div></div>
    </div>
  `
    : "";

  const healthBlock = report.health
    ? `
    <section>
      <h2>Financial Health Score</h2>
      <p class="desc">${report.health.score}/100 — <span class="badge">${report.health.band}</span></p>
      <div class="health-bar">
        <div class="bar"><div class="fill" style="width:${report.health.score}%"></div></div>
        <strong>${report.health.score}</strong>
      </div>
      ${report.health.factors
        .map(
          (f) => `<div class="kv-row"><span class="label">${f.label} <small>(${f.weight}%)</small></span><span>${f.detail}</span></div>`
        )
        .join("")}
    </section>
  `
    : "";

  const sections = report.sections
    .map((s) => {
      if (s.type === "table" && s.columns && s.rows) {
        const headers = s.columns.map((h) => `<th>${escapeHtml(h)}</th>`).join("");
        const rows = s.rows
          .map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(String(c))}</td>`).join("")}</tr>`)
          .join("");
        return `<section><h2>${escapeHtml(s.title)}</h2>${
          s.description ? `<p class="desc">${escapeHtml(s.description)}</p>` : ""
        }<table><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table></section>`;
      }
      if (s.type === "kv" && s.kv) {
        return `<section><h2>${escapeHtml(s.title)}</h2>${
          s.description ? `<p class="desc">${escapeHtml(s.description)}</p>` : ""
        }${s.kv
          .map((k) => `<div class="kv-row"><span class="label">${escapeHtml(k.label)}</span><span>${escapeHtml(k.value)}</span></div>`)
          .join("")}</section>`;
      }
      return `<section><h2>${escapeHtml(s.title)}</h2><p>${escapeHtml(s.text || "")}</p></section>`;
    })
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(report.title)} — MoneyOS Local</title>
<style>${css}</style>
</head>
<body>
<div class="container">
  <div class="header">
    <div class="logo"><span class="dot"></span> MoneyOS Local</div>
    <h1>${escapeHtml(report.title)}</h1>
    <div class="meta">Generated ${formatDate(report.generatedAt, "long")} ${
    report.profile?.name ? "· " + escapeHtml(report.profile.name) : ""
  } · All data processed locally on your laptop</div>
  </div>
  ${statCards}
  ${report.narrative ? `<div class="narrative">${escapeHtml(report.narrative)}</div>` : ""}
  ${healthBlock}
  ${sections}
  <div class="footer">MoneyOS Local · Private offline finance intelligence · This report is for personal reference only.</div>
</div>
</body>
</html>`;
}

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
