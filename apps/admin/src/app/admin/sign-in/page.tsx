import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { SignInButton } from "@/components/admin/sign-in-button";
import { githubConfigured } from "@/server/auth";

export const metadata: Metadata = { title: "Sign in" };

async function Body({
  searchParams,
}: {
  searchParams: PageProps<"/admin/sign-in">["searchParams"];
}) {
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
      {failed && (
        <p role="alert" className="text-sm text-destructive">
          That account can’t sign in here.
        </p>
      )}
      <SignInButton />
    </>
  );
}

export default function SignIn(props: PageProps<"/admin/sign-in">) {
  return (
    <main id="main" className="mx-auto grid w-full max-w-sm flex-1 content-center gap-4 p-6">
      <h1 className="font-heading text-2xl font-semibold">Admin</h1>
      <Suspense>
        <Body searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
