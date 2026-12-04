import { prisma } from "@/lib/prisma";
import { jsonError, requirePermission } from "@/lib/auth";
import { toNumber } from "@/lib/utils";

export async function GET() {
  try {
    await requirePermission("dashboard:view");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const startOfMonth = new Date(startOfDay.getFullYear(), startOfDay.getMonth(), 1);
  const startOfYear = new Date(startOfDay.getFullYear(), 0, 1);

  const [students, invoices, todayPays, monthPays, yearPays, overdue] = await Promise.all([
    prisma.student.count({ where: { status: "ACTIVE" } }),
    prisma.invoice.findMany({ select: { total: true, paidAmount: true, status: true } }),
    prisma.payment.findMany({ where: { paidAt: { gte: startOfDay } } }),
    prisma.payment.findMany({ where: { paidAt: { gte: startOfMonth } } }),
    prisma.payment.findMany({ where: { paidAt: { gte: startOfYear } } }),
    prisma.invoice.count({ where: { status: { in: ["OVERDUE", "ISSUED", "PARTIAL"] }, dueDate: { lt: new Date() } } }),
  ]);

  const pending = invoices
    .filter((i: any) => i.status !== "PAID" && i.status !== "CANCELLED")
    .reduce((sum: number, i: any) => sum + Math.max(0, toNumber(i.total) - toNumber(i.paidAmount)), 0);

  const monthlyTrend = [];
  for (let i = 11; i >= 0; i -= 1) {
    const from = new Date(startOfMonth.getFullYear(), startOfMonth.getMonth() - i, 1);
    const to = new Date(from.getFullYear(), from.getMonth() + 1, 1);
    const payments = await prisma.payment.findMany({ where: { paidAt: { gte: from, lt: to } } });
    monthlyTrend.push({
      month: from.toLocaleString("en", { month: "short" }),
      amount: payments.reduce((s: number, p: any) => s + toNumber(p.amount), 0),
    });
  }

  const classRows = await prisma.class.findMany({
    include: { invoices: { select: { total: true, paidAmount: true } } },
    orderBy: { sortOrder: "asc" },
  });

  return Response.json({
    stats: {
      students,
      today: todayPays.reduce((s: number, p: any) => s + toNumber(p.amount), 0),
      month: monthPays.reduce((s: number, p: any) => s + toNumber(p.amount), 0),
      year: yearPays.reduce((s: number, p: any) => s + toNumber(p.amount), 0),
      pending,
      defaulters: overdue,
    },
    monthlyTrend,
    classWise: classRows.map((klass: any) => ({
      name: klass.name,
      collected: klass.invoices.reduce((s: number, i: any) => s + toNumber(i.paidAmount), 0),
      billed: klass.invoices.reduce((s: number, i: any) => s + toNumber(i.total), 0),
    })),
  });
}
