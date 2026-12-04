import Link from "next/link";
import { findTenantBySlug } from "@/lib/repositories/tenants";
import { listProducts } from "@/lib/repositories/products";
import { getTenantDb } from "@/lib/db/tenant";
import { isFeatureAvailableForTenant } from "@/lib/platform/entitlements";
import TenantCart from "@/components/storefront/TenantCart";
import "@/components/storefront/storefront.css";

export const instant = false;

export default async function CartPage({
  searchParams,
}: {
  searchParams: Promise<{ store?: string }>;
}) {
  const { store } = await searchParams;
  if (!store || !/^[a-z0-9-]{2,63}$/.test(store)) {
    return (
      <main className="container" style={{ minHeight: "100vh", paddingBlock: 48 }}>
        <h1>Choose a store to view your cart</h1>
        <p>Open your cart from the store where you added products.</p>
        <Link href="/" className="primary-button">Browse stores</Link>
      </main>
    );
  }
  const tenant = await findTenantBySlug(store);
  if (!tenant || tenant.status !== "active") {
    return (
      <main className="container" style={{ minHeight: "100vh", paddingBlock: 48 }}>
        <h1>This store is currently unavailable.</h1>
        <Link href="/">Return home</Link>
      </main>
    );
  }
  if (!(await isFeatureAvailableForTenant(tenant, "storefront"))) {
    return (
      <main className="container" style={{ minHeight: "100vh", paddingBlock: 48 }}>
        <h1>This store is currently unavailable.</h1>
        <Link href={`/store/${tenant.slug}`}>Return to store</Link>
      </main>
    );
  }
  const settings = await (await getTenantDb(tenant._id))
    .collection("settings")
    .findOne({ tenantId: tenant._id });
  const currency =
    typeof settings?.currency === "string" && /^[A-Z]{3}$/.test(settings.currency)
      ? settings.currency
      : "USD";
  const products = (await listProducts(tenant._id)).map((product) => ({
    _id: String(product._id),
    name: product.name,
    category: product.category,
    price: product.price,
    image: product.image,
    stock: product.stock,
  }));

  return (
    <TenantCart
      tenantName={tenant.name}
      tenantSlug={tenant.slug}
      products={products}
      currency={currency}
    />
  );
}
