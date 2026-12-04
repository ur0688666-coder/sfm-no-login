import { prisma } from "@/lib/prisma";
import { jsonError, requirePermission } from "@/lib/auth";

export async function GET() {
  try {
    await requirePermission("students:read");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const classes = await prisma.class.findMany({
    include: { sections: { orderBy: { name: "asc" } } },
    orderBy: { sortOrder: "asc" },
  });
  return Response.json(classes);
}

export async function POST(request: Request) {
  try {
    await requirePermission("settings:write");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const body = await request.json();
  const klass = await prisma.class.create({
    data: {
      name: body.name,
      sortOrder: body.sortOrder ?? 0,
      sections: { create: (body.sections ?? ["A"]).map((name: string) => ({ name })) },
    },
    include: { sections: true },
  });
  return Response.json(klass, { status: 201 });
}
