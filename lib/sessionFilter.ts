"use client";

import { useEffect, useState } from "react";

/** The kept value for `key`, or null when none is kept or storage is blocked. */
export function readSessionFilter(key: string): unknown {
  try {
    const raw = window.sessionStorage.getItem(`collegescout:filter:${key}`);
    return raw === null ? null : (JSON.parse(raw) as unknown);
  } catch {
    return null;
  }
}

/**
 * A page filter that is still set when the student comes back to the page: after See details, the
 * Back button or a visit to another page. It lasts for this browser session only, so a later visit
 * starts with no filters. The page renders with `initial` first and switches to the kept value once
 * it has loaded in the browser; a kept value that is no longer an option is ignored.
 */
export function useSessionFilter<T extends string | boolean>(key: string, initial: T, allowed?: readonly T[]) {
  const storageKey = `collegescout:filter:${key}`;
  const [value, setValue] = useState<T>(initial);

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(storageKey);
      if (raw === null) return;
      const kept = JSON.parse(raw) as unknown;
      if (typeof kept === typeof initial && (!allowed || allowed.includes(kept as T))) setValue(kept as T);
    } catch {
      // storage blocked or unreadable: start from `initial`
    }
    // Runs once per page visit; `initial` and `allowed` are fixed for a given key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  const update = (next: T) => {
    setValue(next);
    try {
      window.sessionStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // storage blocked: keep it for this visit only
    }
  };

  return [value, update] as const;
}
