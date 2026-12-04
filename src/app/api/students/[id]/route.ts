import { prisma } from "@/lib/prisma";
import { jsonError, requirePermission } from "@/lib/auth";
import { studentSchema } from "@/lib/validators";
import { writeAudit, clientMeta } from "@/lib/audit";

type Params = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Params) {
  try {
    await requirePermission("students:read");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const { id } = await params;
  const student = await prisma.student.findUnique({
    where: { id },
    include: {
      class: true,
      section: true,
      scholarships: true,
      customFees: { include: { feeType: true } },
      invoices: { orderBy: { createdAt: "desc" }, take: 12, include: { payments: true } },
      payments: { orderBy: { paidAt: "desc" }, take: 10 },
    },
  });
  if (!student) return jsonError("Student not found", 404);
  return Response.json(student);
}

export async function PATCH(request: Request, { params }: Params) {
  let session;
  try {
    session = await requirePermission("students:write");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const { id } = await params;
  const parsed = studentSchema.partial().safeParse(await request.json());
  if (!parsed.success) return jsonError("Invalid payload");
  const data = { ...parsed.data };
  if (data.admissionDate) data.admissionDate = new Date(data.admissionDate).toISOString();
  const student = await prisma.student.update({
    where: { id },
    data: {
      ...parsed.data,
      ...(parsed.data.admissionDate ? { admissionDate: new Date(parsed.data.admissionDate) } : {}),
    },
  });
  await writeAudit({
    userId: session.id,
    action: "UPDATE",
    entity: "Student",
    entityId: student.id,
    summary: `Updated student ${student.studentId}`,
    ...clientMeta(request),
  });
  return Response.json(student);
}

export async function DELETE(request: Request, { params }: Params) {
  let session;
  try {
    session = await requirePermission("students:write");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const { id } = await params;
  const student = await prisma.student.update({ where: { id }, data: { status: "INACTIVE" } });
  await writeAudit({
    userId: session.id,
    action: "DELETE",
    entity: "Student",
    entityId: student.id,
    summary: `Deactivated student ${student.studentId}`,
    ...clientMeta(request),
  });
  return Response.json({ ok: true });
}
