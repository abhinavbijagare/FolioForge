"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Moon, Sun } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export function Logo({ href = "/", className = "" }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={`inline-flex items-center gap-2 font-semibold tracking-tight ${className}`} aria-label="FolioForge home">
      <span className="grid size-7 place-items-center rounded-[9px] bg-fg text-bg" aria-hidden>
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 20V4h11M7 11h8" />
          <path d="M18 16v4m-2-2h4" stroke="var(--accent)" />
        </svg>
      </span>
      <span>
        Folio<span className="text-accent">Forge</span>
      </span>
    </Link>
  );
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const toggle = () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("pf-theme", next);
    } catch {
      /* storage unavailable */
    }
  };
  // Both icons are rendered; CSS (driven by data-theme on <html>) shows the right one, so there is no hydration flash.
  return (
    <button onClick={toggle} aria-label="Toggle light/dark theme" className={`grid size-9 place-items-center rounded-lg text-muted transition-colors hover:bg-surface2 hover:text-fg ${className}`}>
      <Moon className="size-4 dark:hidden" />
      <Sun className="hidden size-4 dark:block" />
    </button>
  );
}

/** Fades/slides content in when scrolled into view; a no-op under prefers-reduced-motion. */
export function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  );
}
