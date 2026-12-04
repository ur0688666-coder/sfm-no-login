import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { AUTH_COOKIE, jsonError, signAuthToken, verifyPassword } from "@/lib/auth";
import { writeAudit, clientMeta } from "@/lib/audit";
import { loginSchema } from "@/lib/validators";
import { randomUUID } from "crypto";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) return jsonError("Invalid email or password");

    const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
    if (!user || user.status !== "ACTIVE") return jsonError("Invalid email or password", 401);
    const ok = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!ok) return jsonError("Invalid email or password", 401);

    const jti = randomUUID();
    const token = await signAuthToken({
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      jti,
    });

    const meta = clientMeta(request);
    const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);
    await prisma.session.create({
      data: { userId: user.id, tokenJti: jti, expiresAt, ip: meta.ip, userAgent: meta.userAgent },
    });
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date(), lastLoginIp: meta.ip },
    });
    await writeAudit({
      userId: user.id,
      action: "LOGIN",
      entity: "User",
      entityId: user.id,
      summary: `${user.email} signed in`,
      ...meta,
    });

    const cookieStore = await cookies();
    cookieStore.set(AUTH_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      expires: expiresAt,
    });

    return Response.json({
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    });
  } catch (err: any) {
    return jsonError(err.message || "Authentication error", 500);
  }
}
