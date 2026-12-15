"use client";

import { AnimatePresence, motion } from "framer-motion";
import { FileArchive, FileText, FolderOpen, LayoutGrid, LogOut, Menu, Plus, ScrollText, Settings, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Logo, ThemeToggle } from "@/components/ui/brand";
import { api } from "@/lib/client";

const NAV = [
  { href: "/dashboard", label: "Portfolios", icon: FolderOpen, exact: true },
  { href: "/dashboard/new", label: "New portfolio", icon: Plus },
  { href: "/dashboard/templates", label: "Templates", icon: LayoutGrid },
  { href: "/dashboard/readme", label: "README generator", icon: ScrollText },
  { href: "/dashboard/resumes", label: "Resumes", icon: FileText },
  { href: "/dashboard/exports", label: "Export history", icon: FileArchive },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Dashboard" className="space-y-0.5">
      {NAV.map((item) => {
        const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${active ? "text-fg" : "text-muted hover:bg-surface2 hover:text-fg"}`}
          >
            {active && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-lg bg-surface2" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
            <item.icon className={`relative size-4 ${active ? "text-accent" : ""}`} aria-hidden />
            <span className="relative">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function DashboardShell({ user, children }: { user: { fullName: string; email: string }; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const signOut = async () => {
    await api("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    router.push("/");
    router.refresh();
  };
  const userBlock = (
    <div className="space-y-2 border-t border-line pt-4">
      <div className="px-3">
        <p className="truncate text-sm font-medium">{user.fullName || "Your account"}</p>
        <p className="truncate text-xs text-muted">{user.email}</p>
      </div>
      <button onClick={signOut} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted hover:bg-surface2 hover:text-fg">
        <LogOut className="size-4" aria-hidden /> Sign out
      </button>
    </div>
  );
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col justify-between border-r border-line bg-surface/60 p-4 lg:flex">
        <div className="space-y-6">
          <div className="flex items-center justify-between px-1">
            <Logo href="/dashboard" />
            <ThemeToggle />
          </div>
          <NavLinks />
        </div>
        {userBlock}
      </aside>
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-bg/90 px-4 backdrop-blur lg:hidden">
        <Logo href="/dashboard" />
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <button onClick={() => setOpen(true)} aria-label="Open menu" className="grid size-9 place-items-center rounded-lg hover:bg-surface2">
            <Menu className="size-5" />
          </button>
        </div>
      </header>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} aria-hidden />
            <motion.div initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: "spring", stiffness: 400, damping: 40 }} className="absolute inset-y-0 left-0 flex w-72 flex-col justify-between bg-surface p-4" role="dialog" aria-modal="true" aria-label="Menu">
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <Logo href="/dashboard" />
                  <button onClick={() => setOpen(false)} aria-label="Close menu" className="grid size-9 place-items-center rounded-lg hover:bg-surface2">
                    <X className="size-5" />
                  </button>
                </div>
                <NavLinks onNavigate={() => setOpen(false)} />
              </div>
              {userBlock}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <main id="main" className="min-w-0 px-4 py-8 sm:px-8 lg:px-12 lg:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
