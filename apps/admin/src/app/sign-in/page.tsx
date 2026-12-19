import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { SignInButton } from "@/components/admin/sign-in-button";
import { StatusCallout } from "@/components/admin/status";
import { githubConfigured } from "@/server/auth";

export const metadata: Metadata = { title: "Sign in" };

async function Body({ searchParams }: { searchParams: PageProps<"/sign-in">["searchParams"] }) {
  await connection();
  const failed = !!(await searchParams).error;
  if (!githubConfigured())
    return (
      <p className="text-sm text-muted-foreground">
        GitHub sign-in isn’t configured on this server. Set <code>GITHUB_CLIENT_ID</code>,{" "}
        <code>GITHUB_CLIENT_SECRET</code> and <code>OWNER_GITHUB_ID</code>.
      </p>
    );
  return (
    <>
      {failed && <StatusCallout tone="danger">That account can’t sign in here.</StatusCallout>}
      <SignInButton />
    </>
  );
}

export default function SignIn(props: PageProps<"/sign-in">) {
  return (
    <main id="main" className="grid flex-1 place-items-center bg-canvas p-6">
      <div
        data-slot="auth-card"
        className="grid w-full max-w-sm gap-4 rounded-xl bg-panel p-6 shadow-raised ring-1 ring-line"
      >
        <h1 className="font-heading text-lg font-medium">Admin</h1>
        <Suspense>
          <Body searchParams={props.searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
