import { describe, expect, it } from "vitest";
import {
  catalogCategories,
  filterCatalog,
} from "@/lib/storefront/catalog";
import type { CartProduct } from "@/lib/storefront/cart";

const products: CartProduct[] = [
  { _id: "a", name: "Wireless Headphones", category: "Audio", price: 99, stock: 4 },
  { _id: "b", name: "Desk Lamp", category: "Home", price: 49, stock: 2 },
];

describe("tenant catalog filters", () => {
  it("searches product names and categories without case sensitivity", () => {
    expect(filterCatalog(products, "WIRELESS", "All").map((item) => item._id)).toEqual(["a"]);
    expect(filterCatalog(products, "audio", "All").map((item) => item._id)).toEqual(["a"]);
  });

  it("applies category filters and lists categories from the tenant catalog", () => {
    expect(filterCatalog(products, "", "Home").map((item) => item._id)).toEqual(["b"]);
    expect(catalogCategories(products)).toEqual(["All", "Audio", "Home"]);
  });
});
