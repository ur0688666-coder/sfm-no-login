import { prisma } from "@/lib/prisma";
import { jsonError, requirePermission } from "@/lib/auth";

export async function GET() {
  try {
    await requirePermission("settings:read");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const years = await prisma.academicYear.findMany({ orderBy: { startDate: "desc" } });
  return Response.json(years);
}

export async function POST(request: Request) {
  try {
    await requirePermission("settings:write");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const body = await request.json();
  if (body.isActive) {
    await prisma.academicYear.updateMany({ data: { isActive: false } });
  }
  const year = await prisma.academicYear.create({
    data: {
      name: body.name,
      startDate: new Date(body.startDate),
      endDate: new Date(body.endDate),
      isActive: Boolean(body.isActive),
    },
  });
  return Response.json(year, { status: 201 });
}
