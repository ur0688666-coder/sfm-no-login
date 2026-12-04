import { jsonError, requirePermission } from "@/lib/auth";
import { buildBulkSlipsPdf } from "@/lib/pdf";
import { writeAudit, clientMeta } from "@/lib/audit";

export async function POST(request: Request) {
  let session;
  try {
    session = await requirePermission("reports:export");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const body = await request.json();
  const ids: string[] = body.invoiceIds ?? [];
  if (ids.length === 0) return jsonError("Select at least one invoice");
  const bytes = await buildBulkSlipsPdf(ids);
  await writeAudit({
    userId: session.id,
    action: "PRINT",
    entity: "Invoice",
    summary: `Bulk generated ${ids.length} fee slips`,
    ...clientMeta(request),
  });
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="fee-slips-bulk.pdf"`,
    },
  });
}
