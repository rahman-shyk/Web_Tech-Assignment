export type CartProduct = {
  _id: string;
  name: string;
  category: string;
  price: number;
  image?: string;
  stock: number;
};

export type CartLine = CartProduct & { quantity: number };

export function subscribeToCart(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("cartchange", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("cartchange", callback);
  };
}

export function getCartSnapshot(key: string) {
  return window.localStorage.getItem(key) ?? "[]";
}

export function readCart(
  serialized: string,
  products: readonly CartProduct[],
): CartLine[] {
  let value: unknown;
  try {
    value = JSON.parse(serialized);
  } catch {
    return [];
  }
  if (!Array.isArray(value)) return [];

  const productsById = new Map(products.map((product) => [product._id, product]));
  const quantities = new Map<string, number>();
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const candidate = item as Record<string, unknown>;
    if (
      typeof candidate._id !== "string" ||
      !Number.isInteger(candidate.quantity) ||
      Number(candidate.quantity) < 1
    ) {
      continue;
    }
    const product = productsById.get(candidate._id);
    if (!product) continue;
    quantities.set(
      product._id,
      Math.min(99, (quantities.get(product._id) ?? 0) + Number(candidate.quantity)),
    );
  }

  return [...quantities].flatMap(([id, quantity]) => {
    const product = productsById.get(id);
    return product ? [{ ...product, quantity }] : [];
  });
}

export function cartItemCount(lines: readonly CartLine[]): number {
  return lines.reduce((total, line) => total + line.quantity, 0);
}

export function cartSubtotalMinor(lines: readonly CartLine[]): number {
  return lines.reduce(
    (total, line) => total + Math.round(line.price * 100) * line.quantity,
    0,
  );
}
