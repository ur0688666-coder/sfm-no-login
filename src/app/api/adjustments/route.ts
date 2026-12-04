import { prisma } from "@/lib/prisma";
import { jsonError, requirePermission } from "@/lib/auth";
import { scholarshipSchema, discountSchema, fineSchema } from "@/lib/validators";
import { refreshInvoiceTotals } from "@/lib/billing";
import { toNumber } from "@/lib/utils";

export async function GET() {
  try {
    await requirePermission("fees:read");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const [scholarships, discounts, fines] = await Promise.all([
    prisma.scholarship.findMany({ include: { student: true }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.discount.findMany({ include: { student: true }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.fine.findMany({ include: { student: true }, orderBy: { createdAt: "desc" }, take: 100 }),
  ]);
  return Response.json({ scholarships, discounts, fines });
}

export async function POST(request: Request) {
  try {
    await requirePermission("fees:write");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const body = await request.json();
  const kind = body.kind as "scholarship" | "discount" | "fine";

  if (kind === "scholarship") {
    const parsed = scholarshipSchema.safeParse(body);
    if (!parsed.success) return jsonError("Invalid scholarship");
    const item = await prisma.scholarship.create({
      data: {
        ...parsed.data,
        startDate: new Date(parsed.data.startDate),
        endDate: parsed.data.endDate ? new Date(parsed.data.endDate) : undefined,
      },
    });
    return Response.json(item, { status: 201 });
  }

  if (kind === "discount") {
    const parsed = discountSchema.safeParse(body);
    if (!parsed.success) return jsonError("Invalid discount");
    const item = await prisma.discount.create({
      data: parsed.data,
    });
    if (parsed.data.invoiceId) {
      const invoice = await prisma.invoice.findUniqueOrThrow({ where: { id: parsed.data.invoiceId } });
      const amount =
        parsed.data.type === "PERCENT"
          ? (toNumber(invoice.subtotal) * parsed.data.value) / 100
          : parsed.data.value;
      await prisma.invoiceItem.create({
        data: {
          invoiceId: invoice.id,
          kind: "DISCOUNT",
          description: parsed.data.reason,
          amount: -amount,
        },
      });
      await refreshInvoiceTotals(invoice.id);
    }
    return Response.json(item, { status: 201 });
  }

  if (kind === "fine") {
    const parsed = fineSchema.safeParse(body);
    if (!parsed.success) return jsonError("Invalid fine");
    const item = await prisma.fine.create({ data: parsed.data });
    if (parsed.data.invoiceId) {
      await prisma.invoiceItem.create({
        data: {
          invoiceId: parsed.data.invoiceId,
          kind: "FINE",
          description: parsed.data.reason,
          amount: parsed.data.amount,
        },
      });
      await refreshInvoiceTotals(parsed.data.invoiceId);
    }
    return Response.json(item, { status: 201 });
  }

  return jsonError("Unknown adjustment kind");
}
