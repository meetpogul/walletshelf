"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { DownloadIcon, Trash2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { NeedsInternet } from "@/components/ui/needs-internet";
import { emptyActionState, type ActionState } from "@/lib/actions/state";
import { useOnline } from "@/lib/ui/use-online";
import {
  getDatabase,
  isIndexedDBSupported,
} from "@/platform/indexed-db/config";
import { clearStoredData } from "@/platform/indexed-db/device-data";

import { DELETE_CONFIRMATION, RESET_CONFIRMATION } from "../domain/constants";
import {
  deleteAccountAction,
  resetDataAction,
} from "../server/account-actions";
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
            <ConfirmedAction
              action={resetDataAction}
              busy="Resetting..."
              confirm="Reset my records"
              keep="Keep my records"
              opener="Start over (reset records)"
              then="/accounts"
              warning="This removes every entry, budget, goal, loan, debt and bill. Your accounts stay, set to zero, with your categories and settings. It cannot be undone, so download your data first if you want a copy."
              word={RESET_CONFIRMATION}
            />
            <ConfirmedAction
              action={deleteAccountAction}
              busy="Deleting..."
              confirm="Delete for good"
              keep="Keep my account"
              opener="Delete my account"
              then="/"
              warning="This permanently removes your account and every record in it. It cannot be undone, so download your data first if you want a copy."
              word={DELETE_CONFIRMATION}
            />
          </>
        ) : (
          <NeedsInternet inline reason="feature" />
        )}
      </CardContent>
    </Card>
  );
}

type ConfirmedActionProps = {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  opener: string;
  warning: string;
  word: string;
  confirm: string;
  busy: string;
  keep: string;
  // Where to go once the device has been cleared.
  then: string;
};

// Something that cannot be undone: asked twice, the second time in writing.
function ConfirmedAction({
  action,
  opener,
  warning,
  word,
  confirm,
  busy,
  keep,
  then,
}: ConfirmedActionProps) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(action, emptyActionState);

  useEffect(() => {
    if (!state.ok) return;
    void leaveDevice(then);
  }, [state.ok, then]);

  if (!open) {
    return (
      <Button
        className="text-destructive justify-start"
        onClick={() => setOpen(true)}
        type="button"
        variant="ghost"
      >
        <Trash2Icon data-icon="inline-start" />
        {opener}
      </Button>
    );
  }

  return (
    <form
      className="border-destructive/30 flex flex-col gap-3 rounded-md border p-3"
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => formAction(formData));
      }}
    >
      <p className="text-sm">{warning}</p>
      <FormField htmlFor={`confirm-${word}`} label={`Type ${word}`}>
        <Input
          autoComplete="off"
          id={`confirm-${word}`}
          name="confirm"
          required
        />
      </FormField>
      <AuthMessage state={state} />
      <div className="flex flex-wrap gap-2">
        <Button disabled={pending} variant="destructive">
          {pending ? busy : confirm}
        </Button>
        <Button onClick={() => setOpen(false)} type="button" variant="ghost">
          {keep}
        </Button>
      </div>
    </form>
  );
}

// Nothing removed on the server stays on the device.
async function leaveDevice(then: string) {
  if (isIndexedDBSupported()) await clearStoredData(await getDatabase());
  window.location.replace(then);
}
