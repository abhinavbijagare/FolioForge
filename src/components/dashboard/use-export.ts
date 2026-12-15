"use client";

import { useCallback, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/client";

interface ExportResult {
  id: string;
  status: string;
  errorMessage: string | null;
  fileName: string | null;
  verifiedBuild: boolean;
}

/** Runs a ZIP export for a portfolio and starts the browser download only when the export succeeded. */
export function useExport() {
  const { toast } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [lastError, setLastError] = useState("");
  const exportZip = useCallback(
    async (portfolioId: string) => {
      setBusyId(portfolioId);
      setLastError("");
      try {
        const job = await api<ExportResult>("/api/export/zip", { method: "POST", body: { portfolioId } });
        if (job.status !== "succeeded") {
          const message = job.errorMessage ?? "The export failed validation.";
          setLastError(message);
          toast(`Export failed: ${message}`, "error");
          return null;
        }
        toast(job.verifiedBuild ? "Export validated and build-verified. Downloading…" : "Export validated. Downloading…", "success");
        window.location.assign(`/api/export/${job.id}/download`);
        return job;
      } catch (error) {
        setLastError(errorMessage(error));
        toast(errorMessage(error), "error");
        return null;
      } finally {
        setBusyId(null);
      }
    },
    [toast],
  );
  return { exportZip, busyId, lastError };
}
