"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

/** Subtle page transition between dashboard routes (disabled automatically for reduced motion). */
export default function DashboardTemplate({ children }: { children: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: "easeOut" }}>
      {children}
    </motion.div>
  );
}
