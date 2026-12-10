
/* eslint-disable @typescript-eslint/no-explicit-any */
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getCartId } from "../../lib/cartId";

const API_URL = "https://selva-server.vercel.app";

const cartHeaders = () => ({
  "Content-Type": "application/json",
  "x-cart-id": getCartId(),
});

interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  discountPrice?: number;
  image?: string;
  images?: string[];
  category: string;
  brand: string;
  inStock: boolean;
  stockQuantity: number;
  rating: number;
  reviews: number;
  tags: string[];
  isNew: boolean;
  isFeatured: boolean;
}

interface ProductsState {
  products: Product[];
  categories: string[];
  brands: string[];
  cartItems: { productId: string; quantity: number }[];
  wishlist: string[];
  isLoading: boolean;
  error: string | null;
}

const initialState: ProductsState = {
  products: [],
  categories: [],
  brands: [],
  cartItems: [],
  wishlist: [],
  isLoading: false,
  error: null,
};

export const fetchProducts = createAsyncThunk(
  "products/fetchAll",
  async (filters?: { category?: string; brand?: string; search?: string }) => {
    const params = new URLSearchParams(filters as any);
    const response = await fetch(`${API_URL}/api/products?${params}`);
    return response.json();
  }
);

export const addToCart = createAsyncThunk(
  "products/addToCart",
  async ({ productId, quantity }: { productId: string; quantity: number }) => {
    const response = await fetch(`${API_URL}/api/products/cart`, {
      method: "POST",
      headers: cartHeaders(),
      body: JSON.stringify({ productId, quantity }),
    });
    if (!response.ok) throw new Error("Could not add this item to the cart");
    return { productId, quantity };
  }
);

export const removeFromCart = createAsyncThunk(
  "products/removeFromCart",
  async (productId: string) => {
    await fetch(`${API_URL}/api/products/cart/${productId}`, {
      method: "DELETE",
      headers: cartHeaders(),
    });
    return productId;
  }
);

export const toggleWishlist = createAsyncThunk(
  "products/toggleWishlist",
  async (productId: string) => {
    const response = await fetch(`${API_URL}/api/products/wishlist`, {
      method: "POST",
      headers: cartHeaders(),
      body: JSON.stringify({ productId }),
    });
    return response.json();
  }
);

const productsSlice = createSlice({
  name: "products",
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    updateCartQuantity: (state, action) => {
      const { productId, quantity } = action.payload;
      const item = state.cartItems.find((item) => item.productId === productId);
      if (item) {
        item.quantity = quantity;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.isLoading = false;
        const products: Product[] = (action.payload.products ?? []).map((product: Product) => ({
          ...product,
          images:
            product.images && product.images.length > 0
              ? product.images
              : product.image
              ? [product.image]
              : [],
        }));
        state.products = products;
        state.categories =
          action.payload.categories ??
          Array.from(new Set(products.map((product) => product.category).filter(Boolean)));
        state.brands =
          action.payload.brands ??
          Array.from(new Set(products.map((product) => product.brand).filter(Boolean)));
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || "Failed to fetch products";
      })
      .addCase(addToCart.fulfilled, (state, action) => {
        const existingItem = state.cartItems.find(
          (item) => item.productId === action.payload.productId
        );
        if (existingItem) {
          existingItem.quantity += action.payload.quantity;
        } else {
          state.cartItems.push(action.payload);
        }
      })
      .addCase(removeFromCart.fulfilled, (state, action) => {
        state.cartItems = state.cartItems.filter(
          (item) => item.productId !== action.payload
        );
      })
      .addCase(toggleWishlist.fulfilled, (state, action) => {
        const { productId, isInWishlist } = action.payload;
        if (isInWishlist) {
          state.wishlist.push(productId);
        } else {
          state.wishlist = state.wishlist.filter((id) => id !== productId);
        }
      });
  },
});

export const { clearError, updateCartQuantity } = productsSlice.actions;
export default productsSlice.reducer;
