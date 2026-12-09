import { CONTRACTS_MAJOR } from "@portfolio/contracts";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center gap-4 p-8">
      <h1 className="text-3xl font-bold tracking-tight">Md. Sabbir Hossain</h1>
      <p className="text-lg">Full-stack Developer</p>
      <p className="text-sm opacity-70">
        sabbirhossain.dev v2 is under construction (contracts {CONTRACTS_MAJOR}.x).
      </p>
    </main>
  );
}
