"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { apiRequest } from "@/lib/client";
import type { AdminOverview, ContentKind, TeamMeta, TeamState, TimerState } from "@/lib/types";

/**
 * 隊伍狀態與即時同步：
 * 每 2.5 秒向伺服器確認一次版本，只有狀態改變時才重新抓取完整資料（含圖片）。
 */
export function useTeamState(teamId: number) {
  const [state, setState] = useState<TeamState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const versionRef = useRef<string | null>(null);
  const offsetRef = useRef(0);
  const seqRef = useRef(0);
  const failRef = useRef(0);

  const applyState = useCallback((next: TeamState) => {
    versionRef.current = next.version;
    offsetRef.current = next.serverTime - Date.now();
    setState(next);
    setError(null);
    setLoading(false);
  }, []);

  const refresh = useCallback(async () => {
    const seq = ++seqRef.current;
    try {
      const data = await apiRequest<{ state: TeamState }>(`/api/teams/${teamId}`);
      if (seq !== seqRef.current) return;
      applyState(data.state);
    } catch (err) {
      if (seq !== seqRef.current) return;
      setError((err as Error).message);
      setLoading(false);
    }
  }, [teamId, applyState]);

  useEffect(() => {
    setLoading(true);
    void refresh();

    let timer: ReturnType<typeof setInterval> | null = null;
    const poll = async () => {
      try {
        const data = await apiRequest<{ meta: TeamMeta }>(`/api/teams/${teamId}/meta`);
        failRef.current = 0;
        setOffline(false);
        if (data.meta.version !== versionRef.current) await refresh();
      } catch {
        // 網路暫時中斷：連續失敗兩次才顯示「連線不穩定」，避免閃爍
        failRef.current += 1;
        if (failRef.current >= 2) setOffline(true);
      }
    };
    const start = () => {
      if (!timer) timer = setInterval(() => void poll(), 2500);
    };
    const stop = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void poll();
        start();
      } else {
        stop();
      }
    };

    start();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", poll);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", poll);
    };
  }, [teamId, refresh]);

  return { state, loading, error, offline, refresh, applyState, offsetRef };
}

/** 管理後台：各組進度，每 3 秒同步一次 */
export function useAdminOverview() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const versionRef = useRef<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await apiRequest<AdminOverview>("/api/admin/overview");
      versionRef.current = data.version;
      setOverview(data);
    } catch {
      // 保持現有資料，下一次輪詢會再試
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const id = setInterval(async () => {
      try {
        const data = await apiRequest<AdminOverview>("/api/admin/overview?meta=1");
        if (data.version !== versionRef.current) await refresh();
      } catch {
        // 忽略
      }
    }, 3000);
    return () => clearInterval(id);
  }, [refresh]);

  return { overview, loading, refresh };
}

/** 依伺服器時間計算倒數剩餘時間（重新整理後會自動接續） */
export function useCountdown(timer: TimerState | null, offsetRef: RefObject<number>) {
  const [remainingMs, setRemainingMs] = useState(timer?.remainingMs ?? 0);

  useEffect(() => {
    if (!timer) {
      setRemainingMs(0);
      return;
    }
    const compute = () =>
      timer.running && timer.endsAt
        ? Math.max(0, new Date(timer.endsAt).getTime() - (Date.now() + offsetRef.current))
        : timer.remainingMs;
    setRemainingMs(compute());
    if (!timer.running) return;
    const id = setInterval(() => setRemainingMs(compute()), 200);
    return () => clearInterval(id);
  }, [timer, offsetRef]);

  const expired = Boolean(timer?.running) && remainingMs <= 0;
  return { remainingMs, expired };
}

/** 管理後台：題庫內容的增刪改查 */
export function useAdminContent<T extends { id: number }>(kind: ContentKind) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await apiRequest<{ items: T[] }>(`/api/admin/content/${kind}`);
      setItems(data.items);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [kind]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const create = useCallback(
    async (payload: Record<string, unknown>) => {
      const data = await apiRequest<{ item: T }>(`/api/admin/content/${kind}`, {
        method: "POST",
        body: payload,
      });
      setItems((prev) => [data.item, ...prev]);
      return data.item;
    },
    [kind],
  );

  const update = useCallback(
    async (id: number, payload: Record<string, unknown>) => {
      const data = await apiRequest<{ item: T }>(`/api/admin/content/${kind}`, {
        method: "PATCH",
        body: { id, ...payload },
      });
      setItems((prev) => prev.map((item) => (item.id === id ? data.item : item)));
    },
    [kind],
  );

  const remove = useCallback(
    async (id: number) => {
      await apiRequest(`/api/admin/content/${kind}?id=${id}`, { method: "DELETE" });
      setItems((prev) => prev.filter((item) => item.id !== id));
    },
    [kind],
  );

  return { items, setItems, loading, error, refresh, create, update, remove };
}
