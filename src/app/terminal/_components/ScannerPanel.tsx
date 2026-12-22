"use client";

import { useCallback, useEffect, useRef, type ComponentType } from "react";
import dynamic from "next/dynamic";
import type { IScannerProps } from "@yudiel/react-qr-scanner";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";

// Loaded only once someone turns the camera on. Most sales never need it.
const Scanner = dynamic<IScannerProps>(
  () =>
    import("@yudiel/react-qr-scanner").then(
      (library): ComponentType<IScannerProps> => library.Scanner,
      // Without this, losing the connection here would take the page and the
      // cart down with it.
      () => ScannerMissing,
    ),
  {
    ssr: false,
    loading: () => <ViewMessage>Starting the camera</ViewMessage>,
  },
);

// Outside the component, because a new object restarts the camera.
const scanner_parts = { finder: true };

/** How long a code must be out of view before it counts as a new item. */
const HOLD_MS = 2000;

/** The camera view, for reading barcodes without a barcode gun. */
export default function ScannerPanel({
  onCodes,
  onStop,
}: {
  /** Gets every new code in view. A phone's box often carries several. */
  onCodes: (codes: string[]) => void;
  onStop: () => void;
}) {
  const last_seen = useRef(new Map<string, number>());
  const mounted = useRef(false);
  const handlers = useRef({ onCodes, onStop });

  useEffect(() => {
    handlers.current = { onCodes, onStop };
  }, [onCodes, onStop]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // The scanner starts reading from scratch whenever this function changes,
  // which would add the code in view once more. So it stays the same one and
  // looks up the current handlers when it runs.
  const handle_scan = useCallback<IScannerProps["onScan"]>((detected) => {
    const now = Date.now();
    const fresh = detected
      .map((code) => code.rawValue.trim())
      .filter((code) => {
        if (code === "") return false;
        const seen_at = last_seen.current.get(code);
        last_seen.current.set(code, now);
        return seen_at === undefined || now - seen_at > HOLD_MS;
      });
    if (fresh.length === 0) return;

    beep();
    handlers.current.onCodes(fresh);
  }, []);

  const handle_error = useCallback((error: unknown) => {
    // Closing the panel while the camera is still starting also ends here.
    if (!mounted.current) return;
    toast.error(camera_problem(error), { id: "scan", duration: 9000 });
    handlers.current.onStop();
  }, []);

  return (
    <section
      aria-label="Camera scanner"
      className="flex shrink-0 overflow-hidden rounded-xl border border-border bg-card max-sm:flex-col"
    >
      <div className="relative aspect-4/3 w-full shrink-0 bg-muted sm:w-60">
        <div className="absolute inset-0">
          <Scanner
            onScan={handle_scan}
            onError={handle_error}
            components={scanner_parts}
            // Reports a code for as long as it is in view, which is how the
            // panel can tell that it left and came back.
            allowMultiple
            // It would beep on each of those reports. The panel beeps instead.
            sound={false}
          />
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col items-start justify-between gap-3 p-4">
        <div className="text-pretty">
          <p className="font-medium">Hold a barcode in front of the camera</p>
          <p className="mt-1 text-muted-foreground">
            To add the same product again, move it away for a moment and show it
            again.
          </p>
        </div>
        <Button variant="outline" onClick={onStop} className="max-sm:w-full">
          Stop scanning
        </Button>
      </div>
    </section>
  );
}

function ViewMessage({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex size-full items-center justify-center p-4 text-center text-balance text-muted-foreground">
      {children}
    </p>
  );
}

function ScannerMissing() {
  return (
    <ViewMessage>
      The scanner didn&apos;t load. Finish this sale by typing the codes, then
      refresh the page.
    </ViewMessage>
  );
}

/** What went wrong with the camera, and what to do about it. */
function camera_problem(error: unknown) {
  if (!window.isSecureContext) {
    return "The camera only works on a secure address that starts with https.";
  }

  const name =
    typeof error === "object" && error !== null && "name" in error
      ? error.name
      : "";

  switch (name) {
    case "NotAllowedError":
      return "The browser is blocking the camera. Allow it from the icon next to the web address, then press Scan again.";
    case "NotFoundError":
    case "OverconstrainedError":
      return "No camera found on this device. Type the code or use a barcode scanner.";
    case "NotReadableError":
      return "Another app is using the camera. Close it, then press Scan again.";
    default:
      return "The camera didn't start. Press Scan to try again, or type the code.";
  }
}

/** A short tone, so the cashier can keep their eyes on the goods. */
function beep() {
  try {
    const audio = new AudioContext();
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.frequency.value = 1150;
    volume.gain.value = 0.06;
    tone.connect(volume).connect(audio.destination);
    tone.onended = () => void audio.close();
    tone.start();
    tone.stop(audio.currentTime + 0.09);
  } catch {
    // The toast says the same thing.
  }
}
