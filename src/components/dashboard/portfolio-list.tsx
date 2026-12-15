"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Copy, Download, Eye, FolderPlus, Loader2, Pencil, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { buttonClass } from "@/components/ui/button-class";
import { TextInput } from "@/components/ui/form";
import { Badge, EmptyState, ErrorState, Skeleton } from "@/components/ui/misc";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { getTemplateMeta } from "@/features/templates/meta";
import { api, errorMessage, timeAgo } from "@/lib/client";
import type { PortfolioDesign } from "@/portfolio-kit/types";
import { useExport } from "./use-export";

interface Item {
  id: string;
  title: string;
  templateId: string;
  status: string;
  updatedAt: string;
  designJson: PortfolioDesign;
  fullName: string;
  headline: string;
}
interface ListData {
  items: Item[];
  total: number;
  page: number;
  pageSize: number;
}

function Thumb({ item }: { item: Item }) {
  const c = item.designJson.colors;
  return (
    <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-line" style={{ background: c.background }} aria-hidden>
      <div className="absolute inset-x-5 top-5 space-y-2">
        <div className="h-2 w-10 rounded-full" style={{ background: c.accent }} />
        <div className="h-3.5 w-3/4 rounded" style={{ background: c.primary }} />
        <div className="h-2 w-1/2 rounded" style={{ background: c.secondary, opacity: 0.6 }} />
      </div>
      <div className="absolute inset-x-5 bottom-4 grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-9 rounded-md border" style={{ background: c.surface, borderColor: c.border }} />
        ))}
      </div>
    </div>
  );
}

export function PortfolioList() {
  const { toast } = useToast();
  const { exportZip, busyId } = useExport();
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [sort, setSort] = useState("updated");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ListData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [renaming, setRenaming] = useState<Item | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [deleting, setDeleting] = useState<Item | null>(null);
  const [working, setWorking] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(q);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ sort, page: String(page), pageSize: "9", ...(debounced ? { q: debounced } : {}) });
      setData(await api<ListData>(`/api/portfolio?${params}`));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [sort, page, debounced]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setWorking(true);
    try {
      await fn();
      toast(ok, "success");
      await load();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setWorking(false);
    }
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const iconBtn = "grid size-8 place-items-center rounded-md text-muted transition-colors hover:bg-surface2 hover:text-fg";

  return (
    <section aria-label="Your portfolios">
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute bottom-3 left-3 size-4 text-muted" aria-hidden />
          <TextInput label="Search portfolios" placeholder="Search by title or name" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
        </div>
        <label className="space-y-1.5 text-[13px] font-medium">
          <span className="block">Sort by</span>
          <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} className="h-10 rounded-lg border border-line bg-surface px-3 text-sm">
            <option value="updated">Recently updated</option>
            <option value="created">Newest</option>
            <option value="title">Title (A–Z)</option>
          </select>
        </label>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : loading && !data ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      ) : data && data.items.length === 0 ? (
        debounced ? (
          <EmptyState icon={Search} title="No portfolios match your search" description="Try a different title or clear the search box." />
        ) : (
          <EmptyState icon={FolderPlus} title="Create your first portfolio" description="Import your GitHub profile and resume, review the details, and get a polished site in minutes." action={<Link href="/dashboard/new" className={buttonClass("primary")}>New portfolio</Link>} />
        )
      ) : (
        <div className={`grid gap-5 sm:grid-cols-2 xl:grid-cols-3 transition-opacity ${loading ? "opacity-60" : ""}`}>
          <AnimatePresence mode="popLayout">
            {data?.items.map((item) => (
              <motion.article key={item.id} layout initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} className="rounded-2xl border border-line bg-surface p-3 transition-shadow hover:shadow-card">
                <Thumb item={item} />
                <div className="px-1.5 pb-1 pt-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="truncate font-medium">{item.title}</h3>
                    <Badge tone={item.status === "published" ? "success" : "neutral"}>{item.status === "published" ? "Published" : "Draft"}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {getTemplateMeta(item.templateId).name} · Updated {timeAgo(item.updatedAt)}
                  </p>
                  <div className="mt-4 flex items-center justify-between">
                    <Link href={`/editor/${item.id}`} className={buttonClass("secondary", "sm")}>
                      Open editor
                    </Link>
                    <div className="flex items-center">
                      <Link href={`/portfolio/${item.id}/preview`} className={iconBtn} aria-label={`Preview ${item.title}`} title="Preview">
                        <Eye className="size-4" />
                      </Link>
                      <button className={iconBtn} aria-label={`Rename ${item.title}`} title="Rename" onClick={() => { setRenaming(item); setNewTitle(item.title); }}>
                        <Pencil className="size-4" />
                      </button>
                      <button className={iconBtn} aria-label={`Duplicate ${item.title}`} title="Duplicate" disabled={working} onClick={() => run(() => api(`/api/portfolio/${item.id}/duplicate`, { method: "POST" }), "Portfolio duplicated")}>
                        <Copy className="size-4" />
                      </button>
                      <button className={iconBtn} aria-label={`Download ${item.title} as ZIP`} title="Download ZIP" disabled={busyId !== null} onClick={() => exportZip(item.id)}>
                        {busyId === item.id ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
                      </button>
                      <button className={`${iconBtn} hover:text-danger`} aria-label={`Delete ${item.title}`} title="Delete" onClick={() => setDeleting(item)}>
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.article>
            ))}
          </AnimatePresence>
        </div>
      )}

      {data && data.total > data.pageSize && (
        <nav aria-label="Pagination" className="mt-6 flex items-center justify-center gap-3 text-sm">
          <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} icon={<ChevronLeft className="size-4" />}>
            Previous
          </Button>
          <span className="text-muted">
            Page {page} of {totalPages}
          </span>
          <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
            Next <ChevronRight className="size-4" />
          </Button>
        </nav>
      )}

      <Modal
        open={Boolean(renaming)}
        onClose={() => setRenaming(null)}
        title="Rename portfolio"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRenaming(null)}>Cancel</Button>
            <Button
              loading={working}
              disabled={!newTitle.trim()}
              onClick={async () => {
                if (!renaming) return;
                await run(() => api(`/api/portfolio/${renaming.id}`, { method: "PATCH", body: { title: newTitle.trim() } }), "Portfolio renamed");
                setRenaming(null);
              }}
            >
              Save
            </Button>
          </>
        }
      >
        <TextInput label="Title" value={newTitle} maxLength={100} onChange={(e) => setNewTitle(e.target.value)} />
      </Modal>
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete this portfolio?"
        description={`“${deleting?.title ?? ""}” and its README will be permanently deleted. This can't be undone.`}
        loading={working}
        onConfirm={async () => {
          if (!deleting) return;
          await run(() => api(`/api/portfolio/${deleting.id}`, { method: "DELETE" }), "Portfolio deleted");
          setDeleting(null);
        }}
      />
    </section>
  );
}
