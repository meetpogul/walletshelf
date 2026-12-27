"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { DownloadIcon, Trash2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { NeedsInternet } from "@/components/ui/needs-internet";
import { emptyActionState } from "@/lib/actions/state";
import { useOnline } from "@/lib/ui/use-online";
import {
  getDatabase,
  isIndexedDBSupported,
} from "@/platform/indexed-db/config";
import { clearStoredData } from "@/platform/indexed-db/device-data";

import { DELETE_CONFIRMATION } from "../domain/constants";
import { deleteAccountAction } from "../server/account-actions";
import { AuthMessage } from "./auth-message";

export function YourDataCard() {
  const online = useOnline();

  return (
    <Card className="shadow-sm shadow-black/5">
      <CardHeader>
        <CardTitle className="text-base">Your data</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {online ? (
          <>
            {(
              [
                ["csv", "Download transactions (spreadsheet)"],
                ["json", "Download everything"],
              ] as const
            ).map(([format, label]) => (
              <Button
                asChild
                className="justify-start"
                key={format}
                variant="outline"
              >
                <a download href={`/api/export?format=${format}`}>
                  <DownloadIcon data-icon="inline-start" />
                  {label}
                </a>
              </Button>
            ))}
            <DeleteAccount />
          </>
        ) : (
          <NeedsInternet inline reason="feature" />
        )}
      </CardContent>
    </Card>
  );
}

function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(
    deleteAccountAction,
    emptyActionState,
  );

  useEffect(() => {
    if (!state.ok) return;
    void leaveDevice();
  }, [state.ok]);

  if (!open) {
    return (
      <Button
        className="text-destructive justify-start"
        onClick={() => setOpen(true)}
        type="button"
        variant="ghost"
      >
        <Trash2Icon data-icon="inline-start" />
        Delete my account
      </Button>
    );
  }

  return (
    <form
      className="border-destructive/30 flex flex-col gap-3 rounded-md border p-3"
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => action(formData));
      }}
    >
      <p className="text-sm">
        This permanently removes your account and every record in it. It cannot
        be undone, so download your data first if you want a copy.
      </p>
      <FormField htmlFor="confirm" label={`Type ${DELETE_CONFIRMATION}`}>
        <Input autoComplete="off" id="confirm" name="confirm" required />
      </FormField>
      <AuthMessage state={state} />
      <div className="flex gap-2">
        <Button disabled={pending} variant="destructive">
          {pending ? "Deleting..." : "Delete for good"}
        </Button>
        <Button onClick={() => setOpen(false)} type="button" variant="ghost">
          Keep my account
        </Button>
      </div>
    </form>
  );
}

// Nothing of the deleted account stays on the device.
async function leaveDevice() {
  if (isIndexedDBSupported()) await clearStoredData(await getDatabase());
  window.location.replace("/");
}
