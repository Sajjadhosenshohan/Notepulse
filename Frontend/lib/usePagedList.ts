"use client";

import { useCallback, useEffect, useState } from "react";
import { api, errorMessage, PAGE_SIZE } from "@/lib/api";
import { ApiEnvelope, Meta } from "@/lib/types";

// Loads one page of any list endpoint. Used by notes, posts and every admin table,
// so pagination behaves the same everywhere.
export function usePagedList<T>(url: string) {
  const [items, setItems] = useState<T[]>([]);
  const [meta, setMeta] = useState<Meta>({ page: 1, limit: PAGE_SIZE, total: 0 });
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    api
      .get<ApiEnvelope<T[]>>(url, { params: { page, limit: PAGE_SIZE } })
      .then(({ data }) => {
        if (cancelled) return;
        // The last item of the last page was removed: step back one page
        if (data.result.length === 0 && page > 1) {
          setPage(page - 1);
          return;
        }
        setItems(data.result);
        if (data.meta) setMeta(data.meta);
        setError("");
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [url, page, version]);

  // Refetch the current page (after a create, update or delete)
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  return { items, meta, page, setPage, loading, error, reload };
}
