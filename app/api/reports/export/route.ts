import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withProfile } from "@/lib/api-auth";
import {
  buildMonthlyReport,
  buildYearlyReport,
  buildTransactionReport,
  buildAssetReport,
  buildLiabilityReport,
  buildInvestmentReport,
  buildSubscriptionReport,
  buildHealthReport,
  type ReportSource,
} from "@/lib/report-builders";
import { buildCSV, buildHTMLReport, buildMultiSheetXLSX, type ReportData } from "@/lib/report-export";
import { aiReportNarrative } from "@/lib/ai";

async function loadSource(profileId: string, profileMeta: { name: string; currency: string }): Promise<ReportSource> {
  const scope = { profileId };
  const [transactions, assets, liabilities, investments, subscriptions] = await Promise.all([
    prisma.transaction.findMany({ where: scope, orderBy: { date: "desc" }, include: { account: true } }),
    prisma.asset.findMany({ where: scope }),
    prisma.liability.findMany({ where: scope }),
    prisma.investment.findMany({ where: scope }),
    prisma.subscription.findMany({ where: scope }),
  ]);
  return { profile: profileMeta, transactions, assets, liabilities, investments, subscriptions };
}

function pickReport(name: string, src: ReportSource): ReportData {
  switch (name) {
    case "monthly": return buildMonthlyReport(src);
    case "yearly": return buildYearlyReport(src);
    case "transactions": return buildTransactionReport(src);
    case "assets": return buildAssetReport(src);
    case "liabilities": return buildLiabilityReport(src);
    case "investments": return buildInvestmentReport(src);
    case "subscriptions": return buildSubscriptionReport(src);
    case "health": return buildHealthReport(src);
    default: return buildMonthlyReport(src);
  }
}

export const GET = withProfile(async (profile, req: NextRequest) => {
  const url = new URL(req.url);
  const name = url.searchParams.get("name") || "monthly";
  const format = (url.searchParams.get("format") || "html").toLowerCase();
  const narrative = url.searchParams.get("narrative") === "1";

  const src = await loadSource(profile.id, { name: profile.name, currency: profile.currency });
  const report = pickReport(name, src);

  if (narrative) {
    try {
      report.narrative = await aiReportNarrative({
        metrics: report.metrics,
        topCategories: (report.sections.find((s) => s.title === "Top expense categories") as any)?.rows || [],
      });
    } catch { /* ignore */ }
  }

  const filenameBase = `${name}-report-${new Date().toISOString().split("T")[0]}`;

  if (format === "html") {
    return new NextResponse(buildHTMLReport(report), {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": `inline; filename="${filenameBase}.html"`,
      },
    });
  }
  if (format === "csv") {
    const csv = report.sections.map((s) => `\n# ${s.title}\n${buildCSV(s)}`).join("\n");
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filenameBase}.csv"`,
      },
    });
  }
  if (format === "xlsx") {
    const buf = buildMultiSheetXLSX(report);
    return new NextResponse(buf, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filenameBase}.xlsx"`,
      },
    });
  }
  return NextResponse.json({ error: "Unknown format" }, { status: 400 });
});
