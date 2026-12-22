"use client";

import { AlertDialog } from "radix-ui";
import { Button } from "@/components/ui/button";
import { useReturnFocus } from "@/lib/use-return-focus";

interface AlertWindowProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  /** Say what happens next, and whether it can be undone. */
  description: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  variant?: "danger" | "warning" | "info";
  /** Keeps the dialog open with a spinner while the action runs. */
  pending?: boolean;
}

/** Asks before something that can't easily be undone. */
export default function AlertWindow({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = "Delete",
  cancelText = "Cancel",
  variant = "danger",
  pending = false,
}: AlertWindowProps) {
  const { remember, give_back } = useReturnFocus();

  return (
    <AlertDialog.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-60 grid place-items-center bg-overlay p-4 duration-200 data-[state=open]:animate-in data-[state=open]:fade-in-0">
          <AlertDialog.Content
            onOpenAutoFocus={remember}
            onCloseAutoFocus={give_back}
            className="w-full max-w-md rounded-2xl border border-border bg-popover p-5 shadow-panel duration-200 ease-soft focus-visible:outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-2"
          >
            <AlertDialog.Title className="text-base font-medium text-balance">
              {title}
            </AlertDialog.Title>
            <AlertDialog.Description className="mt-1 text-pretty text-muted-foreground">
              {description}
            </AlertDialog.Description>

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <AlertDialog.Cancel asChild>
                <Button variant="outline" disabled={pending}>
                  {cancelText}
                </Button>
              </AlertDialog.Cancel>
              <Button
                variant={variant === "danger" ? "danger" : "default"}
                pending={pending}
                onClick={onConfirm}
              >
                {confirmText}
              </Button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Overlay>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
