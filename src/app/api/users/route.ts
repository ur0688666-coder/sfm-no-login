import { prisma } from "@/lib/prisma";
import { jsonError, requirePermission, hashPassword } from "@/lib/auth";
import { userSchema } from "@/lib/validators";
import { writeAudit, clientMeta } from "@/lib/audit";

export async function GET() {
  try {
    await requirePermission("users:read");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const users = await prisma.user.findMany({
    select: { id: true, email: true, name: true, role: true, status: true, lastLoginAt: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });
  return Response.json(users);
}

export async function POST(request: Request) {
  let session;
  try {
    session = await requirePermission("users:write");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const parsed = userSchema.safeParse(await request.json());
  if (!parsed.success || !parsed.data.password) return jsonError("Invalid user payload");
  const user = await prisma.user.create({
    data: {
      email: parsed.data.email.toLowerCase(),
      name: parsed.data.name,
      role: parsed.data.role,
      status: parsed.data.status ?? "ACTIVE",
      passwordHash: await hashPassword(parsed.data.password),
    },
    select: { id: true, email: true, name: true, role: true, status: true },
  });
  await writeAudit({
    userId: session.id,
    action: "CREATE",
    entity: "User",
    entityId: user.id,
    summary: `Created user ${user.email}`,
    ...clientMeta(request),
  });
  return Response.json(user, { status: 201 });
}
