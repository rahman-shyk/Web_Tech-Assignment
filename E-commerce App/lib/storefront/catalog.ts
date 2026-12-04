import type { CartProduct } from "@/lib/storefront/cart";

export function filterCatalog(
  products: readonly CartProduct[],
  search: string,
  category: string,
): CartProduct[] {
  const query = search.trim().toLocaleLowerCase();
  return products.filter((product) => {
    const matchesCategory = category === "All" || product.category === category;
    const matchesSearch =
      !query ||
      product.name.toLocaleLowerCase().includes(query) ||
      product.category.toLocaleLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });
}

export function catalogCategories(products: readonly CartProduct[]): string[] {
  return ["All", ...new Set(products.map((product) => product.category))];
}
