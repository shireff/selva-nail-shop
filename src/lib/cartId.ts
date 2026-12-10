const CART_ID_KEY = "selva-cart-id";

const randomObjectId = () =>
  Array.from({ length: 24 }, () =>
    "0123456789abcdef"[Math.floor(Math.random() * 16)]
  ).join("");

/**
 * The shop has no customer login yet, so the cart is tied to a stable id kept
 * in this browser. It is sent as the x-cart-id header on every cart request.
 */
export const getCartId = (): string => {
  if (typeof window === "undefined") return "000000000000000000000001";

  const existing = window.localStorage.getItem(CART_ID_KEY);
  if (existing && /^[0-9a-f]{24}$/.test(existing)) return existing;

  const created = randomObjectId();
  window.localStorage.setItem(CART_ID_KEY, created);
  return created;
};
