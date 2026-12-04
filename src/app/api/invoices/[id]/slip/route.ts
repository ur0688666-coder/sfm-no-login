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
  const bytes = await buildFeeSlipPdf(id);
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="fee-slip-${id}.pdf"`,
    },
  });
}
