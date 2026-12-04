import { getSession, jsonError } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  if (!(await getSession())) return jsonError("Unauthorized", 401);

  const { id } = await params;
  if (!/^(logo|student_[a-zA-Z0-9_-]+)$/.test(id)) return jsonError("Not found", 404);

  const asset = await prisma.storedAsset.findUnique({ where: { id } });
  if (!asset) return jsonError("Not found", 404);

  return new Response(asset.data, {
    headers: {
      "Content-Type": asset.contentType,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
