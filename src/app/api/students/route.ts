import { prisma } from "@/lib/prisma";
import { jsonError, requirePermission } from "@/lib/auth";
import { studentSchema } from "@/lib/validators";
import { writeAudit, clientMeta } from "@/lib/audit";

export async function GET(request: Request) {
  try {
    await requirePermission("students:read");
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") ?? "";
    const classId = searchParams.get("classId") ?? undefined;
    const status = searchParams.get("status") ?? undefined;
    const page = Number(searchParams.get("page") ?? 1);
    const pageSize = Number(searchParams.get("pageSize") ?? 10);

    const where = {
      ...(classId ? { classId } : {}),
      ...(status ? { status: status as "ACTIVE" | "INACTIVE" | "WITHDRAWN" } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q } },
              { studentId: { contains: q } },
              { fatherName: { contains: q } },
              { cnic: { contains: q } },
              { phone: { contains: q } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.student.findMany({
        where,
        include: { class: true, section: true },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.student.count({ where }),
    ]);

    return Response.json({ items, total, page, pageSize });
  } catch (error: any) {
    const status = (error as { status?: number }).status ?? 500;
    return jsonError(error.message || "Failed to fetch students", status);
  }
}

export async function POST(request: Request) {
  let session;
  try {
    session = await requirePermission("students:write");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }

  const parsed = studentSchema.safeParse(await request.json());
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid student");

  const student = await prisma.student.create({
    data: {
      ...parsed.data,
      admissionDate: new Date(parsed.data.admissionDate),
    },
  });
  await writeAudit({
    userId: session.id,
    action: "CREATE",
    entity: "Student",
    entityId: student.id,
    summary: `Created student ${student.studentId}`,
    ...clientMeta(request),
  });
  return Response.json(student, { status: 201 });
}
