import { Outlet } from "react-router-dom";

import { BrandMark } from "@/components/common/BrandMark";

/**
 * Minimal Phase 1 application shell layout.
 * Full public, farmer, admin, and expert layouts are introduced in Phase 2.
 */
export function RootLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <BrandMark size={36} />
            <div>
              <p className="text-base font-semibold tracking-tight text-foreground">
                VATTARAM AgriVoice
              </p>
              <p className="text-xs text-muted-foreground">
                Speak Local. Connect Agriculture.
              </p>
            </div>
          </div>
          <span className="rounded-md border border-border bg-secondary px-2.5 py-1 font-mono text-xs text-foreground">
            Phase 1 Foundation
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
        <Outlet />
      </main>

      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-5xl flex-col gap-1 px-6 py-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>VATTARAM AgriVoice — Tamil Nadu Agricultural Vocabulary Platform</span>
          <span className="font-mono">API Prefix: /api/v1</span>
        </div>
      </footer>
    </div>
  );
}
