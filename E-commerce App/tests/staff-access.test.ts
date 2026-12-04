import { describe, expect, it } from "vitest";
import { buildStaffActor } from "@/lib/auth/staffAccess";
import { rolePermissions } from "@/lib/auth/staffRoles";

describe("staff session identity", () => {
  const session = {
    realm: "staff" as const,
    id: "staff-1",
    tenantId: "acme",
    email: "owner@example.com",
  };
  const member = {
    _id: "staff-1",
    tenantId: "acme",
    email: "owner@example.com",
    permissions: ["catalog:read"],
  };

  it("uses permissions from the matching tenant staff record", () => {
    expect(buildStaffActor(session, member)).toMatchObject({
      id: "staff-1",
      tenantId: "acme",
      permissions: ["catalog:read"],
    });
  });

  it("rejects mismatched tenant or identity data", () => {
    expect(buildStaffActor(session, { ...member, tenantId: "other" })).toBeNull();
    expect(buildStaffActor(session, { ...member, _id: "other" })).toBeNull();
  });

  it("rejects inactive staff and filters malformed permissions", () => {
    expect(buildStaffActor(session, { ...member, active: false })).toBeNull();
    expect(
      buildStaffActor(session, { ...member, permissions: ["catalog:read", 4] }),
    ).toMatchObject({ permissions: ["catalog:read"] });
  });

  it("preserves settings access for existing owners with the older permission set", () => {
    expect(
      buildStaffActor(session, {
        ...member,
        role: "owner",
        permissions: ["settings:write"],
      }),
    ).toMatchObject({ permissions: ["settings:write", "settings:read"] });
  });

  it("assigns limited, role-specific staff permissions", () => {
    expect(rolePermissions.catalog_manager).toContain("catalog:write");
    expect(rolePermissions.catalog_manager).not.toContain("orders:write");
    expect(rolePermissions.order_manager).toContain("orders:write");
    expect(rolePermissions.viewer).not.toContain("catalog:write");
  });
});
