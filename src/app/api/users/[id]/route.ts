import { prisma } from "@/lib/prisma";
import { jsonError, requirePermission, hashPassword } from "@/lib/auth";
import { userSchema } from "@/lib/validators";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  try {
    await requirePermission("users:write");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const { id } = await params;
  const parsed = userSchema.partial().safeParse(await request.json());
  if (!parsed.success) return jsonError("Invalid payload");
  const user = await prisma.user.update({
    where: { id },
    data: {
      ...(parsed.data.email ? { email: parsed.data.email.toLowerCase() } : {}),
      ...(parsed.data.name ? { name: parsed.data.name } : {}),
      ...(parsed.data.role ? { role: parsed.data.role } : {}),
      ...(parsed.data.status ? { status: parsed.data.status } : {}),
      ...(parsed.data.password ? { passwordHash: await hashPassword(parsed.data.password) } : {}),
    },
    select: { id: true, email: true, name: true, role: true, status: true },
  });
  return Response.json(user);
}
