"use client";

import { useCallback, useEffect, useState } from "react";

const cache = new Map<string, unknown>();

export function setCachedValue<T>(key: string, value: T) {
  cache.set(key, value);
}

export function getCachedValue<T>(key: string): T | undefined {
  return cache.get(key) as T | undefined;
}

export function clearClientCache() {
  cache.clear();
}

export function useCachedFetch<T>(url: string | null, fallback: T) {
  const [data, setData] = useState<T>(() => {
    if (url && cache.has(url)) return cache.get(url) as T;
    return fallback;
  });
  const [loading, setLoading] = useState(() => (url ? !cache.has(url) : false));

  const refresh = useCallback(async () => {
    if (!url) return;
    try {
      const res = await fetch(url);
      if (!res.ok) return;
      const json = (await res.json()) as T;
      cache.set(url, json);
      setData(json);
    } finally {
      setLoading(false);
    }
  }, [url]);

  useEffect(() => {
    if (!url) return;
    let active = true;
    fetch(url)
      .then((res) => (res.ok ? (res.json() as Promise<T>) : null))
      .then((json) => {
        if (!active || !json) return;
        cache.set(url, json);
        setData(json);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [url]);

  return { data, setData, loading, refresh };
}
