import type { ReactNode } from "react";
import { AuthProvider } from "@/components/auth/auth-provider";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { getDataModeInfo } from "@/lib/data/repository";

export function AppShell({ children }: { children: ReactNode }) {
  const modeInfo = getDataModeInfo();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar modeLabel={modeInfo.label} isDemoMode={modeInfo.mode === "demo"} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <AuthProvider>{children}</AuthProvider>
      </main>
      <Footer />
    </div>
  );
}
