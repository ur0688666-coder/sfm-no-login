import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { AUTH_COOKIE, getSession } from "@/lib/auth";
import { writeAudit, clientMeta } from "@/lib/audit";

export async function POST(request: Request) {
  const session = await getSession();
  if (session) {
    await prisma.session.deleteMany({ where: { userId: session.id } });
    await writeAudit({
      userId: session.id,
      action: "LOGOUT",
      entity: "User",
      entityId: session.id,
      summary: `${session.email} signed out`,
      ...clientMeta(request),
    });
  }
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_COOKIE);
  return Response.json({ ok: true });
}
