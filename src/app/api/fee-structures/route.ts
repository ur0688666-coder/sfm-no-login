import { prisma } from "@/lib/prisma";
import { jsonError, requirePermission } from "@/lib/auth";
import { feeStructureSchema } from "@/lib/validators";

export async function GET(request: Request) {
  try {
    await requirePermission("fees:read");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const { searchParams } = new URL(request.url);
  const classId = searchParams.get("classId") ?? undefined;
  const academicYearId = searchParams.get("academicYearId") ?? undefined;
  const items = await prisma.feeStructure.findMany({
    where: { ...(classId ? { classId } : {}), ...(academicYearId ? { academicYearId } : {}) },
    include: { feeType: true, class: true, academicYear: true },
    orderBy: [{ class: { sortOrder: "asc" } }, { feeType: { name: "asc" } }],
  });
  return Response.json(items);
}

export async function POST(request: Request) {
  try {
    await requirePermission("fees:write");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const parsed = feeStructureSchema.safeParse(await request.json());
  if (!parsed.success) return jsonError("Invalid fee structure");
  const item = await prisma.feeStructure.upsert({
    where: {
      feeTypeId_classId_academicYearId: {
        feeTypeId: parsed.data.feeTypeId,
        classId: parsed.data.classId,
        academicYearId: parsed.data.academicYearId,
      },
    },
    update: { amount: parsed.data.amount, dueDay: parsed.data.dueDay ?? 10 },
    create: {
      feeTypeId: parsed.data.feeTypeId,
      classId: parsed.data.classId,
      academicYearId: parsed.data.academicYearId,
      amount: parsed.data.amount,
      dueDay: parsed.data.dueDay ?? 10,
    },
    include: { feeType: true, class: true, academicYear: true },
  });
  return Response.json(item, { status: 201 });
}
