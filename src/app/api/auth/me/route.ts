import { getSession, jsonError } from "@/lib/auth";
import { permissionsFor } from "@/lib/rbac";

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Unauthorized", 401);
  return Response.json({
    user: {
      id: session.id,
      email: session.email,
      name: session.name,
      role: session.role,
      permissions: permissionsFor(session.role),
    },
  });
}
