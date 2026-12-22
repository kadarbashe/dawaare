const lines = [
  { name: "Tempered glass, 6.5 in", qty: 2, price: 3 },
  { name: "USB-C charger, 20 W", qty: 1, price: 9.5 },
  { name: "Phone case, clear", qty: 1, price: 4 },
];

const total = lines.reduce((sum, line) => sum + line.qty * line.price, 0);

/** A sample receipt coming out of the till. Decoration, so it is hidden from
 *  screen readers and from small screens. */
export default function LoginReceipt() {
  return (
    <div
      aria-hidden
      className="relative hidden overflow-hidden border-l border-border bg-background lg:block"
    >
      {/* The slot the paper comes out of. */}
      <div className="absolute inset-x-0 top-[19vh] z-10 mx-auto h-3 w-104 rounded-full bg-foreground/85 dark:bg-muted" />

      <div className="absolute inset-x-0 top-[calc(19vh+6px)] bottom-0 overflow-hidden">
        <div className="mx-auto w-88 duration-500 ease-soft animate-in slide-in-from-top-24 [filter:drop-shadow(0_0_1px_rgb(0_0_0/0.28))_drop-shadow(0_6px_16px_rgb(0_0_0/0.08))] dark:[filter:none]">
          <div className="receipt-paper-bottom bg-card px-7 pt-10 pb-12 font-mono text-sm dark:bg-popover">
            <p className="text-center text-base font-medium">Dawaare</p>
            <p className="text-center text-faint">Berbera, Somaliland</p>

            <hr className="my-5 border-0 border-t border-dashed border-input" />

            <ul className="flex flex-col gap-3">
              {lines.map((line) => (
                <li key={line.name}>
                  <p>{line.name}</p>
                  <p className="flex justify-between text-faint">
                    <span>
                      {line.qty} × ${line.price.toFixed(2)}
                    </span>
                    <span className="text-foreground">
                      ${(line.qty * line.price).toFixed(2)}
                    </span>
                  </p>
                </li>
              ))}
            </ul>

            <hr className="my-5 border-0 border-t border-dashed border-input" />

            <p className="flex justify-between text-base font-medium">
              <span>Total</span>
              <span>${total.toFixed(2)}</span>
            </p>
            <p className="mt-1 flex justify-between text-faint">
              <span>Zaad</span>
              <span>Paid in full</span>
            </p>

            <hr className="my-5 border-0 border-t border-dashed border-input" />

            <p className="text-center text-faint">Mahadsanid</p>
          </div>
        </div>
      </div>
    </div>
  );
}
