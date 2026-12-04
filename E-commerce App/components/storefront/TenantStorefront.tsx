"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  cartItemCount,
  cartSubtotalMinor,
  type CartLine,
  getCartSnapshot,
  readCart,
  subscribeToCart,
} from "@/lib/storefront/cart";
import { catalogCategories, filterCatalog } from "@/lib/storefront/catalog";

export type TenantProduct = {
  _id: string;
  name: string;
  category: string;
  price: number;
  image?: string;
  stock: number;
};

export default function TenantStorefront({
  tenantName,
  tenantSlug,
  products,
  currency,
  primaryColor,
}: {
  tenantName: string;
  tenantSlug: string;
  products: TenantProduct[];
  currency: string;
  primaryColor: string;
}) {
  const [cartOpen, setCartOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const cartKey = `cart:${tenantSlug}`;
  const serializedCart = useSyncExternalStore(
    subscribeToCart,
    () => getCartSnapshot(cartKey),
    () => "[]",
  );
  const cart = useMemo(
    () => readCart(serializedCart, products),
    [serializedCart, products],
  );
  const visibleProducts = useMemo(
    () => filterCatalog(products, search, category),
    [products, search, category],
  );
  const categories = useMemo(() => catalogCategories(products), [products]);

  function saveCart(next: CartLine[]) {
    window.localStorage.setItem(
      cartKey,
      JSON.stringify(next.map(({ _id, quantity }) => ({ _id, quantity }))),
    );
    window.dispatchEvent(new Event("cartchange"));
  }

  function add(product: TenantProduct) {
    const existing = cart.find((line) => line._id === product._id);
    const next = existing
      ? cart.map((line) =>
          line._id === product._id
            ? { ...line, quantity: Math.min(99, line.quantity + 1) }
            : line,
        )
      : [...cart, { ...product, quantity: 1 }];
    saveCart(next);
  }

  function changeQuantity(productId: string, delta: number) {
    saveCart(
      cart
        .map((line) =>
          line._id === productId
            ? { ...line, quantity: line.quantity + delta }
            : line,
        )
        .filter((line) => line.quantity > 0),
    );
  }

  const itemCount = cartItemCount(cart);
  const subtotal = cartSubtotalMinor(cart);

  return (
    <main style={{ minHeight: "100vh", background: "#f7f8fb", color: "#172033" }}>
      <header style={{ background: "white", borderBottom: "1px solid #e4e7ec", padding: "20px 32px", display: "flex", justifyContent: "space-between" }}>
        <strong>{tenantName}</strong>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Link href={`/account?store=${encodeURIComponent(tenantSlug)}`}>Account</Link>
          <button type="button" onClick={() => setCartOpen(true)} style={{ backgroundColor: primaryColor, color: "white" }}>Cart ({itemCount})</button>
        </div>
      </header>
      <section style={{ maxWidth: 1100, margin: "0 auto", padding: 32 }}>
        <h1>{tenantName}</h1>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBlock: 20 }}>
          <label>
            <input
              type="search"
              aria-label="Search products"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search products"
            />
          </label>
          <label>
            <select
              aria-label="Filter by category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              {categories.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
        </div>
        <p>{visibleProducts.length} products</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
          {visibleProducts.map((product) => (
            <article key={product._id} style={{ background: "white", borderRadius: 12, padding: 16 }}>
              {product.image && <img src={product.image} alt="" style={{ width: "100%", height: 180, objectFit: "cover", borderRadius: 8 }} />}
              <h2 style={{ fontSize: 18 }}>{product.name}</h2>
              <p>{product.category}</p>
              <strong>
                {new Intl.NumberFormat(undefined, { style: "currency", currency }).format(product.price)}
              </strong>
              <p>{product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}</p>
              <button type="button" disabled={product.stock < 1} onClick={() => add(product)} style={{ backgroundColor: primaryColor, color: "white" }}>
                {product.stock > 0 ? "Add to cart" : "Unavailable"}
              </button>
            </article>
          ))}
        </div>
        {!products.length && <p>No products are available yet.</p>}
        {products.length > 0 && !visibleProducts.length && <p>No products match those filters.</p>}
      </section>
      {cartOpen && (
        <div role="dialog" aria-label="Shopping cart" style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,.35)", display: "flex", justifyContent: "flex-end" }}>
          <aside style={{ width: "min(380px, 100%)", background: "white", padding: 24 }}>
            <button type="button" onClick={() => setCartOpen(false)}>Close</button>
            <h2>Shopping cart</h2>
            {cart.map((line) => (
              <div key={line._id} style={{ display: "flex", justifyContent: "space-between", gap: 12, borderBottom: "1px solid #e4e7ec", paddingBlock: 12 }}>
                <div><strong>{line.name}</strong><br />${line.price.toFixed(2)}</div>
                <div>
                  <button type="button" onClick={() => changeQuantity(line._id, -1)}>−</button>
                  <span style={{ marginInline: 8 }}>{line.quantity}</span>
                  <button type="button" onClick={() => changeQuantity(line._id, 1)}>+</button>
                </div>
              </div>
            ))}
            {!cart.length && <p>Your cart is empty.</p>}
            {cart.length > 0 && (
              <strong>
                Subtotal: {new Intl.NumberFormat(undefined, { style: "currency", currency }).format(subtotal / 100)}
              </strong>
            )}
            {cart.length > 0 && (
              <div style={{ display: "grid", gap: 8, marginTop: 16 }}>
                <Link
                  href={`/cart?store=${encodeURIComponent(tenantSlug)}`}
                  style={{
                    display: "block",
                    padding: 12,
                    borderRadius: 8,
                    border: `1px solid ${primaryColor}`,
                    color: primaryColor,
                    textAlign: "center",
                    textDecoration: "none",
                  }}
                >
                  View cart
                </Link>
                <Link
                  href={`/checkout?store=${encodeURIComponent(tenantSlug)}`}
                  style={{
                    display: "block",
                    padding: 12,
                    borderRadius: 8,
                    background: primaryColor,
                    color: "white",
                    textAlign: "center",
                    textDecoration: "none",
                  }}
                >
                  Continue to checkout
                </Link>
              </div>
            )}
          </aside>
        </div>
      )}
    </main>
  );
}
