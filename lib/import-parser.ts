// Parse CSV/XLSX bank statements and map columns.

import Papa from "papaparse";
import * as XLSX from "xlsx";

export interface RawRow {
  [key: string]: any;
}

export interface ParsedFile {
  headers: string[];
  rows: RawRow[];
  source: "csv" | "xlsx";
}

export async function parseCSV(text: string): Promise<ParsedFile> {
  return new Promise((resolve, reject) => {
    Papa.parse<RawRow>(text, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        const headers = res.meta.fields || Object.keys(res.data[0] || {});
        resolve({ headers, rows: res.data, source: "csv" });
      },
      error: reject,
    });
  });
}

export function parseXLSX(buffer: ArrayBuffer): ParsedFile {
  const wb = XLSX.read(buffer, { type: "array" });
  const sheetName = wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<RawRow>(ws, { defval: "" });
  const headers = rows.length > 0 ? Object.keys(rows[0]) : [];
  return { headers, rows, source: "xlsx" };
}

export interface ColumnMapping {
  date?: string;
  description?: string;
  amount?: string;
  debit?: string;
  credit?: string;
  balance?: string;
  category?: string;
  merchant?: string;
}

const DATE_KEYS = ["date", "txn date", "transaction date", "value date", "posting date"];
const DESC_KEYS = ["description", "narration", "particulars", "details", "remarks", "memo"];
const AMT_KEYS = ["amount", "txn amount"];
const DEBIT_KEYS = ["debit", "withdrawal", "withdrawal amount", "withdrawal amt", "dr"];
const CREDIT_KEYS = ["credit", "deposit", "deposit amount", "deposit amt", "cr"];
const BALANCE_KEYS = ["balance", "running balance", "closing balance", "bal"];
const CATEGORY_KEYS = ["category", "type"];
const MERCHANT_KEYS = ["merchant", "payee", "to/from", "counterparty"];

function findMatch(headers: string[], candidates: string[]): string | undefined {
  for (const c of candidates) {
    const found = headers.find((h) => h.toLowerCase().trim() === c);
    if (found) return found;
  }
  for (const c of candidates) {
    const found = headers.find((h) => h.toLowerCase().includes(c));
    if (found) return found;
  }
  return undefined;
}

export function autoDetectMapping(headers: string[]): ColumnMapping {
  return {
    date: findMatch(headers, DATE_KEYS),
    description: findMatch(headers, DESC_KEYS),
    amount: findMatch(headers, AMT_KEYS),
    debit: findMatch(headers, DEBIT_KEYS),
    credit: findMatch(headers, CREDIT_KEYS),
    balance: findMatch(headers, BALANCE_KEYS),
    category: findMatch(headers, CATEGORY_KEYS),
    merchant: findMatch(headers, MERCHANT_KEYS),
  };
}

export interface NormalizedTxn {
  date: Date;
  description: string;
  amount: number; // positive = credit/income, negative = debit/expense
  balance?: number;
  merchant?: string;
  category?: string;
  raw: RawRow;
}

function parseDate(value: any): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  const s = String(value).trim();
  // Excel serial number
  const num = Number(s);
  if (!isNaN(num) && num > 25569 && num < 60000) {
    const ms = (num - 25569) * 86400 * 1000;
    return new Date(ms);
  }
  // Try common formats
  const formats: RegExp[] = [
    /^(\d{4})-(\d{1,2})-(\d{1,2})/, // YYYY-MM-DD
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})/, // DD/MM/YYYY or MM/DD/YYYY
    /^(\d{1,2})-(\d{1,2})-(\d{4})/,
    /^(\d{1,2})\.(\d{1,2})\.(\d{4})/,
  ];
  for (const f of formats) {
    const m = s.match(f);
    if (m) {
      const a = parseInt(m[1]);
      const b = parseInt(m[2]);
      const c = parseInt(m[3]);
      if (a > 1900) return new Date(a, b - 1, c);
      // Assume DD/MM/YYYY for non-US
      const year = c;
      return new Date(year, b - 1, a);
    }
  }
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

function parseNumber(value: any): number {
  if (value === null || value === undefined || value === "") return 0;
  if (typeof value === "number") return value;
  const s = String(value).replace(/[^0-9.\-]/g, "");
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
}

export function normalizeRows(rows: RawRow[], mapping: ColumnMapping): NormalizedTxn[] {
  return rows
    .map((row): NormalizedTxn | null => {
      const date = parseDate(mapping.date ? row[mapping.date] : null);
      if (!date) return null;
      const description = mapping.description ? String(row[mapping.description] || "").trim() : "";
      let amount = 0;
      if (mapping.amount) {
        amount = parseNumber(row[mapping.amount]);
      } else {
        const debit = mapping.debit ? parseNumber(row[mapping.debit]) : 0;
        const credit = mapping.credit ? parseNumber(row[mapping.credit]) : 0;
        amount = credit - debit;
      }
      const balance = mapping.balance ? parseNumber(row[mapping.balance]) : undefined;
      const merchant = mapping.merchant ? String(row[mapping.merchant] || "").trim() : undefined;
      const category = mapping.category ? String(row[mapping.category] || "").trim() : undefined;
      return { date, description, amount, balance, merchant, category, raw: row };
    })
    .filter((r): r is NormalizedTxn => r !== null && r.description.length > 0);
}

export function detectDuplicates(
  incoming: NormalizedTxn[],
  existing: { date: Date; amount: number; merchant?: string | null; notes?: string | null }[]
): Set<number> {
  const dupes = new Set<number>();
  for (let i = 0; i < incoming.length; i++) {
    const t = incoming[i];
    const tDay = t.date.toISOString().split("T")[0];
    const match = existing.find((e) => {
      const eDay = new Date(e.date).toISOString().split("T")[0];
      if (eDay !== tDay) return false;
      if (Math.abs(Math.abs(e.amount) - Math.abs(t.amount)) > 1) return false;
      const desc = (t.merchant || t.description || "").toLowerCase();
      const exDesc = (e.merchant || e.notes || "").toLowerCase();
      return desc.length > 0 && (desc.includes(exDesc.slice(0, 8)) || exDesc.includes(desc.slice(0, 8)));
    });
    if (match) dupes.add(i);
  }
  return dupes;
}
