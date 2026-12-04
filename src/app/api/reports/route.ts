import { prisma } from "@/lib/prisma";
import { jsonError, requirePermission } from "@/lib/auth";
import { collectionWorkbook } from "@/lib/excel";
import { toNumber, monthName, formatMoney } from "@/lib/utils";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { writeAudit, clientMeta } from "@/lib/audit";

function startEnd(type: string, date = new Date()) {
  if (type === "daily") {
    const from = new Date(date);
    from.setHours(0, 0, 0, 0);
    const to = new Date(from);
    to.setDate(to.getDate() + 1);
    return { from, to };
  }
  if (type === "monthly") {
    const from = new Date(date.getFullYear(), date.getMonth(), 1);
    const to = new Date(date.getFullYear(), date.getMonth() + 1, 1);
    return { from, to };
  }
  const from = new Date(date.getFullYear(), 0, 1);
  const to = new Date(date.getFullYear() + 1, 0, 1);
  return { from, to };
}

async function reportRows(type: string) {
  if (type === "pending" || type === "defaulters") {
    const invoices = await prisma.invoice.findMany({
      where: {
        status: { in: ["ISSUED", "PARTIAL", "OVERDUE"] },
        ...(type === "defaulters" ? { dueDate: { lt: new Date() } } : {}),
      },
      include: { student: { include: { class: true, section: true } } },
      orderBy: { dueDate: "asc" },
    });
    return invoices.map((invoice: any) => ({
      Invoice: invoice.invoiceNumber,
      Student: invoice.student.name,
      Class: `${invoice.student.class.name}-${invoice.student.section.name}`,
      Due: invoice.dueDate.toISOString().slice(0, 10),
      Total: toNumber(invoice.total),
      Paid: toNumber(invoice.paidAmount),
      Balance: toNumber(invoice.total) - toNumber(invoice.paidAmount),
      Status: invoice.status,
    }));
  }

  if (type === "class-wise") {
    const classes = await prisma.class.findMany({
      include: { invoices: true },
      orderBy: { sortOrder: "asc" },
    });
    return classes.map((klass: any) => ({
      Class: klass.name,
      Billed: klass.invoices.reduce((s: number, i: any) => s + toNumber(i.total), 0),
      Collected: klass.invoices.reduce((s: number, i: any) => s + toNumber(i.paidAmount), 0),
      Pending: klass.invoices.reduce((s: number, i: any) => s + Math.max(0, toNumber(i.total) - toNumber(i.paidAmount)), 0),
    }));
  }

  const rangeType = type === "yearly" ? "yearly" : type === "monthly" ? "monthly" : "daily";
  const { from, to } = startEnd(rangeType);
  const payments = await prisma.payment.findMany({
    where: { paidAt: { gte: from, lt: to } },
    include: { student: true, collectedBy: true },
    orderBy: { paidAt: "desc" },
  });
  return payments.map((payment: any) => ({
    Receipt: payment.receiptNumber,
    Date: payment.paidAt.toISOString().slice(0, 10),
    Student: payment.student.name,
    Method: payment.method,
    Amount: toNumber(payment.amount),
    Collector: payment.collectedBy.name,
  }));
}

async function reportPdf(title: string, rows: Record<string, string | number>[]) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([841.89, 595.28]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  page.drawText(title, { x: 40, y: 555, size: 18, font: bold, color: rgb(0.07, 0.18, 0.35) });
  page.drawText(new Date().toLocaleString(), { x: 40, y: 538, size: 9, font, color: rgb(0.4, 0.4, 0.4) });
  let y = 510;
  if (rows[0]) {
    page.drawText(Object.keys(rows[0]).join("  |  "), { x: 40, y, size: 9, font: bold });
    y -= 16;
    for (const row of rows.slice(0, 28)) {
      page.drawText(Object.values(row).join("  |  ").slice(0, 140), { x: 40, y, size: 8, font });
      y -= 14;
    }
  } else {
    page.drawText("No records found.", { x: 40, y, size: 12, font });
  }
  return pdf.save();
}

export async function GET(request: Request) {
  let session;
  try {
    session = await requirePermission("reports:read");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") ?? "daily";
  const format = searchParams.get("format") ?? "json";
  const rows = await reportRows(type);
  const titleMap: Record<string, string> = {
    daily: "Daily Collection",
    monthly: "Monthly Collection",
    yearly: "Yearly Collection",
    pending: "Pending Fees",
    defaulters: "Defaulters",
    "class-wise": "Class-wise Collection",
  };
  const title = titleMap[type] ?? "Report";

  if (format === "xlsx") {
    await writeAudit({
      userId: session.id,
      action: "EXPORT",
      entity: "Report",
      summary: `Exported ${title} to Excel`,
      ...clientMeta(request),
    });
    const buffer = await collectionWorkbook(rows, title);
    return new Response(buffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${type}-report.xlsx"`,
      },
    });
  }

  if (format === "pdf") {
    await writeAudit({
      userId: session.id,
      action: "EXPORT",
      entity: "Report",
      summary: `Exported ${title} to PDF`,
      ...clientMeta(request),
    });
    const bytes = await reportPdf(title, rows);
    return new Response(Buffer.from(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${type}-report.pdf"`,
      },
    });
  }

  const total = rows.reduce((sum: number, row: Record<string, string | number>) => sum + (typeof row.Amount === "number" ? row.Amount : typeof row.Balance === "number" ? row.Balance : typeof row.Collected === "number" ? row.Collected : 0), 0);
  return Response.json({ title, rows, total, generatedAt: new Date().toISOString(), moneyHint: formatMoney(total), periodLabel: monthName(new Date().getMonth() + 1) });
}
