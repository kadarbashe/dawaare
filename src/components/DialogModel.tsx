"use client";

import { Dialog } from "radix-ui";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useReturnFocus } from "@/lib/use-return-focus";
import { Button } from "@/components/ui/button";

interface DialogModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  max_width?: string;
  /** Buttons that stay in view while the content above them scrolls. */
  footer?: React.ReactNode;
  /** Ignore clicks outside, so a half-filled form isn't lost by accident. */
  persistent?: boolean;
  /** Classes for the scrolling content area. */
  className?: string;
}

/**
 * The one dialog in the app. Radix keeps focus inside it and closes it on
 * Escape. Focus then goes back to whatever opened it.
 */
export default function DialogModal({
  isOpen,
  onClose,
  title,
  description,
  children,
  max_width = "max-w-xl",
  footer,
  persistent = false,
  className,
}: DialogModalProps) {
  const { remember, give_back } = useReturnFocus();

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 grid place-items-center overflow-hidden bg-overlay p-4 duration-200 data-[state=open]:animate-in data-[state=open]:fade-in-0">
          <Dialog.Content
            {...(!description && { "aria-describedby": undefined })}
            onOpenAutoFocus={remember}
            onCloseAutoFocus={give_back}
            onPointerDownOutside={(event) => {
              if (persistent) event.preventDefault();
            }}
            className={cn(
              "relative flex max-h-[calc(100dvh-2rem)] w-full flex-col overflow-hidden rounded-2xl border border-border bg-popover shadow-panel duration-200 ease-soft focus-visible:outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-2",
              max_width,
            )}
          >
            {title ? (
              <header className="shrink-0 px-5 pt-4 pr-14 pb-2">
                <Dialog.Title className="text-base font-medium text-balance">
                  {title}
                </Dialog.Title>
                {description && (
                  <Dialog.Description className="mt-0.5 text-sm text-pretty text-muted-foreground">
                    {description}
                  </Dialog.Description>
                )}
              </header>
            ) : (
              <Dialog.Title className="sr-only">Dialog</Dialog.Title>
            )}

            <div
              className={cn(
                "min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1 pb-5",
                !title && "pt-5",
                className,
              )}
            >
              {children}
            </div>

            {footer && (
              <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border px-5 py-3">
                {footer}
              </footer>
            )}

            {/* Last in the page order, so the first field gets focus. */}
            <Dialog.Close asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Close"
                className="absolute top-3 right-3"
              >
                <X aria-hidden />
              </Button>
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
