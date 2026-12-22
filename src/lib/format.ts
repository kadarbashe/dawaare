import { shop_now, to_shop_time } from "./dates";

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** $1,234.50 */
export function format_money(amount: number) {
  return money.format(amount);
}

/** 1,234 */
export function format_count(value: number) {
  return whole.format(value);
}

/** USD to shillings at the shop's rate: "SLSH 1,234,000" */
export function format_slsh(usd: number, rate: number) {
  return `SLSH ${whole.format(Math.round(usd * rate))}`;
}

/** "1 item", "3 items" */
export function plural(count: number, one: string, many = `${one}s`) {
  return `${whole.format(count)} ${count === 1 ? one : many}`;
}

export function payment_label(method: string) {
  switch (method) {
    case "ZAAD":
      return "Zaad";
    case "E_DAHAB":
      return "eDahab";
    case "CASH":
      return "Cash";
    default:
      return method;
  }
}

/** "Ayaan Cali Warsame" becomes "AW". */
export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** The number printed on a receipt: the start of the sale's id. */
export function receipt_number(sale_id: string) {
  return sale_id.slice(0, 8).toUpperCase();
}

// Every date on screen uses the shop's clock, whatever the browser is set to.

/** 12 Dec 2026 */
export function format_date(date: Date | string) {
  return to_shop_time(date).format("D MMM YYYY");
}

/** 2:05 PM */
export function format_time(date: Date | string) {
  return to_shop_time(date).format("h:mm A");
}

/** 12 Dec 2026, 2:05 PM */
export function format_date_time(date: Date | string) {
  return to_shop_time(date).format("D MMM YYYY, h:mm A");
}

/** Today, Yesterday, or "Sat 12 Dec" (with the year once it differs). */
export function format_day(date: Date | string) {
  const day = to_shop_time(date);
  const today = shop_now();
  const key = day.format("YYYY-MM-DD");

  if (key === today.format("YYYY-MM-DD")) return "Today";
  if (key === today.subtract(1, "day").format("YYYY-MM-DD")) return "Yesterday";
  return day.format(day.year() === today.year() ? "ddd D MMM" : "ddd D MMM YYYY");
}
