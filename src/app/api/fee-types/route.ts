import { prisma } from "@/lib/prisma";
import { jsonError, requirePermission } from "@/lib/auth";
import { feeTypeSchema } from "@/lib/validators";
import { writeAudit, clientMeta } from "@/lib/audit";

export async function GET() {
  try {
    await requirePermission("fees:read");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const items = await prisma.feeType.findMany({ orderBy: { name: "asc" } });
  return Response.json(items);
}

export async function POST(request: Request) {
  let session;
  try {
    session = await requirePermission("fees:write");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const parsed = feeTypeSchema.safeParse(await request.json());
  if (!parsed.success) return jsonError("Invalid fee type");
  const item = await prisma.feeType.create({ data: parsed.data });
  await writeAudit({
    userId: session.id,
    action: "CREATE",
    entity: "FeeType",
    entityId: item.id,
    summary: `Created fee type ${item.name}`,
    ...clientMeta(request),
  });
  return Response.json(item, { status: 201 });
}
