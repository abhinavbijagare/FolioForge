import type { ReactNode } from "react";
import { Logo, ThemeToggle } from "@/components/ui/brand";

export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-6 py-6 sm:px-12">
        <div className="flex items-center justify-between">
          <Logo />
          <ThemeToggle />
        </div>
        <main id="main" className="flex flex-1 items-center justify-center py-12">
          {children}
        </main>
      </div>
      <aside className="relative hidden overflow-hidden border-l border-line bg-fg text-bg lg:flex lg:flex-col lg:justify-end lg:p-14" aria-hidden>
        <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(var(--bg)_1px,transparent_1px),linear-gradient(90deg,var(--bg)_1px,transparent_1px)] [background-size:44px_44px]" />
        <p className="relative font-display text-[2.6rem] leading-[1.1]">
          Your experience deserves
          <br />a better portfolio.
        </p>
        <p className="relative mt-5 max-w-sm text-sm opacity-70">Import from GitHub and your resume, review every detail, and export a standalone site you fully own.</p>
      </aside>
    </div>
  );
}
