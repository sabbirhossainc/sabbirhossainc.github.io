"use client";

import type { ActionResult } from "@portfolio/contracts";
import { Button } from "@portfolio/ui/components/button";
import { Input } from "@portfolio/ui/components/input";
import { startAuthentication } from "@simplewebauthn/browser";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import {
  finishPasskeySignIn,
  startPasskeySignIn,
  startTotpEnrolment,
  submitBackupCode,
  submitTotp,
} from "@/server/admin/mfa-actions";
import { BackupCodeList } from "./backup-code-list";
import { safeAction } from "@/lib/notify";

type Props = {
  enrolled: boolean;
  hasPasskeys: boolean;
  backupCodesLeft: number;
  next: string;
};

/**
 * Step two of signing in. Without TOTP yet: enrol it (QR code, then one
 * code), and keep the ten backup codes shown once. With TOTP: a code, a
 * passkey or a backup code.
 */
export function VerifyFactors(props: Props) {
  const router = useRouter();
  const [codes, setCodes] = useState<string[] | null>(null);
  const done = (next: string) => {
    router.replace(next);
    router.refresh();
  };

  if (codes)
    return (
      <section className="grid gap-3" aria-labelledby="codes-h">
        <h2 id="codes-h" className="font-heading text-lg font-semibold">
          Save your backup codes
        </h2>
        <p className="text-sm text-muted-foreground">
          Each code works once, if you lose your phone. They won’t be shown again; you can make new
          ones on the Security page.
        </p>
        <BackupCodeList codes={codes} />
        <Button type="button" onClick={() => done(props.next)}>
          I’ve saved these codes
        </Button>
      </section>
    );

  if (!props.enrolled)
    return <Enrol next={props.next} onCodes={setCodes} onDone={() => done(props.next)} />;

  return (
    <div className="grid gap-6">
      <CodeForm
        label="Authenticator code"
        hint="The six digits from your authenticator app."
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d{6}"
        maxLength={6}
        submit={(c) => submitTotp(c, props.next)}
        onOk={(r) => done(r.next)}
      />
      {props.hasPasskeys && <PasskeyButton next={props.next} onOk={done} />}
      <BackupForm {...props} onOk={done} />
    </div>
  );
}

function Enrol({
  next,
  onCodes,
  onDone,
}: {
  next: string;
  onCodes: (c: string[]) => void;
  onDone: () => void;
}) {
  const [setup, setSetup] = useState<{ secret: string; qrSvg: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!setup)
    return (
      <div className="grid gap-3">
        <p className="text-sm text-muted-foreground">
          First sign-in: set up an authenticator app (1Password, Google Authenticator, Aegis…). It
          is required for the admin.
        </p>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await safeAction(startTotpEnrolment);
              if (!r) return;
              if (!r.ok) return void setError(r.message);
              setSetup(r.data);
            })
          }
        >
          Set up an authenticator app
        </Button>
      </div>
    );
  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted-foreground">
        Scan the code with your app, or type the key by hand, then enter the six digits it shows.
      </p>
      <div
        className="mx-auto w-48 rounded-md bg-white p-2 text-black [&_svg]:h-auto [&_svg]:w-full"
        role="img"
        aria-label="QR code for your authenticator app"
        // Generated on the server by uqr from our own otpauth URI.
        dangerouslySetInnerHTML={{ __html: setup.qrSvg }}
      />
      <p className="text-center text-sm">
        Key:{" "}
        <code data-testid="totp-secret" className="break-all select-all">
          {setup.secret.match(/.{1,4}/g)?.join(" ")}
        </code>
      </p>
      <CodeForm
        label="Authenticator code"
        hint="Confirms the app is set up."
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d{6}"
        maxLength={6}
        button="Confirm"
        submit={(c) => submitTotp(c, next)}
        onOk={(r) => (r.backupCodes ? onCodes(r.backupCodes) : onDone())}
      />
    </div>
  );
}

function BackupForm({ backupCodesLeft, next, onOk }: Props & { onOk: (next: string) => void }) {
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <Button
        type="button"
        variant="link"
        className="justify-self-start px-0"
        onClick={() => setOpen(true)}
      >
        Use a backup code
      </Button>
    );
  return (
    <CodeForm
      label="Backup code"
      button="Verify backup code"
      hint={`Format xxxxx-xxxxx. ${backupCodesLeft} left.`}
      autoComplete="off"
      maxLength={11}
      submit={(c) => submitBackupCode(c, next)}
      onOk={(r) => onOk(r.next)}
    />
  );
}

function PasskeyButton({ next, onOk }: { next: string; onOk: (next: string) => void }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="grid gap-2">
      <Button
        type="button"
        variant="outline"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const o = await safeAction(startPasskeySignIn);
            if (!o) return;
            if (!o.ok) return void setError(o.message);
            let response: unknown;
            try {
              response = await startAuthentication({
                optionsJSON: o.data.options as Parameters<
                  typeof startAuthentication
                >[0]["optionsJSON"],
              });
            } catch {
              return void setError("The passkey prompt was closed or failed. Try again.");
            }
            const r = await safeAction(() => finishPasskeySignIn(response, next));
            if (!r) return;
            if (!r.ok) return void setError(r.message);
            onOk(r.data.next);
          })
        }
      >
        {pending ? "Waiting for your passkey…" : "Use a passkey"}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function CodeForm<T>({
  label,
  hint,
  button = "Verify",
  submit,
  onOk,
  ...input
}: {
  label: string;
  hint: string;
  button?: string;
  submit: (code: string) => Promise<ActionResult<T>>;
  onOk: (data: T) => void;
} & Pick<React.ComponentProps<"input">, "inputMode" | "autoComplete" | "pattern" | "maxLength">) {
  const id = useId();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="grid gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          setError(null);
          const r = await safeAction(() => submit(code));
          if (!r) return;
          if (!r.ok) {
            setCode("");
            return void setError(r.message);
          }
          onOk(r.data);
        });
      }}
    >
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <Input
        id={id}
        name="code"
        required
        value={code}
        onChange={(e) => setCode(e.target.value)}
        aria-describedby={`${id}-hint${error ? ` ${id}-err` : ""}`}
        aria-invalid={!!error}
        {...input}
      />
      <p id={`${id}-hint`} className="text-xs text-muted-foreground">
        {hint}
      </p>
      {error && (
        <p id={`${id}-err`} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={pending || !code}>
        {pending ? "Checking…" : button}
      </Button>
    </form>
  );
}
