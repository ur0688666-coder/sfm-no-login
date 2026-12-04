import { prisma } from "@/lib/prisma";
import { jsonError, requirePermission } from "@/lib/auth";
import { buildFeeSlipPdf } from "@/lib/pdf";

type Params = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Params) {
  try {
    await requirePermission("collections:read");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const { id } = await params;
  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: {
      student: { include: { class: true, section: true } },
      items: true,
      payments: { orderBy: { paidAt: "desc" } },
    },
  });
  if (!invoice) return jsonError("Invoice not found", 404);
  return Response.json(invoice);
}

export async function POST(request: Request, { params }: Params) {
  try {
    await requirePermission("reports:export");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const { id } = await params;
  const url = new URL(request.url);
  if (url.searchParams.get("pdf") !== "1" && request.headers.get("accept")?.includes("application/json")) {
    return jsonError("Use /slip for PDF");
  }
  const bytes = await buildFeeSlipPdf(id);
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="fee-slip-${id}.pdf"`,
    },
  });
}
