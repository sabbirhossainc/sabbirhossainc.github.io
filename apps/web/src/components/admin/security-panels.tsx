"use client";

import { Button } from "@portfolio/ui/components/button";
import { Input } from "@portfolio/ui/components/input";
import { startRegistration } from "@simplewebauthn/browser";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { notifyError, notifyFailure, notifySuccess, safeAction } from "@/lib/notify";
import {
  finishPasskeyRegistration,
  regenerateBackupCodes,
  removePasskey,
  revokeOtherSessions,
  revokeSession,
  startPasskeyRegistration,
} from "@/server/admin/mfa-actions";
import { BackupCodeList } from "./backup-code-list";
import { ConfirmButton } from "./confirm-button";

export function AddPasskey() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [pending, start] = useTransition();
  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const o = await safeAction(startPasskeyRegistration);
          if (!o) return;
          if (!o.ok) return void notifyFailure(o);
          let response: unknown;
          try {
            response = await startRegistration({
              optionsJSON: o.data.options as Parameters<typeof startRegistration>[0]["optionsJSON"],
            });
          } catch {
            return void notifyError(
              "Passkey not added",
              "The passkey prompt was closed or failed. Try again.",
            );
          }
          const r = await safeAction(() => finishPasskeyRegistration(response, name));
          if (!r) return;
          if (!r.ok) return void notifyFailure(r);
          notifySuccess("Passkey added");
          setName("");
          router.refresh();
        });
      }}
    >
      <div className="grid gap-1">
        <label htmlFor="passkey-name" className="text-sm font-medium">
          Name
        </label>
        <Input
          id="passkey-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. MacBook, YubiKey"
          maxLength={60}
          className="w-56"
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Waiting for your passkey…" : "Add a passkey"}
      </Button>
    </form>
  );
}

export function RemovePasskey({ id }: { id: string }) {
  return (
    <ConfirmButton
      label="Remove"
      confirmLabel="Yes, remove"
      variant="outline"
      action={removePasskey.bind(null, id)}
    />
  );
}

export function NewBackupCodes() {
  const [codes, setCodes] = useState<string[] | null>(null);
  const [armed, setArmed] = useState(false);
  const [pending, start] = useTransition();
  if (codes)
    return (
      <div className="grid gap-2">
        <p className="text-sm">
          New codes. The old ones no longer work, and these won’t be shown again.
        </p>
        <BackupCodeList codes={codes} />
      </div>
    );
  if (!armed)
    return (
      <Button
        type="button"
        variant="outline"
        className="justify-self-start"
        onClick={() => setArmed(true)}
      >
        Make new backup codes
      </Button>
    );
  return (
    <span className="inline-flex items-center gap-2">
      <Button
        type="button"
        variant="destructive"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await safeAction(regenerateBackupCodes);
            if (!r) return;
            if (!r.ok) return void notifyFailure(r);
            setCodes(r.data.codes);
          })
        }
      >
        {pending ? "Working…" : "Yes, replace the old codes"}
      </Button>
      <Button type="button" variant="ghost" onClick={() => setArmed(false)}>
        Cancel
      </Button>
    </span>
  );
}

export function RevokeSession({ id }: { id: string }) {
  return (
    <ConfirmButton
      label="Sign out"
      confirmLabel="Yes, sign it out"
      variant="outline"
      action={revokeSession.bind(null, id)}
    />
  );
}

export function RevokeOthers() {
  return (
    <ConfirmButton
      label="Sign out everywhere else"
      confirmLabel="Yes, sign out the others"
      variant="outline"
      action={revokeOtherSessions}
    />
  );
}
