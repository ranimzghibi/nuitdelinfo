"use client";

import { Menu, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { Suspense, useState } from "react";
import { ActiveSheetList, SheetList } from "./nav-links";

/** Full navigation sheet for small screens (Radix Dialog: focus trap + Esc). */
export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        className="inline-flex size-10 items-center justify-center text-ink hover:bg-paper lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="size-5" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-sm" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-[min(20rem,85vw)] flex-col gap-6 bg-white p-6 text-ink shadow-lift">
          <div className="flex items-center justify-between">
            <Dialog.Title className="chapter-word text-3xl">Navigate</Dialog.Title>
            <Dialog.Close className="p-2 hover:bg-paper" aria-label="Close menu">
              <X className="size-5" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">Main navigation</Dialog.Description>
          <nav aria-label="Mobile">
            <Suspense fallback={<SheetList pathname={null} onNavigate={close} />}>
              <ActiveSheetList onNavigate={close} />
            </Suspense>
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
