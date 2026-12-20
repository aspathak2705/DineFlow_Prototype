"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { TableFlowStore } from "@/lib/types";

interface UseTableFlowResult {
  data: TableFlowStore | null;
  loading: boolean;
  error: string | null;
  lastSyncedAt: number | null;
  refresh: () => Promise<void>;
}

export function useTableFlow(pollIntervalMs = 2500): UseTableFlowResult {
  const [data, setData] = useState<TableFlowStore | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const inFlight = useRef(false);
  const queuedRefresh = useRef(false);

  const fetchState = useCallback(async () => {
    if (inFlight.current) {
      queuedRefresh.current = true;
      return;
    }
    inFlight.current = true;
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const json = (await res.json()) as TableFlowStore;
      setData(json);
      setError(null);
      setLastSyncedAt(Date.now());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setLoading(false);
      inFlight.current = false;
      if (queuedRefresh.current) {
        queuedRefresh.current = false;
        void fetchState();
      }
    }
  }, []);

  useEffect(() => {
    fetchState();

    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchState();
      }
    }, pollIntervalMs);

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchState();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [fetchState, pollIntervalMs]);

  return {
    data,
    loading,
    error,
    lastSyncedAt,
    refresh: fetchState,
  };
}
