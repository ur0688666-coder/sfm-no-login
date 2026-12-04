import { prisma } from "@/lib/prisma";
import { jsonError, requirePermission } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  try {
    await requirePermission("students:write");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const { id } = await params;
  const form = await request.formData();
  const file = form.get("photo");
  if (!(file instanceof File)) return jsonError("Photo file required");
  if (!["image/jpeg", "image/png"].includes(file.type)) return jsonError("Use a JPEG or PNG image");
  if (file.size > 3 * 1024 * 1024) return jsonError("Photo must be 3 MB or smaller");
  const data = Buffer.from(await file.arrayBuffer());
  const photoUrl = `/api/assets/student_${id}`;
  await prisma.storedAsset.upsert({
    where: { id: `student_${id}` },
    update: { data, contentType: file.type },
    create: { id: `student_${id}`, data, contentType: file.type },
  });
  const student = await prisma.student.update({ where: { id }, data: { photoUrl } });
  return Response.json(student);
}
