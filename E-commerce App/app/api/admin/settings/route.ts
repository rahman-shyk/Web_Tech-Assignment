import { NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditEvent } from "@/lib/db/audit";
import { getTenantDb } from "@/lib/db/tenant";
import { resolveStaffAccess } from "@/lib/auth/staffAccess";

const settingsSchema = z.object({
  name: z.string().trim().min(2).max(80),
  currency: z.string().regex(/^[A-Z]{3}$/),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});

export async function GET() {
  const access = await resolveStaffAccess("settings:read");
  if (!access.authorized) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }
  const settings = await (await getTenantDb(access.tenant._id))
    .collection("settings")
    .findOne({ tenantId: access.tenant._id });
  return NextResponse.json({
    settings: {
      name: typeof settings?.name === "string" ? settings.name : access.tenant.name,
      currency: typeof settings?.currency === "string" ? settings.currency : "USD",
      primaryColor:
        typeof settings?.primaryColor === "string" &&
        /^#[0-9a-fA-F]{6}$/.test(settings.primaryColor)
          ? settings.primaryColor
          : "#2f4e8f",
    },
  });
}

export async function PATCH(request: Request) {
  const access = await resolveStaffAccess("settings:write");
  if (!access.authorized) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }
  if (access.role !== "owner") {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_INPUT", issues: parsed.error.issues }, { status: 400 });
  }
  const db = await getTenantDb(access.tenant._id);
  await db.collection("settings").updateOne(
    { tenantId: access.tenant._id },
    {
      $set: { ...parsed.data, updatedAt: new Date() },
      $setOnInsert: { tenantId: access.tenant._id, createdAt: new Date() },
    },
    { upsert: true },
  );
  await appendAuditEvent(db, {
    tenantId: access.tenant._id,
    actorId: access.session.id,
    action: "store.settings.updated",
    resource: "settings",
    resourceId: access.tenant._id,
    timestamp: new Date(),
  });
  return NextResponse.json({ settings: parsed.data });
}
