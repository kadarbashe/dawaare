"use client";

import {
  createContext,
  useContext,
  useState,
  useTransition,
  type ReactNode,
  type TransitionStartFunction,
} from "react";
import type { CustomerHit } from "@/app/api/customers/route";
import { round_money, type PaymentMethodValue } from "@/lib/sale-rules";
import {
  build_lines,
  cart_total,
  type CartEntry,
  type TerminalLine,
  type TerminalProduct,
} from "../_lib/cart";

export type PaymentMode = "full" | "credit";

interface TerminalContextValue {
  products: TerminalProduct[];
  exchange_rate: number | undefined;

  lines: TerminalLine[];
  total: number;
  /** A new object on every add, so the cart can bring that line into view. */
  last_added: { id: string } | null;
  /** Adds one. Returns why it couldn't, ready to show, or null when it did. */
  addProduct: (product: TerminalProduct) => string | null;
  setQuantity: (product_id: string, quantity: number) => void;
  setPrice: (product_id: string, price: number) => void;
  removeLine: (product_id: string) => void;

  customer: CustomerHit | null;
  chooseCustomer: (customer: CustomerHit | null) => void;

  payment_method: PaymentMethodValue;
  setPaymentMethod: (method: PaymentMethodValue) => void;
  payment_mode: PaymentMode;
  setPaymentMode: (mode: PaymentMode) => void;
  /** Kept as typed. Only used when selling on credit. */
  paid_now: string;
  setPaidNow: (amount: string) => void;
  repay_by: Date | null;
  setRepayBy: (date: Date | null) => void;
  /** Null while the note field is closed. */
  note: string | null;
  setNote: (note: string | null) => void;

  /** True while a sale is on its way to the server. The cart is locked then. */
  saving: boolean;
  startSaving: TransitionStartFunction;
  /** Empties the cart and puts customer and payment back to their defaults. */
  resetSale: () => void;
}

const TerminalContext = createContext<TerminalContextValue | null>(null);

const DEFAULT_PAYMENT_METHOD: PaymentMethodValue = "ZAAD";
const NOTHING_PAID = "0.00";

export function TerminalProvider({
  children,
  products,
  initial_customer,
  exchange_rate,
}: {
  children: ReactNode;
  products: TerminalProduct[];
  initial_customer: CustomerHit | null;
  exchange_rate: number | undefined;
}) {
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [last_added, setLastAdded] = useState<{ id: string } | null>(null);
  const [customer, setCustomer] = useState<CustomerHit | null>(
    initial_customer,
  );
  const [payment_method, setPaymentMethod] = useState<PaymentMethodValue>(
    DEFAULT_PAYMENT_METHOD,
  );
  const [payment_mode, setPaymentMode] = useState<PaymentMode>("full");
  const [paid_now, setPaidNow] = useState(NOTHING_PAID);
  const [repay_by, setRepayBy] = useState<Date | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  const lines = build_lines(cart, products);
  const total = cart_total(lines);

  const addProduct = (product: TerminalProduct) => {
    if (saving) return "Wait until this sale is saved, then add the next item.";

    const stock = product.stock_qty;
    if (stock <= 0) return `${product.name} is out of stock`;

    const in_cart = cart.find((entry) => entry.product.id === product.id);
    if (in_cart && in_cart.quantity >= stock) {
      return `No more ${product.name} in stock. The cart already has ${
        stock === 1 ? "the last one" : `all ${stock}`
      }.`;
    }

    setCart((prev) =>
      prev.some((entry) => entry.product.id === product.id)
        ? prev.map((entry) =>
            entry.product.id === product.id
              ? { ...entry, quantity: Math.min(entry.quantity + 1, stock) }
              : entry,
          )
        : [...prev, { product, quantity: 1, price: round_money(product.price) }],
    );
    setLastAdded({ id: product.id });
    return null;
  };

  const update_entry = (product_id: string, change: Partial<CartEntry>) => {
    setCart((prev) =>
      prev.map((entry) =>
        entry.product.id === product_id ? { ...entry, ...change } : entry,
      ),
    );
  };

  const setQuantity = (product_id: string, quantity: number) => {
    const stock =
      products.find((product) => product.id === product_id)?.stock_qty ?? 0;
    update_entry(product_id, {
      quantity: Math.max(1, Math.min(quantity, stock)),
    });
  };

  const setPrice = (product_id: string, price: number) => {
    update_entry(product_id, { price: round_money(price) });
  };

  const removeLine = (product_id: string) => {
    setCart((prev) => prev.filter((entry) => entry.product.id !== product_id));
  };

  const chooseCustomer = (next: CustomerHit | null) => {
    setCustomer(next);
    // Only a known customer can owe money.
    if (!next) setPaymentMode("full");
    // Without this, reloading would bring back the customer from the link.
    if (window.location.search) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  };

  const resetSale = () => {
    setCart([]);
    chooseCustomer(null);
    setPaymentMethod(DEFAULT_PAYMENT_METHOD);
    setPaidNow(NOTHING_PAID);
    setRepayBy(null);
    setNote(null);
  };

  return (
    <TerminalContext.Provider
      value={{
        products,
        exchange_rate,
        lines,
        total,
        last_added,
        addProduct,
        setQuantity,
        setPrice,
        removeLine,
        customer,
        chooseCustomer,
        payment_method,
        setPaymentMethod,
        payment_mode,
        setPaymentMode,
        paid_now,
        setPaidNow,
        repay_by,
        setRepayBy,
        note,
        setNote,
        saving,
        startSaving,
        resetSale,
      }}
    >
      {children}
    </TerminalContext.Provider>
  );
}

export function useTerminal() {
  const context = useContext(TerminalContext);
  if (!context) {
    throw new Error("useTerminal must be used within a TerminalProvider");
  }
  return context;
}
