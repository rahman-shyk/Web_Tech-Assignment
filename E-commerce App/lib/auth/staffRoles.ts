export const staffRoles = [
  "owner",
  "catalog_manager",
  "order_manager",
  "viewer",
] as const;

export type StaffRole = (typeof staffRoles)[number];

export const rolePermissions: Record<StaffRole, string[]> = {
  owner: [
    "catalog:read",
    "catalog:write",
    "orders:read",
    "orders:write",
    "settings:read",
    "settings:write",
    "staff:write",
  ],
  catalog_manager: ["catalog:read", "catalog:write", "settings:read"],
  order_manager: ["orders:read", "orders:write", "settings:read"],
  viewer: ["catalog:read", "orders:read", "settings:read"],
};
