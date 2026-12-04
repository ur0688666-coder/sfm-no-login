import { prisma } from "@/lib/prisma";
import { jsonError, requirePermission } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    await requirePermission("fees:write");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const body = await request.json();
  const item = await prisma.studentCustomFee.upsert({
    where: { studentId_feeTypeId: { studentId: body.studentId, feeTypeId: body.feeTypeId } },
    update: { amount: body.amount, isActive: body.isActive ?? true, notes: body.notes },
    create: {
      studentId: body.studentId,
      feeTypeId: body.feeTypeId,
      amount: body.amount,
      notes: body.notes,
    },
  });
  return Response.json(item, { status: 201 });
}
