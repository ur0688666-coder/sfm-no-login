import { prisma } from "@/lib/prisma";
import { jsonError, requirePermission } from "@/lib/auth";
import { generateMonthlyInvoices } from "@/lib/billing";
import { writeAudit, clientMeta } from "@/lib/audit";

export async function GET(request: Request) {
  try {
    await requirePermission("collections:read");
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") ?? "";
    const status = searchParams.get("status") ?? undefined;
    const classId = searchParams.get("classId") ?? undefined;
    const page = Number(searchParams.get("page") ?? 1);
    const pageSize = Number(searchParams.get("pageSize") ?? 10);
    const where = {
      ...(status ? { status: status as never } : {}),
      ...(classId ? { classId } : {}),
      ...(q
        ? {
            OR: [
              { invoiceNumber: { contains: q } },
              { student: { name: { contains: q } } },
              { student: { studentId: { contains: q } } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        include: { student: { include: { class: true, section: true } } },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.invoice.count({ where }),
    ]);
    return Response.json({ items, total, page, pageSize });
  } catch (error: any) {
    const status = (error as { status?: number }).status ?? 500;
    return jsonError(error.message || "Failed to fetch invoices", status);
  }
}

export async function POST(request: Request) {
  let session;
  try {
    session = await requirePermission("fees:write");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const body = await request.json();
  const result = await generateMonthlyInvoices({
    month: Number(body.month),
    year: Number(body.year),
    classId: body.classId,
    studentId: body.studentId,
  });
  await writeAudit({
    userId: session.id,
    action: "GENERATE",
    entity: "Invoice",
    summary: `Generated ${result.created.length} invoices`,
    metadata: result,
    ...clientMeta(request),
  });
  return Response.json(result);
}
