"use client";

import { AlertDialog } from "radix-ui";
import { Button } from "@/components/ui/button";
import { deleteAccountAction } from "../server/actions";

/** Right to erasure, behind an explicit confirmation. */
export function DeleteAccount() {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger asChild>
        <Button variant="ghost" size="sm" className="text-coral-600">
          Delete my account
        </Button>
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-paper backdrop-blur-sm" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 w-[min(28rem,92vw)] -translate-x-1/2 -translate-y-1/2 rounded-sm border border-line bg-white p-6">
          <AlertDialog.Title className="font-display text-xl">Delete your account?</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm text-muted">
            Your credentials, profile and sessions are erased. Contributions you made to group campaigns stay
            with the group but are no longer linked to your name.
          </AlertDialog.Description>
          <div className="mt-6 flex justify-end gap-3">
            <AlertDialog.Cancel asChild>
              <Button variant="secondary">Keep my account</Button>
            </AlertDialog.Cancel>
            <form action={deleteAccountAction}>
              <Button type="submit" variant="danger">
                Delete permanently
              </Button>
            </form>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
