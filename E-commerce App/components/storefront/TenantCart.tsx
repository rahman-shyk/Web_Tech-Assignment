"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import {
  cartItemCount,
  cartSubtotalMinor,
  getCartSnapshot,
  readCart,
  subscribeToCart,
  type CartProduct,
} from "@/lib/storefront/cart";

export default function TenantCart({
  tenantName,
  tenantSlug,
  products,
  currency,
}: {
  tenantName: string;
  tenantSlug: string;
  products: CartProduct[];
  currency: string;
}) {
  const storageKey = `cart:${tenantSlug}`;
  const serialized = useSyncExternalStore(
    subscribeToCart,
    () => getCartSnapshot(storageKey),
    () => "[]",
  );
  const lines = useMemo(() => readCart(serialized, products), [serialized, products]);
  const subtotal = cartSubtotalMinor(lines);

  function save(next: typeof lines) {
    window.localStorage.setItem(
      storageKey,
      JSON.stringify(next.map(({ _id, quantity }) => ({ _id, quantity }))),
    );
    window.dispatchEvent(new Event("cartchange"));
  }

  function changeQuantity(productId: string, delta: number) {
    save(
      lines
        .map((line) =>
          line._id === productId
            ? { ...line, quantity: line.quantity + delta }
            : line,
        )
        .filter((line) => line.quantity > 0),
    );
  }

  return (
    <main className="container" style={{ minHeight: "100vh", paddingBlock: 48 }}>
      <Link href={`/store/${tenantSlug}`} className="checkout-back">
        ← Continue shopping at {tenantName}
      </Link>
      <h1>Shopping cart</h1>
      {lines.length ? (
        <div className="tenant-cart-layout">
          <section aria-label="Cart items" className="tenant-cart-lines">
            {lines.map((line) => (
              <article
                key={line._id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "96px minmax(0, 1fr) auto",
                  gap: 16,
                  alignItems: "center",
                  background: "white",
                  border: "1px solid var(--border)",
                  borderRadius: 14,
                  padding: 16,
                }}
              >
                {line.image ? (
                  <img
                    src={line.image}
                    alt=""
                    style={{ width: 96, height: 96, objectFit: "cover", borderRadius: 10 }}
                  />
                ) : (
                  <div aria-hidden="true" style={{ width: 96, height: 96, background: "#f1f3f8", borderRadius: 10 }} />
                )}
                <div>
                  <strong>{line.name}</strong>
                  <p style={{ margin: "4px 0", color: "var(--muted)" }}>{line.category}</p>
                  <div aria-label={`Quantity ${line.quantity}`}>
                    <button type="button" onClick={() => changeQuantity(line._id, -1)} aria-label={`Remove one ${line.name}`}>−</button>
                    <span style={{ marginInline: 10 }}>{line.quantity}</span>
                    <button
                      type="button"
                      disabled={line.quantity >= 99}
                      onClick={() => changeQuantity(line._id, 1)}
                      aria-label={`Add one ${line.name}`}
                    >
                      +
                    </button>
                  </div>
                  {line.stock < line.quantity && (
                    <p role="status">Only {line.stock} currently in stock.</p>
                  )}
                </div>
                <strong>
                  {new Intl.NumberFormat(undefined, { style: "currency", currency }).format(
                    (Math.round(line.price * 100) * line.quantity) / 100,
                  )}
                </strong>
              </article>
            ))}
          </section>
          <aside className="tenant-cart-summary">
            <h2>Order summary</h2>
            <p>{cartItemCount(lines)} items</p>
            <div style={{ display: "flex", justifyContent: "space-between", marginBlock: 20 }}>
              <span>Subtotal</span>
              <strong>
                {new Intl.NumberFormat(undefined, { style: "currency", currency }).format(subtotal / 100)}
              </strong>
            </div>
            <Link
              href={`/checkout?store=${encodeURIComponent(tenantSlug)}`}
              className="primary-button"
              style={{ display: "block", textAlign: "center" }}
            >
              Checkout
            </Link>
          </aside>
        </div>
      ) : (
        <section className="empty">
          <p>Your cart is empty, or its products are no longer available.</p>
          <Link href={`/store/${tenantSlug}`} className="primary-button">Browse this store</Link>
        </section>
      )}
    </main>
  );
}
