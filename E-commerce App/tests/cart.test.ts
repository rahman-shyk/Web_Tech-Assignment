import { describe, expect, it } from "vitest";
import {
  cartItemCount,
  cartSubtotalMinor,
  readCart,
  type CartProduct,
} from "@/lib/storefront/cart";

const products: CartProduct[] = [
  {
    _id: "p-1",
    name: "Current product name",
    category: "Audio",
    price: 12.35,
    stock: 5,
  },
];

describe("tenant cart", () => {
  it("uses current tenant product data rather than browser-supplied prices", () => {
    const lines = readCart(
      JSON.stringify([
        { _id: "p-1", name: "Forged name", price: 0.01, quantity: 2 },
      ]),
      products,
    );

    expect(lines).toEqual([{ ...products[0], quantity: 2 }]);
    expect(cartItemCount(lines)).toBe(2);
    expect(cartSubtotalMinor(lines)).toBe(2470);
  });

  it("drops malformed and products not present in the resolved tenant catalog", () => {
    expect(
      readCart(
        JSON.stringify([
          { _id: "other-tenant-product", quantity: 1 },
          { _id: "p-1", quantity: 0 },
          null,
        ]),
        products,
      ),
    ).toEqual([]);
    expect(readCart("not-json", products)).toEqual([]);
  });

  it("combines duplicate lines and caps quantities to the checkout maximum", () => {
    const lines = readCart(
      JSON.stringify([
        { _id: "p-1", quantity: 60 },
        { _id: "p-1", quantity: 60 },
      ]),
      products,
    );
    expect(lines[0]?.quantity).toBe(99);
  });
});
