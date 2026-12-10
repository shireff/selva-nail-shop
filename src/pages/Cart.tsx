import React, { useEffect, useState } from "react";
import { getCartId } from "../lib/cartId";

interface Product {
  id: string;
  name: string;
  price: number;
  discountPrice?: number;
  images: string[];
}

interface CartItem {
  productId: string;
  quantity: number;
  product: Product;
}

const API_URL = "https://selva-server.vercel.app";

const cartHeaders = () => ({
  "Content-Type": "application/json",
  "x-cart-id": getCartId(),
});

const priceOf = (product: Product) => product.discountPrice ?? product.price;

const Cart: React.FC = () => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCart = async () => {
    try {
      const res = await fetch(`${API_URL}/api/products/cart`, {
        headers: cartHeaders(),
      });
      if (!res.ok) throw new Error("Could not load your cart");
      const data = await res.json();
      setCart(Array.isArray(data.cart) ? data.cart : []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your cart");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, []);

  const handleRemove = async (productId: string) => {
    setLoading(true);
    try {
      await fetch(`${API_URL}/api/products/cart/${productId}`, {
        method: "DELETE",
        headers: cartHeaders(),
      });
      setCart((items) => items.filter((item) => item.productId !== productId));
    } catch {
      setError("Could not remove this item");
    } finally {
      setLoading(false);
    }
  };

  const handleQuantityChange = async (productId: string, quantity: number) => {
    if (quantity < 1) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/products/cart/${productId}`, {
        method: "PUT",
        headers: cartHeaders(),
        body: JSON.stringify({ quantity }),
      });
      if (!res.ok) throw new Error("Could not update the quantity");
      setCart((items) =>
        items.map((item) =>
          item.productId === productId ? { ...item, quantity } : item
        )
      );
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the quantity");
    } finally {
      setLoading(false);
    }
  };

  const total = cart.reduce(
    (sum, item) => sum + priceOf(item.product) * item.quantity,
    0
  );

  if (loading && cart.length === 0)
    return <div className="p-8 text-center text-gray-500">Loading cart...</div>;

  if (error && cart.length === 0)
    return (
      <div className="p-8 text-center text-red-500">
        {error}
        <button
          className="ml-2 underline"
          onClick={() => {
            setLoading(true);
            fetchCart();
          }}
        >
          Try again
        </button>
      </div>
    );

  if (cart.length === 0)
    return (
      <div className="p-8 text-center text-gray-500">Your cart is empty.</div>
    );

  return (
    <div className="max-w-3xl mx-auto p-4">
      <h2 className="text-2xl font-bold mb-6">Shopping Cart</h2>
      {error && <p className="mb-4 text-red-500">{error}</p>}
      <ul className="divide-y">
        {cart.map((item) => (
          <li key={item.productId} className="flex items-center py-4">
            <img
              src={item.product.images?.[0]}
              alt={item.product.name}
              className="w-20 h-20 object-cover rounded mr-4"
            />
            <div className="flex-1">
              <div className="font-semibold">{item.product.name}</div>
              <div className="text-gray-600">EGP {priceOf(item.product)}</div>
              <div className="flex items-center mt-2">
                <button
                  className="px-2 py-1 border rounded"
                  onClick={() =>
                    handleQuantityChange(item.productId, item.quantity - 1)
                  }
                  disabled={loading || item.quantity <= 1}
                >
                  -
                </button>
                <span className="mx-2">{item.quantity}</span>
                <button
                  className="px-2 py-1 border rounded"
                  onClick={() =>
                    handleQuantityChange(item.productId, item.quantity + 1)
                  }
                  disabled={loading}
                >
                  +
                </button>
              </div>
            </div>
            <button
              className="ml-4 text-red-500 hover:underline"
              onClick={() => handleRemove(item.productId)}
              disabled={loading}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
      <div className="text-right mt-6 text-xl font-bold">
        Total: EGP {total.toFixed(2)}
      </div>
      <button
        className="mt-6 w-full bg-purple-600 text-white py-3 rounded font-semibold hover:bg-purple-700 transition"
        disabled={loading}
      >
        Checkout
      </button>
    </div>
  );
};

export default Cart;
