import { prisma } from "@/lib/prisma";
import { jsonError, requirePermission } from "@/lib/auth";
import { paymentSchema } from "@/lib/validators";
import { nextReceiptNumber, refreshInvoiceTotals } from "@/lib/billing";
import { writeAudit, clientMeta } from "@/lib/audit";
import { toNumber } from "@/lib/utils";

export async function GET(request: Request) {
  try {
    await requirePermission("collections:read");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const { searchParams } = new URL(request.url);
  const page = Number(searchParams.get("page") ?? 1);
  const pageSize = Number(searchParams.get("pageSize") ?? 10);
  const [items, total] = await Promise.all([
    prisma.payment.findMany({
      include: { student: true, invoice: true, collectedBy: { select: { name: true } } },
      orderBy: { paidAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.payment.count(),
  ]);
  return Response.json({ items, total, page, pageSize });
}

export async function POST(request: Request) {
  let session;
  try {
    session = await requirePermission("collections:write");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const parsed = paymentSchema.safeParse(await request.json());
  if (!parsed.success) return jsonError("Invalid payment");

  if (parsed.data.invoiceId) {
    const invoice = await prisma.invoice.findUniqueOrThrow({ where: { id: parsed.data.invoiceId } });
    const due = toNumber(invoice.total) - toNumber(invoice.paidAmount);
    if (parsed.data.amount > due + 0.01) return jsonError("Amount exceeds outstanding balance");
  }

  const payment = await prisma.payment.create({
    data: {
      receiptNumber: await nextReceiptNumber(),
      studentId: parsed.data.studentId,
      invoiceId: parsed.data.invoiceId,
      amount: parsed.data.amount,
      method: parsed.data.method,
      reference: parsed.data.reference,
      notes: parsed.data.notes,
      paidAt: parsed.data.paidAt ? new Date(parsed.data.paidAt) : new Date(),
      collectedById: session.id,
    },
  });
  if (parsed.data.invoiceId) await refreshInvoiceTotals(parsed.data.invoiceId);
  await writeAudit({
    userId: session.id,
    action: "COLLECT",
    entity: "Payment",
    entityId: payment.id,
    summary: `Collected ${payment.receiptNumber}`,
    ...clientMeta(request),
  });
  return Response.json(payment, { status: 201 });
}
