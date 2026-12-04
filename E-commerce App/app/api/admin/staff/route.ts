import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { rolePermissions } from "@/lib/auth/staffRoles";
import { resolveStaffAccess } from "@/lib/auth/staffAccess";
import { appendAuditEvent } from "@/lib/db/audit";
import { getTenantDb } from "@/lib/db/tenant";

const passwordSchema = z
  .string()
  .min(12)
  .max(72)
  .refine((value) => new TextEncoder().encode(value).length <= 72);

const createSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: passwordSchema,
  role: z.enum(["catalog_manager", "order_manager", "viewer"]),
});

const updateSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  active: z.boolean(),
});

export async function GET() {
  const access = await resolveStaffAccess("staff:write");
  if (!access.authorized) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }
  if (access.role !== "owner") {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  const staff = await (await getTenantDb(access.tenant._id))
    .collection("staff")
    .find({ tenantId: access.tenant._id }, {
      projection: {
        name: 1,
        email: 1,
        role: 1,
        permissions: 1,
        active: 1,
        createdAt: 1,
      },
    })
    .sort({ createdAt: 1 })
    .toArray();
  return NextResponse.json({
    staff: staff.map((member) => ({
      name: member.name,
      email: member.email,
      role: member.role,
      permissions: member.permissions,
      active: member.active !== false,
      createdAt: member.createdAt,
    })),
  });
}

export async function POST(request: Request) {
  const access = await resolveStaffAccess("staff:write");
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
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_INPUT", issues: parsed.error.issues }, { status: 400 });
  }

  const db = await getTenantDb(access.tenant._id);
  try {
    await db.collection("staff").insertOne({
      tenantId: access.tenant._id,
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash: await bcrypt.hash(parsed.data.password, 12),
      role: parsed.data.role,
      permissions: rolePermissions[parsed.data.role],
      active: true,
      createdAt: new Date(),
      createdBy: access.session.id,
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return NextResponse.json({ error: "STAFF_EMAIL_EXISTS" }, { status: 409 });
    }
    throw error;
  }
  await appendAuditEvent(db, {
    tenantId: access.tenant._id,
    actorId: access.session.id,
    action: "staff.created",
    resource: "staff",
    resourceId: parsed.data.email,
    timestamp: new Date(),
    metadata: { role: parsed.data.role },
  });
  return NextResponse.json({ ok: true }, { status: 201 });
}

export async function PATCH(request: Request) {
  const access = await resolveStaffAccess("staff:write");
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
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  }
  if (parsed.data.email === access.session.email.toLowerCase()) {
    return NextResponse.json({ error: "CANNOT_DEACTIVATE_SELF" }, { status: 400 });
  }
  const db = await getTenantDb(access.tenant._id);
  const result = await db.collection("staff").updateOne(
    { tenantId: access.tenant._id, email: parsed.data.email },
    { $set: { active: parsed.data.active, updatedAt: new Date() } },
  );
  if (!result.matchedCount) {
    return NextResponse.json({ error: "STAFF_NOT_FOUND" }, { status: 404 });
  }
  await appendAuditEvent(db, {
    tenantId: access.tenant._id,
    actorId: access.session.id,
    action: parsed.data.active ? "staff.activated" : "staff.deactivated",
    resource: "staff",
    resourceId: parsed.data.email,
    timestamp: new Date(),
  });
  return NextResponse.json({ ok: true });
}
