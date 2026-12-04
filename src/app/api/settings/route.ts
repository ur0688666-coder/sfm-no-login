import { prisma } from "@/lib/prisma";
import { jsonError, requirePermission } from "@/lib/auth";
import { writeAudit, clientMeta } from "@/lib/audit";

export async function GET() {
  try {
    await requirePermission("settings:read");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  let settings = await prisma.schoolSetting.findUnique({ where: { id: "default" } });
  if (!settings) {
    settings = await prisma.schoolSetting.create({
      data: {
        id: "default",
        name: "Usman",
        address: "Farooqabad, Punjab, Pakistan",
        phone: "+92 42 111 222 333",
        email: "info@usmanhighschool.edu.pk",
        motto: "Knowledge. Character. Excellence.",
        currency: "PKR",
        currencySymbol: "Rs",
        lateFineAmount: 200,
        lateFineAfterDays: 10,
      },
    });
  }
  return Response.json(settings);
}

async function updateSettings(request: Request) {
  let session;
  try {
    session = await requirePermission("settings:write");
  } catch (error) {
    const status = (error as { status?: number }).status ?? 401;
    return jsonError(status === 403 ? "Forbidden" : "Unauthorized", status);
  }
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const file = form.get("logo");
    if (!(file instanceof File)) return jsonError("Logo required");
    if (!["image/jpeg", "image/png"].includes(file.type)) return jsonError("Use a JPEG or PNG image");
    if (file.size > 3 * 1024 * 1024) return jsonError("Logo must be 3 MB or smaller");
    const data = Buffer.from(await file.arrayBuffer());
    await prisma.storedAsset.upsert({
      where: { id: "logo" },
      update: { data, contentType: file.type },
      create: { id: "logo", data, contentType: file.type },
    });
    const settings = await prisma.schoolSetting.update({
      where: { id: "default" },
      data: { logoUrl: "/api/assets/logo" },
    });
    return Response.json(settings);
  }

  const body = await request.json();
  const { id, createdAt, updatedAt, ...updateData } = body;

  const settings = await prisma.schoolSetting.upsert({
    where: { id: "default" },
    update: updateData,
    create: {
      id: "default",
      name: updateData.name ?? "Usman",
      address: updateData.address ?? "",
      phone: updateData.phone ?? "",
      email: updateData.email ?? "",
      ...updateData,
    },
  });
  await writeAudit({
    userId: session.id,
    action: "UPDATE",
    entity: "Settings",
    summary: "Updated school settings",
    ...clientMeta(request),
  });
  return Response.json(settings);
}

export async function PATCH(request: Request) {
  return updateSettings(request);
}

export async function PUT(request: Request) {
  return updateSettings(request);
}
