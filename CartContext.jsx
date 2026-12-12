import React, { createContext, useContext, useEffect, useState } from 'react';

const CartContext = createContext(null);

const CART_KEY = 'chaitu_foods_cart';
const TABLE_KEY = 'chaitu_foods_qr_table';
const RECENT_ORDERS_KEY = 'chaitu_foods_recent_orders';

function normalizeTableQuery(raw) {
  if (!raw) return '';
  const cleaned = decodeURIComponent(raw).trim().toUpperCase();
  if (/^\d+$/.test(cleaned)) {
    return `TABLE ${cleaned.padStart(2, '0')}`;
  }
  if (/^T\d+$/i.test(cleaned)) {
    return `TABLE ${cleaned.slice(1).padStart(2, '0')}`;
  }
  return cleaned;
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const [scannedTable, setScannedTable] = useState(() => {
    try {
      return sessionStorage.getItem(TABLE_KEY) || '';
    } catch {
      return '';
    }
  });

  const [recentOrders, setRecentOrders] = useState(() => {
    try {
      const saved = localStorage.getItem(RECENT_ORDERS_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tableParam = params.get('table');
    if (tableParam) {
      const normalized = normalizeTableQuery(tableParam);
      setScannedTable(normalized);
      sessionStorage.setItem(TABLE_KEY, normalized);
    }
  }, []);

  function addItem(menuItem, qty = 1) {
    setItems((prev) => {
      const existing = prev.find((i) => i._id === menuItem._id);
      if (existing) {
        return prev.map((i) =>
          i._id === menuItem._id ? { ...i, quantity: Math.min(50, i.quantity + qty) } : i
        );
      }
      return [
        ...prev,
        {
          _id: menuItem._id,
          name: menuItem.name,
          price: menuItem.price,
          image: menuItem.image,
          category: menuItem.category,
          quantity: qty,
        },
      ];
    });
  }

  function updateQuantity(id, quantity) {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i._id !== id));
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i._id === id ? { ...i, quantity: Math.min(50, quantity) } : i))
    );
  }

  function removeItem(id) {
    setItems((prev) => prev.filter((i) => i._id !== id));
  }

  function clearCart() {
    setItems([]);
  }

  function selectQrTable(tableNumber) {
    const normalized = normalizeTableQuery(tableNumber);
    setScannedTable(normalized);
    if (normalized) {
      sessionStorage.setItem(TABLE_KEY, normalized);
    } else {
      sessionStorage.removeItem(TABLE_KEY);
    }
  }

  function recordRecentOrder(order) {
    const entry = {
      orderCode: order.orderCode,
      customerMobile: order.customerMobile,
      totalAmount: order.totalAmount,
      orderType: order.orderType,
      tableNumber: order.tableNumber,
      createdAt: order.createdAt || new Date().toISOString(),
    };
    setRecentOrders((prev) => {
      const filtered = prev.filter((o) => o.orderCode !== entry.orderCode);
      const next = [entry, ...filtered].slice(0, 10);
      localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(next));
      return next;
    });
  }

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        totalItems,
        subtotal,
        isDrawerOpen,
        setIsDrawerOpen,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        scannedTable,
        selectQrTable,
        recentOrders,
        recordRecentOrder,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
