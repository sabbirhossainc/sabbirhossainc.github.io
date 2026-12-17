"use client";

import { Button } from "@portfolio/ui/components/button";
import { createAuthClient } from "better-auth/react";
import { useState } from "react";

const client = createAuthClient();

/** The only way in: GitHub OAuth. The server refuses every account but the owner's. */
export function SignInButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="grid gap-2">
      <Button
        size="lg"
        disabled={pending}
        onClick={async () => {
          setPending(true);
          const r = await client.signIn.social({
            provider: "github",
            callbackURL: "/admin",
            errorCallbackURL: "/admin/sign-in?error=1",
          });
          if (r.error) {
            setError("GitHub sign-in could not start. Try again.");
            setPending(false);
          }
        }}
      >
        {pending ? "Opening GitHub…" : "Sign in with GitHub"}
      </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
